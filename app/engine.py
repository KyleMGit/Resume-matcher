"""Everything the web app asks of the retrieval code, in one object.

Nothing here changes how a resume is scored. It calls the same BM25 model, the same
stored vectors and the same normalisation as Search/HybridRetrievalModel.py, and keeps
the two normalised parts that rank_project() throws away, so the interface can show
where a score came from. app/check.py proves the blend equals rank_project().

The stores and the index each read through one shared file handle, so every public
method takes the lock. Never call into store or the index from two threads at once.
"""
from __future__ import annotations

import hashlib
import json
import re
import threading
from pathlib import Path
from time import perf_counter

import numpy as np

import config
import store
import HardLayer.GateRules as GateRules
from Classes.Query import Query
from HardLayer.ProjectGate import ProjectGate
from HardLayer.ResumeGate import ResumeGate
from PreProcessData.DomainTermNormalizer import DomainTermNormalizer
from PreProcessData.ProjectTerms import ProjectTermMatcher, normalize_terms
from PreProcessData.ResumeCollection import PLACEHOLDER
from Search.BM25RetrievalModel import BM25RetrievalModel
from Search.EmbeddingStore import embedding_paths, load_vectors
from Search.HybridRetrievalModel import normalize
from Search.ModelFiles import MODEL_ID
from Search.ResumeEncoder import ResumeEncoder

MODES = ('allow_unknown', 'strict', 'lenient')
DISPLAY_CACHE = Path(__file__).resolve().parent / 'cache' / 'display.json'
WS = re.compile(r'\s+')
HEADING = re.compile(
    r'^(?:PROJECT SUMMARY|PROJECT NARRATIVE|ABSTRACT|DESCRIPTION)'
    r'(?:[ \t]*\(provided by applicant\)[ \t]*:?|[ \t]*(?::|\x0d?\n|$))', re.I)
# The separators ProjectTermMatcher allows between the words of one term: anything
# that is neither a word character nor one of its segment boundaries.
GAP = r'(?:[^\w\r\n.,;:!?|()\[\]{}–—]|_)+'


def clean_text(text):
    """The cleaning clean_projects.py applies to an abstract before it is stored."""
    text = (text or '').lstrip()
    while True:
        heading = HEADING.match(text)
        if not heading:
            return WS.sub(' ', text).strip().lower()
        text = text[heading.end():].lstrip()


class NotFound(KeyError):
    pass


class Engine:
    def __init__(self):
        self.lock = threading.RLock()
        self.index = store.get_index()
        self.bm25 = BM25RetrievalModel(self.index)
        resumes_path, projects_path = embedding_paths()
        self.resume_vectors = load_vectors(resumes_path)
        self.project_vectors = load_vectors(projects_path)
        self.normalizer = DomainTermNormalizer()
        vocabulary = (config.INDEX / 'resumes' / 'project_terms.txt').read_text(encoding='utf-8').split('\n')
        self.vocabulary_size = sum(bool(t) for t in vocabulary)
        self.matcher = ProjectTermMatcher([t for t in vocabulary if t], self.normalizer)
        self.encoder = ResumeEncoder(config.MODELS)
        self.project_gate = ProjectGate(1)

        # One pass over each store. Resume text is not kept; only what the gates stored.
        self.resumes = {}
        gates = {mode: ResumeGate(mode) for mode in MODES}
        pools = {mode: set() for mode in MODES}
        for record in store._resume_store().iter_records():
            assessment = record.get('hard_layer', {})
            doc_id = self.index.getDocId(record['id'])
            self.resumes[record['id']] = {
                'category': (record.get('meta', {}).get('category') or '').replace('-', ' ').lower(),
                'chars': record.get('meta', {}).get('char_len', 0),
                'degrees': assessment.get('degree_levels', []),
                'degrees_any': assessment.get('degree_levels_any', []),
                'fields': assessment.get('stem_fields', []),
                'skills': assessment.get('skill_evidence', []),
                'reason': assessment.get('reason_strict', GateRules.RESUME_NO_DEGREE_FOUND),
                'scope': assessment.get('scope', ''),
            }
            for mode, gate in gates.items():
                if gate.passes(assessment):
                    pools[mode].add(doc_id)
        self.pools = {mode: frozenset(ids) for mode, ids in pools.items()}

        display = {}
        if DISPLAY_CACHE.is_file():
            display = json.loads(DISPLAY_CACHE.read_text(encoding='utf-8'))
        self.display = display
        self.projects = {}
        for project_id, record in store.iter_projects():
            gate = record.get('hard_layer', {})
            meta = record.get('meta', {})
            shown = display.get(project_id, {})
            self.projects[project_id] = {
                'id': project_id,
                'title': shown.get('title') or record['title'],
                'dept': (meta.get('org_dept') or '').title(),
                'agency': meta.get('agency') or '',
                'year': meta.get('fiscal_year'),
                'signals': gate.get('signals', []),
                'computational': self.project_gate.passes(gate),
                'terms': len(normalize_terms(record['terms'], self.normalizer)),
            }
        self.matches = {}

    # ------------------------------------------------------------------ collection
    def overview(self):
        with self.lock:
            reasons = {}
            for meta in self.resumes.values():
                reasons[meta['reason']] = reasons.get(meta['reason'], 0) + 1
            return {
                'resumes': len(self.resumes),
                'projects': len(self.projects),
                'computational': sum(p['computational'] for p in self.projects.values()),
                'pools': {mode: len(ids) for mode, ids in self.pools.items()},
                'reasons': reasons,
                'index': {'terms': self.index.vocabularySize(), 'vocabulary': self.vocabulary_size,
                          'avg_words': round(self.index.avgDocLength())},
                'model': MODEL_ID,
                'vectors': {'resumes': len(self.resume_vectors), 'projects': len(self.project_vectors)},
                'original_case': len(self.display),
            }

    def list_projects(self):
        with self.lock:
            return list(self.projects.values()) + [self._match_row(m) for m in self.matches.values()]

    def _match_row(self, match):
        return {'id': match['id'], 'title': match['title'], 'dept': '', 'agency': '', 'year': None,
                'signals': match['gate']['signals'], 'computational': match['gate']['computational'],
                'terms': len(match['terms']), 'yours': True}

    # --------------------------------------------------------------------- subject
    def _subject(self, subject_id):
        """A stored NIH project or a pasted description, in one shape."""
        if subject_id in self.matches:
            return self.matches[subject_id]
        if subject_id not in self.projects:
            raise NotFound(subject_id)
        record = store._project_store().get(subject_id)
        shown = self.display.get(subject_id, {})
        return {
            'id': subject_id,
            'title': shown.get('title') or record['title'],
            'abstract': shown.get('abstract') or record['abstract'],
            'terms': normalize_terms(record['terms'], self.normalizer),
            'vector': self.project_vectors.get(subject_id),
            'gate': record.get('hard_layer', {}),
            'meta': record.get('meta', {}),
        }

    def subject(self, subject_id):
        with self.lock:
            s = self._subject(subject_id)
            meta = s.get('meta', {})
            usable = [t for t in s['terms'] if 0 < self.index.docFreq(t) < self.index.numDocs()]
            return {
                'id': s['id'], 'title': s['title'], 'abstract': s['abstract'],
                'yours': s['id'] in self.matches,
                'terms': s['terms'], 'terms_in_resumes': usable,
                'signals': s['gate'].get('signals', []), 'evidence': s['gate'].get('evidence', {}),
                'computational': self.project_gate.passes(s['gate']),
                'dept': (meta.get('org_dept') or '').title(), 'agency': meta.get('agency') or '',
                'year': meta.get('fiscal_year'),
                'has_vector': s['vector'] is not None,
            }

    def add_match(self, text):
        """Read a pasted description the way a stored project was read."""
        cleaned = clean_text(text)
        if not cleaned:
            raise ValueError('The description is empty.')
        # The same text always gets the same id, so a shortlist kept against it
        # still points at it after the server restarts and the text is pasted again.
        match_id = 'm-' + hashlib.sha256(cleaned.encode('utf-8')).hexdigest()[:10]
        with self.lock:
            if match_id in self.matches:
                known = self.matches[match_id]
                return {'id': match_id, **known['timing'], 'computational': known['gate']['computational'],
                        'signals': known['gate']['signals'], 'terms': len(known['terms'])}
            started = perf_counter()
            # Stored projects carry NIH's assigned terms. A pasted text has none, so its
            # terms are the vocabulary terms that literally occur in it.
            found, _ = self.matcher.scan(cleaned)
            terms = list(dict.fromkeys(found))
            gate = GateRules.assess_project(cleaned, ' ; '.join(terms), '')
            read_ms = (perf_counter() - started) * 1000
            started = perf_counter()
            vector = self.encoder.encode([cleaned], is_query=True)[0]
            encode_ms = (perf_counter() - started) * 1000
            first = WS.sub(' ', text).strip()
            title = first if len(first) <= 84 else first[:82].rsplit(' ', 1)[0].rstrip(' .,;:') + '…'
            self.matches[match_id] = {
                'id': match_id, 'title': title, 'abstract': WS.sub(' ', text).strip(), 'terms': terms,
                'vector': vector, 'gate': gate, 'meta': {},
                'timing': {'read_ms': round(read_ms, 1), 'encode_ms': round(encode_ms)},
            }
            return {'id': match_id, **self.matches[match_id]['timing'],
                    'computational': gate['computational'], 'signals': gate['signals'], 'terms': len(terms)}

    def read(self, text):
        """What the project gate and the term scan find in a text. Nothing is encoded or kept."""
        cleaned = clean_text(text)
        if not cleaned:
            return {'empty': True}
        with self.lock:
            found, _ = self.matcher.scan(cleaned)
            terms = list(dict.fromkeys(found))
            gate = GateRules.assess_project(cleaned, ' ; '.join(terms), '')
            usable = [t for t in terms if 0 < self.index.docFreq(t) < self.index.numDocs()]
            return {'computational': gate['computational'], 'signals': gate['signals'],
                    'evidence': gate.get('evidence', {}), 'terms': terms, 'usable': usable}

    def remove_match(self, match_id):
        with self.lock:
            self.matches.pop(match_id, None)

    # --------------------------------------------------------------------- ranking
    def _lexical(self, terms, pool):
        """BM25 over whole terms, as store.get_bm25_query + BM25RetrievalModel do it."""
        if not terms or not pool:
            return {}
        query = Query()
        query.setQueryContent('\n'.join(terms))
        return {doc.getDocId(): doc.getScore() for doc in self.bm25.retrieveQuery(query, None, pool)}

    def _semantic(self, vector, pool):
        """Cosine against one vector, as EmbeddingRetrievalModel.rank_project does it."""
        if vector is None or not pool:
            return {}
        candidates = [d for d in sorted(pool) if d >= 0 and self.index.getDocNo(d) in self.resume_vectors]
        if not candidates:
            return {}
        matrix = np.stack([self.resume_vectors[self.index.getDocNo(d)] for d in candidates])
        scores = np.clip(matrix @ vector, -1.0, 1.0)
        return {d: float(s) for d, s in zip(candidates, scores)}

    def _blend(self, s, top, mode, weight):
        if mode not in MODES:
            raise ValueError('Unknown degree setting.')
        if not 0 <= weight <= 1:
            raise ValueError('The mix must be between 0 and 1.')
        pool = self.pools[mode] if self.project_gate.passes(s['gate']) else frozenset()
        timing = {}
        started = perf_counter()
        bm25 = self._lexical(s['terms'], pool)
        timing['exact_ms'] = (perf_counter() - started) * 1000
        started = perf_counter()
        cosine = self._semantic(s['vector'], pool)
        timing['meaning_ms'] = (perf_counter() - started) * 1000
        started = perf_counter()
        lexical_norm = normalize(bm25, include_zero=len(bm25) < len(pool))
        cosine_norm = normalize(cosine)
        # An arm with zero weight is not run by the hybrid model, so its resumes
        # are not candidates. Both arms are still computed above, for display only.
        candidates = set()
        if weight > 0:
            candidates |= bm25.keys()
        if weight < 1:
            candidates |= cosine.keys()
        rows = []
        for doc_id in candidates:
            exact, meaning = lexical_norm.get(doc_id, 0.0), cosine_norm.get(doc_id, 0.0)
            rows.append((weight * exact + (1 - weight) * meaning, self.index.getDocNo(doc_id), doc_id, exact, meaning))
        rows.sort(key=lambda row: (-row[0], row[1]))
        timing['blend_ms'] = (perf_counter() - started) * 1000
        return pool, bm25, cosine, rows, timing

    def rank(self, subject_id, top=5, mode='allow_unknown', weight=0.25, include=None):
        """The top results. include names one more resume to return with its true rank."""
        with self.lock:
            s = self._subject(subject_id)
            pool, bm25, cosine, rows, timing = self._blend(s, top, mode, weight)
            ranked = list(enumerate(rows, 1))
            shown = ranked[:top]
            also = [entry for entry in ranked[top:] if entry[1][1] == include][:1]
            postings = {t: dict(self.index.getPostingList(t)) for t in s['terms']
                        if 0 < self.index.docFreq(t) < self.index.numDocs()}
            # How the blended scores of every scored resume are spread, in 25 equal steps.
            spread = [0] * 25
            for row in rows:
                spread[min(24, max(0, int(row[0] * 25)))] += 1
            # Where each resume would stand on one part alone.
            by_exact = {d: i for i, d in enumerate(sorted(bm25, key=lambda d: (-bm25[d], self.index.getDocNo(d))), 1)}
            by_meaning = {d: i for i, d in enumerate(sorted(cosine, key=lambda d: (-cosine[d], self.index.getDocNo(d))), 1)}
            results = []
            for rank, (score, resume_id, doc_id, exact, meaning) in shown + also:
                meta = self.resumes[resume_id]
                found = [t for t, docs in postings.items() if doc_id in docs]
                results.append({
                    'rank': rank, 'id': resume_id, 'score': score,
                    'exact': exact, 'meaning': meaning,
                    'bm25': bm25.get(doc_id, 0.0), 'cosine': cosine.get(doc_id),
                    'exact_rank': by_exact.get(doc_id), 'meaning_rank': by_meaning.get(doc_id),
                    'found': len(found), 'top_terms': self._weigh(found, doc_id)[:3],
                    'category': meta['category'], 'degrees': meta['degrees'], 'fields': meta['fields'],
                    'reason': ResumeGate(mode).reason(self._assessment(resume_id)),
                })
            return {
                'subject': s['id'], 'mode': mode, 'weight': weight, 'top': top,
                'computational': self.project_gate.passes(s['gate']),
                'counts': {'collection': len(self.resumes), 'pool': len(pool), 'blended': len(rows),
                           'exact': len(bm25), 'meaning': len(cosine),
                           'terms': len(s['terms']), 'terms_in_resumes': len(postings)},
                'timing': {k: round(v, 2) for k, v in timing.items()},
                'spread': spread, 'best_cosine': max(cosine.values()) if cosine else None,
                'results': results[:len(shown)],
                'also': results[len(shown)] if also else None,
            }

    def _assessment(self, resume_id):
        return store._resume_store().get(resume_id).get('hard_layer', {})

    def _weigh(self, terms, doc_id):
        """Each found term with its share of this resume's BM25 score, largest first."""
        import math
        n, average = self.index.numDocs(), self.index.avgDocLength()
        length_weight = (1 - self.bm25.b) + self.bm25.b * self.index.docLength(doc_id) / average
        weighed = []
        for term in terms:
            tf = dict(self.index.getPostingList(term)).get(doc_id, 0)
            idf = math.log(n / self.index.docFreq(term))
            part = idf * ((self.bm25.k1 + 1) * tf / (self.bm25.k1 * length_weight + tf))
            weighed.append({'term': term, 'times': tf, 'in_resumes': self.index.docFreq(term), 'weight': part})
        weighed.sort(key=lambda w: (-w['weight'], w['term']))
        return weighed

    # ---------------------------------------------------------------------- resume
    def resume(self, resume_id, subject_id=None, mode='allow_unknown'):
        """One resume, with what the system read in it for this subject."""
        with self.lock:
            if resume_id not in self.resumes:
                raise NotFound(resume_id)
            record = store._resume_store().get(resume_id)
            text = record['text']
            doc_id = self.index.getDocId(resume_id)
            assessment = record.get('hard_layer', {})
            found, missing = [], []
            if subject_id:
                s = self._subject(subject_id)
                present = [t for t in s['terms'] if doc_id in dict(self.index.getPostingList(t))]
                found = self._weigh([t for t in present if self.index.docFreq(t) < self.index.numDocs()], doc_id)
                missing = [t for t in s['terms'] if t not in present]
            spans = []
            for number, item in enumerate(found):
                words = item['term'].split()
                pattern = r'(?<![^\W_])' + GAP.join(re.escape(w) for w in words) + r'(?![^\W_])'
                for hit in re.finditer(pattern, text):
                    spans.append([hit.start(), hit.end(), number])
            spans.sort()
            kept, edge = [], 0
            for span in spans:           # longest-first is not needed; just drop overlaps
                if span[0] >= edge:
                    kept.append(span)
                    edge = span[1]
            education = GateRules._education_span(text)
            return {
                'id': resume_id, 'text': text, 'spans': kept,
                'removed': [[m.start(), m.end()] for m in PLACEHOLDER.finditer(text)],
                'education': list(education) if education else None,
                'found': found, 'missing': missing,
                'category': self.resumes[resume_id]['category'],
                'words': self.index.docLength(doc_id),
                'gate': {
                    'reason': ResumeGate(mode).reason(assessment),
                    'degrees': assessment.get('degree_levels', []),
                    'degrees_any': assessment.get('degree_levels_any', []),
                    'fields': assessment.get('stem_fields', []),
                    'skills': assessment.get('skill_evidence', []),
                    'scope': assessment.get('scope', ''),
                },
            }
