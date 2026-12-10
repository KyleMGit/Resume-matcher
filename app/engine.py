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
import math
import re
import threading
from pathlib import Path
from time import perf_counter

import numpy as np

import config
import store
import HardLayer.GateRules as GateRules
import PreProcessData.PiiScrubber as PiiScrubber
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

from app.finder import Finder

MODES = ('allow_unknown', 'strict', 'lenient')
DISPLAY_CACHE = Path(__file__).resolve().parent / 'cache' / 'display.json'
# Hand grades for a few projects, {project: {resume id: 3, 1 or 0}}. Not in Git; it travels with the data bundle.
GRADES_CACHE = Path(__file__).resolve().parent / 'cache' / 'grades.json'
# The passage vectors of every resume a list can show, made ahead by app.build_pieces so that a small host
# need not encode them on request (about 15 processor-seconds a resume). Without the files they are encoded live.
PIECES_INDEX, PIECES_VECTORS = (Path(__file__).resolve().parent / 'cache' / name for name in ('pieces.json', 'pieces.npy'))
WS =re.compile(r'\s+')
HEADING = re.compile(
    r'^(?:PROJECT SUMMARY|PROJECT NARRATIVE|ABSTRACT|DESCRIPTION)'
    r'(?:[ \t]*\(provided by applicant\)[ \t]*:?|[ \t]*(?::|\x0d?\n|$))', re.I)
# The separators ProjectTermMatcher allows between the words of one term: anything
# that is neither a word character nor one of its segment boundaries.
GAP = r'(?:[^\w\r\n.,;:!?|()\[\]{}–—]|_)+'
SPACES, BLANK_LINES = re.compile(r'[ \t]+'), re.compile(r'\n{3,}')
MAX_TRIED = 400                  # pasted resumes held in memory (a few kB each), enough for a room of people; past that the oldest is dropped
MAX_PIECES = 200                 # resumes whose passages have been encoded, held in memory
PIECE_WORDS = 45                 # a passage is about this many words
DISCOUNTS = [math.log2(rank + 1) for rank in range(1, 6)]


def passage_spans(text):
    """Cut a resume into passages of about PIECE_WORDS words, breaking at sentence ends
    and line breaks where there are any. Returns [start, end] character offsets."""
    spans, start, words, last = [], None, 0, 0
    for piece in re.finditer(r'[^.!?;\n]+[.!?;\n]*', text):
        count = len(piece.group().split())
        if not count:
            continue
        if start is None:
            start = piece.start()
        # A run with no punctuation at all is cut by word count instead.
        if count > PIECE_WORDS * 2:
            if piece.start() > start:
                spans.append([start, piece.start()])
            tokens = list(re.finditer(r'\S+', piece.group()))
            for i in range(0, len(tokens), PIECE_WORDS):
                chunk = tokens[i:i + PIECE_WORDS]
                spans.append([piece.start() + chunk[0].start(), piece.start() + chunk[-1].end()])
            start, words = None, 0
            continue
        words += count
        last = piece.end()
        if words >= PIECE_WORDS:
            spans.append([start, last])
            start, words = None, 0
    if start is not None and words:
        if spans and words < 12:
            spans[-1][1] = last          # a short tail joins the passage before it
        else:
            spans.append([start, last])
    return [[a, b] for a, b in spans if text[a:b].strip()]


def clean_text(text):
    """The cleaning clean_projects.py applies to an abstract before it is stored."""
    text = (text or '').lstrip()
    while True:
        heading = HEADING.match(text)
        if not heading:
            return WS.sub(' ', text).strip().lower()
        text = text[heading.end():].lstrip()


PLAIN_MARKS = str.maketrans({'‘': "'", '’': "'", '“': '"', '”': '"', '–': '-', '—': '-', ' ': ' '})


def as_stored(text):
    """A resume's text in the shape the stored set has: one run of words, with typewriter quotes and dashes."""
    return WS.sub(' ', text.translate(PLAIN_MARKS)).strip()


def clean_resume(text):
    """The cleaning clean_resumes.py applies to a resume before it is stored.

    Two things differ, and both are said on the page: a person's name is not removed
    (the stored set used counts across the whole collection to spot names), and the
    optional spaCy pass is not run.
    """
    def tidy(t):
        t = SPACES.sub(' ', t.replace('\r\n', '\n').replace('\r', '\n'))
        return BLANK_LINES.sub('\n\n', t).strip()
    scrubbed, removed = PiiScrubber.scrub(tidy(text or ''), use_ner=False)
    return tidy(scrubbed).lower(), sum(removed.values())


_SECTION = re.compile(
    r'\s+(?:(?:professional|executive|career|skill|core|work|technical|relevant|personal|job)\s+)?'
    r'(?:summary|profile|accomplishments|background|experience|highlights|skills|objective|overview|education|'
    r'qualifications|expertise|interests|competencies|certifications|accreditations|strengths|history)\b')


def headline(text):
    """The job title a resume opens with: its first line, up to the first section heading. Empty where none reads cleanly."""
    first = (text or '').strip().split('\n', 1)[0].strip()
    cut = _SECTION.search(first)
    head = (first[:cut.start()] if cut else first).strip(' ,;:-/')
    # A first line that is a scrubbed name or address ("[name]") is no title.
    return head if 2 <= len(head) <= 70 and '[' not in head else ''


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
                'title': headline(record.get('text', '')),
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
        self.finder = Finder()       # what the find box and the All projects filter search
        for project_id, record in store.iter_projects():
            gate = record.get('hard_layer', {})
            meta = record.get('meta', {})
            shown = display.get(project_id, {})
            described = shown.get('abstract') or record['abstract'] or ''
            terms = record['terms'] if isinstance(record['terms'], (list, tuple)) else [str(record['terms'] or '')]
            self.finder.add(project_id, shown.get('title') or record['title'], (meta.get('org_dept') or '').title(),
                            meta.get('agency') or '', described, [str(t) for t in terms])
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
        self.finder.ready()
        self.grades = json.loads(GRADES_CACHE.read_text(encoding='utf-8')) if GRADES_CACHE.is_file() else {}
        self.pieces = {}            # resume id -> (passage spans, their vectors), filled by passages()
        self.pieces_lock = threading.Lock()   # held while a resume's passages are encoded, outside self.lock
        self.matches = {}
        self.tried = {}              # pasted resumes, by id
        self.holders = {}            # pasted item id -> the tokens of the browsers that hold it
        self.tables = None           # built once by _tables()
        self.agreement = None        # worked out once by encoder_agreement()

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
                'encoder': self.encoder_agreement(),
                'graded': [{'id': p, 'title': self.projects[p]['title'], 'resumes': len(g)}
                           for p, g in self.grades.items() if p in self.projects],
            }

    def list_projects(self):
        with self.lock:
            return list(self.projects.values()) + [self._match_row(m) for m in self.matches.values()]

    def find(self, q, mine=()):
        """The projects a typed query means (see finder.py). mine: the ids of the asker's own pasted
        descriptions, the only pasted ones searched."""
        with self.lock:
            pasted = [(m['id'], m['title'], m['abstract'], m['terms']) for m in (self.matches.get(i) for i in mine) if m]
        return self.finder.find(q or '', pasted)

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
            # The terms that weigh most come first: the fewer resumes hold a term, the more BM25 gives for it.
            usable.sort(key=lambda t: (self.index.docFreq(t), t))
            return {
                'id': s['id'], 'title': s['title'], 'abstract': s['abstract'],
                'yours': s['id'] in self.matches, 'graded': s['id'] in self.grades,
                'terms': s['terms'], 'terms_in_resumes': usable,
                'signals': s['gate'].get('signals', []), 'evidence': s['gate'].get('evidence', {}),
                'computational': self.project_gate.passes(s['gate']),
                'dept': (meta.get('org_dept') or '').title(), 'agency': meta.get('agency') or '',
                'year': meta.get('fiscal_year'),
                'has_vector': s['vector'] is not None,
            }

    # Who holds a pasted item. Its id comes from its text, so two people who paste the same text
    # (the form offers everyone the same examples) share one copy. Each browser sends a token of its
    # own; the copy is dropped only when the last browser holding it removes it.
    def _hold(self, item_id, holder):
        self.holders.setdefault(item_id, set()).add(holder or '')

    def _release(self, item_id, holder):
        """True when nobody holds the item any longer."""
        held = self.holders.get(item_id, set())
        held.discard(holder or '')
        if held:
            return False
        self.holders.pop(item_id, None)
        return True

    def add_match(self, text, holder=None):
        """Read a pasted description the way a stored project was read."""
        cleaned = clean_text(text)
        if not cleaned:
            raise ValueError('The description is empty.')
        # The same text always gets the same id, so a shortlist kept against it
        # still points at it after the server restarts and the text is pasted again.
        match_id = 'm-' + hashlib.sha256(cleaned.encode('utf-8')).hexdigest()[:10]
        with self.lock:
            self._hold(match_id, holder)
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
        vector, encode_ms = self._encode_apart(cleaned, is_query=True)
        with self.lock:
            self._hold(match_id, holder)
            if match_id not in self.matches:
                first = WS.sub(' ', text).strip()
                title = first if len(first) <= 84 else first[:82].rsplit(' ', 1)[0].rstrip(' .,;:') + '…'
                self.matches[match_id] = {
                    'id': match_id, 'title': title, 'abstract': WS.sub(' ', text).strip(), 'terms': terms,
                    'vector': vector, 'gate': gate, 'meta': {},
                    'timing': {'read_ms': round(read_ms, 1), 'encode_ms': round(encode_ms)},
                }
            known = self.matches[match_id]
            return {'id': match_id, **known['timing'], 'computational': known['gate']['computational'],
                    'signals': known['gate']['signals'], 'terms': len(known['terms'])}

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

    def remove_match(self, match_id, holder=None):
        with self.lock:
            if self._release(match_id, holder):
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

    def _docno(self, doc_id):
        """A stored resume's id, or a pasted resume's own id (it has no place in the index)."""
        return doc_id if isinstance(doc_id, str) else self.index.getDocNo(doc_id)

    def _blend(self, s, top, mode, weight, extra=None):
        """extra is a pasted resume, scored as one more member of the pool."""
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
        size = len(pool)
        if extra is not None and pool and ResumeGate(mode).passes(extra['assessment']):
            size += 1
            exact = self._extra_bm25(extra, s['terms'])
            if exact > 0:
                bm25[extra['id']] = exact
            if s['vector'] is not None:
                cosine[extra['id']] = self._extra_cosine(extra, s['vector'])
        lexical_norm = normalize(bm25, include_zero=len(bm25) < size)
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
            rows.append((weight * exact + (1 - weight) * meaning, self._docno(doc_id), doc_id, exact, meaning))
        # A stored resume's id is all digits, so a pasted one ("r-…") sorts after any it ties with.
        rows.sort(key=lambda row: (-row[0], row[1]))
        timing['blend_ms'] = (perf_counter() - started) * 1000
        return pool, bm25, cosine, rows, timing

    def rank(self, subject_id, top=5, mode='allow_unknown', weight=0.25, include=None, extra=None):
        """The top results. include names one more stored resume to return with its true
        rank; extra names a pasted resume to rank as one more member of the pool."""
        with self.lock:
            s = self._subject(subject_id)
            tried = self._tried(extra) if extra else None
            pool, bm25, cosine, rows, timing = self._blend(s, top, mode, weight, tried)
            ranked = list(enumerate(rows, 1))
            shown = ranked[:top]
            also = [entry for entry in ranked[top:] if entry[1][1] == include][:1]
            mine = [entry for entry in ranked[top:] if entry[1][1] == extra][:1]
            postings = {t: dict(self.index.getPostingList(t)) for t in s['terms']
                        if 0 < self.index.docFreq(t) < self.index.numDocs()}
            # How the blended scores of every scored resume are spread, in 25 equal steps.
            spread = [0] * 25
            for row in rows:
                spread[min(24, max(0, int(row[0] * 25)))] += 1
            # Where each resume would stand on one part alone.
            by_exact = {d: i for i, d in enumerate(sorted(bm25, key=lambda d: (-bm25[d], self._docno(d))), 1)}
            by_meaning = {d: i for i, d in enumerate(sorted(cosine, key=lambda d: (-cosine[d], self._docno(d))), 1)}
            grades = self.grades.get(s['id'])
            results = []
            for rank, (score, resume_id, doc_id, exact, meaning) in shown + also + mine:
                pasted = isinstance(doc_id, str)
                assessment = tried['assessment'] if pasted else self._assessment(resume_id)
                found = [t for t, docs in postings.items() if (t in tried['tf'] if pasted else doc_id in docs)]
                results.append({
                    'rank': rank, 'id': resume_id, 'score': score,
                    'exact': exact, 'meaning': meaning,
                    'bm25': bm25.get(doc_id, 0.0), 'cosine': cosine.get(doc_id),
                    'exact_rank': by_exact.get(doc_id), 'meaning_rank': by_meaning.get(doc_id),
                    'found': len(found), 'top_terms': self._weigh(found, doc_id)[:3],
                    'category': '' if pasted else self.resumes[resume_id]['category'],
                    'title': '' if pasted else self.resumes[resume_id]['title'],
                    'degrees': assessment.get('degree_levels', []), 'fields': assessment.get('stem_fields', []),
                    'reason': ResumeGate(mode).reason(assessment),
                    'yours': pasted, 'grade': grades.get(resume_id) if grades else None,
                })
            ranked_extra = tried is not None and any(row[2] == extra for row in rows)
            return {
                'subject': s['id'], 'mode': mode, 'weight': weight, 'top': top,
                'computational': self.project_gate.passes(s['gate']),
                'counts': {'collection': len(self.resumes), 'pool': len(pool) + ranked_extra, 'blended': len(rows),
                           'exact': len(bm25), 'meaning': len(cosine),
                           'terms': len(s['terms']), 'terms_in_resumes': len(postings)},
                'timing': {k: round(v, 2) for k, v in timing.items()},
                'spread': spread, 'best_cosine': max(cosine.values()) if cosine else None,
                'results': results[:len(shown)],
                'also': results[len(shown)] if also else None,
                'mine': results[-1] if mine else None,
                # Why a pasted resume asked for is not in the list at all, if it is not.
                'mine_out': None if tried is None or ranked_extra else ResumeGate(mode).reason(tried['assessment']),
                'graded': self._graded(grades, [row[1] for row in rows[:5]]) if grades else None,
            }

    @staticmethod
    def _graded(grades, top):
        """nDCG@5 of one list against the hand grades, as scripts/checks/relevance_eval.py works it out:
        gain 3, 1 or 0, and the ideal list drawn from every graded resume of the project. A pasted
        resume has no grade, so a list that holds one, or any other ungraded resume, gets no figure."""
        dcg = lambda values: sum(value / discount for value, discount in zip(values, DISCOUNTS))
        got = [grades.get(resume_id) for resume_id in top]
        ideal = dcg(sorted(grades.values(), reverse=True))
        missing = sum(g is None for g in got)
        return {'top': got, 'resumes': len(grades), 'ungraded': missing,
                'ndcg5': dcg(got) / ideal if ideal and not missing else None}

    def _assessment(self, resume_id):
        return store._resume_store().get(resume_id).get('hard_layer', {})

    # -------------------------------------------------------------- pasted resumes
    def _tried(self, resume_id):
        if resume_id not in self.tried:
            raise NotFound(resume_id)
        return self.tried[resume_id]

    def encoder_agreement(self):
        """Cosine between one stored project vector and the same abstract encoded on this machine.

        The stored vectors were made on an Intel-type processor. The 8-bit model gives noticeably
        different numbers on other processors (about 0.8 on Apple silicon against 0.99), and then
        pasted text scores low on meaning against stored vectors. Worked out once, then kept.
        """
        with self.lock:
            if self.agreement is None:
                project_id = next(p for p, meta in self.projects.items() if meta['computational'] and p in self.project_vectors)
                live = self.encoder.encode([store.get_project_abstract(project_id)], is_query=True)[0]
                self.agreement = float(live @ self.project_vectors[project_id])
            return self.agreement

    def _extra_bm25(self, extra, terms):
        """BM25RetrievalModel's score for a resume that is not in the index. Collection
        counts (how many resumes hold a term, the average length) stay those of the index."""
        n, average = self.index.numDocs(), self.index.avgDocLength()
        length_weight = (1 - self.bm25.b) + self.bm25.b * extra['length'] / average
        score = 0.0
        for term in dict.fromkeys(terms):
            tf, df = extra['tf'].get(term, 0), self.index.docFreq(term)
            if not tf or df == 0 or df == n:
                continue
            score += math.log(n / df) * ((self.bm25.k1 + 1) * tf / (self.bm25.k1 * length_weight + tf))
        return score

    def _extra_cosine(self, extra, vector):
        return float(np.clip(extra['vector'] @ vector, -1.0, 1.0))

    def _reading(self, assessment, tf, length, removed):
        return {
            'degrees': assessment.get('degree_levels', []), 'degrees_any': assessment.get('degree_levels_any', []),
            'fields': assessment.get('stem_fields', []), 'scope': assessment.get('scope', ''),
            'reasons': {mode: ResumeGate(mode).reason(assessment) for mode in MODES},
            'passes': {mode: ResumeGate(mode).passes(assessment) for mode in MODES},
            'terms': len(tf), 'words': length, 'removed': removed,
        }

    def read_resume(self, text):
        """What the degree gate and the term scan find in a resume. Nothing is encoded or kept."""
        cleaned, removed = clean_resume(text)
        if not cleaned:
            return {'empty': True}
        with self.lock:
            found, length = self.matcher.scan(cleaned)
            return self._reading(GateRules.assess_resume(cleaned), set(found), length, removed)

    def add_resume(self, text, holder=None):
        """Read a pasted resume the way a stored one was read, and encode it. Held in memory only."""
        cleaned, removed = clean_resume(text)
        if not cleaned:
            raise ValueError('The resume is empty.')
        resume_id = 'r-' + hashlib.sha256(cleaned.encode('utf-8')).hexdigest()[:10]
        with self.lock:
            self._hold(resume_id, holder)
            if resume_id in self.tried:
                return {'id': resume_id}
            started = perf_counter()
            found, length = self.matcher.scan(cleaned)
            tf = {}
            for term in found:
                tf[term] = tf.get(term, 0) + 1
            assessment = GateRules.assess_resume(cleaned)
            read_ms = (perf_counter() - started) * 1000
        # build_embeddings.py encodes a resume as a document, with the removal markers taken out.
        # The stored resumes are running text with hardly a line break (two in the median one), and
        # the encoder reads layout: the same words laid out in sections scored higher than they did
        # on one line, and differently as a PDF than as a Word file. So an added resume is encoded
        # in the stored ones' shape, and ranks the same whichever way it arrives.
        vector, encode_ms = self._encode_apart(as_stored(PLACEHOLDER.sub(' ', cleaned)), is_query=False)
        with self.lock:
            self._hold(resume_id, holder)
            if resume_id not in self.tried:
                while len(self.tried) >= MAX_TRIED:
                    self.holders.pop(next(iter(self.tried)), None)
                    self.tried.pop(next(iter(self.tried)))
                self.tried[resume_id] = {
                    'id': resume_id, 'text': cleaned, 'tf': tf, 'length': length, 'vector': vector,
                    'assessment': assessment, 'removed': removed,
                    'timing': {'read_ms': round(read_ms, 1), 'encode_ms': round(encode_ms)},
                }
            return {'id': resume_id}

    def _encode_apart(self, text, is_query):
        """One text's vector and the milliseconds it took, made without the engine's lock.

        Encoding takes a second or two on a small host. Under the engine's lock every list would wait
        for it, and a room of people adding resumes at once would stall each other's pages; the
        encoder's own lock keeps it to one text at a time."""
        with self.pieces_lock:
            started = perf_counter()
            vector = self.encoder.encode([text], is_query=is_query)[0]
            return vector, (perf_counter() - started) * 1000

    def remove_resume(self, resume_id, holder=None):
        with self.lock:
            if self._release(resume_id, holder):
                self.tried.pop(resume_id, None)

    def mine(self, ids, holder=None):
        """Which of these pasted resumes and descriptions are still held, with enough to list them.
        A browser keeps the ids of what it added; after a restart the server holds none of them.
        A browser that lists an item the server holds is counted among its holders: it has the text,
        and may have added it before another browser put the same text back after a restart."""
        with self.lock:
            held = []
            for item in ids[:60]:
                if holder and (item in self.tried or item in self.matches):
                    self._hold(item, holder)
                if item in self.tried:
                    tried = self.tried[item]
                    assessment = tried['assessment']
                    held.append({'id': item, 'kind': 'resume', 'words': tried['length'], 'terms': len(tried['tf']),
                                 'degrees': assessment.get('degree_levels', []), 'fields': assessment.get('stem_fields', []),
                                 'passes': {mode: ResumeGate(mode).passes(assessment) for mode in MODES}})
                elif item in self.matches:
                    held.append(dict(self._match_row(self.matches[item]), kind='project'))
            return held

    def _tables(self):
        """Each eligible resume's two raw scores for each computational project, worked out
        once with the same two calls rank() makes, so fit() can place a pasted resume in
        every project's list at once."""
        if self.tables is None:
            docs = sorted(set().union(*self.pools.values()))
            projects = [p for p, meta in self.projects.items() if meta['computational']]
            exact = np.zeros((len(docs), len(projects)))
            meaning = np.full((len(docs), len(projects)), np.nan)
            row, everyone, terms = {d: i for i, d in enumerate(docs)}, frozenset(docs), []
            for column, project_id in enumerate(projects):
                with self.lock:
                    s = self._subject(project_id)
                    terms.append(s['terms'])
                    for doc_id, score in self._lexical(s['terms'], everyone).items():
                        exact[row[doc_id], column] = score
                    for doc_id, score in self._semantic(s['vector'], everyone).items():
                        meaning[row[doc_id], column] = score
            masks = {mode: np.array([d in self.pools[mode] for d in docs]) for mode in MODES}
            with self.lock:
                self.tables = {'projects': projects, 'terms': terms, 'exact': exact, 'meaning': meaning, 'masks': masks}
        return self.tables

    def fit(self, resume_id, top=5, mode='allow_unknown', weight=0.25, every=False):
        """Where a pasted resume would rank in every computational project's list, best first.
        The arithmetic is _blend()'s, done for all projects at once; app/check.py compares the two.
        every adds its rank in each list it is in, by project id, for the interface's navigation."""
        if mode not in MODES:
            raise ValueError('Unknown degree setting.')
        if not 0 <= weight <= 1:
            raise ValueError('The mix must be between 0 and 1.')
        tables = self._tables()
        with self.lock:
            tried = self._tried(resume_id)
            reading = self._reading(tried['assessment'], tried['tf'], tried['length'], tried['removed'])
            out = {'id': resume_id, 'mode': mode, 'weight': weight, 'top': top, 'reading': reading,
                   'timing': tried['timing'], 'projects': len(tables['projects']), 'results': [], 'counts': None}
            if not reading['passes'][mode]:
                return out
            started = perf_counter()
            mask = tables['masks'][mode]
            exact, meaning = tables['exact'][mask], tables['meaning'][mask]
            mine_exact = np.array([self._extra_bm25(tried, terms) for terms in tables['terms']])
            mine_meaning = np.array([np.nan if self.project_vectors.get(p) is None else self._extra_cosine(tried, self.project_vectors[p])
                                     for p in tables['projects']])
            size = exact.shape[0] + 1
            with np.errstate(invalid='ignore', divide='ignore'):
                # Exact terms: from zero when some resume shares no term, else from the lowest score.
                scored = (exact > 0).sum(axis=0) + (mine_exact > 0)
                low = np.where(scored < size, 0.0, np.minimum(np.where(exact > 0, exact, np.inf).min(axis=0), np.where(mine_exact > 0, mine_exact, np.inf)))
                width = np.maximum(exact.max(axis=0), mine_exact) - low
                exact_norm = np.where((width > 0) & (exact > 0), (exact - low) / width, 0.0)
                mine_exact_norm = np.where((width > 0) & (mine_exact > 0), (mine_exact - low) / width, 0.0)
                # Meaning: between the least and the most similar resume.
                low = np.fmin(np.nanmin(meaning, axis=0), mine_meaning)
                width = np.fmax(np.nanmax(meaning, axis=0), mine_meaning) - low
                meaning_norm = np.where((width > 0) & ~np.isnan(meaning), (meaning - low) / width, 0.0)
                mine_meaning_norm = np.where((width > 0) & ~np.isnan(mine_meaning), (mine_meaning - low) / width, 0.0)
            score = weight * exact_norm + (1 - weight) * meaning_norm
            mine = weight * mine_exact_norm + (1 - weight) * mine_meaning_norm
            # The arms with zero weight add no candidates, as in _blend().
            listed = np.zeros(exact.shape, dtype=bool)
            mine_listed = np.zeros(mine.shape, dtype=bool)
            if weight > 0:
                listed |= exact > 0
                mine_listed |= mine_exact > 0
            if weight < 1:
                listed |= ~np.isnan(meaning)
                mine_listed |= ~np.isnan(mine_meaning)
            rank = 1 + (listed & (score >= mine)).sum(axis=0)
            order = sorted((i for i in range(len(rank)) if mine_listed[i]), key=lambda i: (rank[i], -mine[i], tables['projects'][i]))
            for i in order[:top]:
                project = self.projects[tables['projects'][i]]
                usable = [t for t in tables['terms'][i] if t in tried['tf'] and 0 < self.index.docFreq(t) < self.index.numDocs()]
                out['results'].append({
                    'id': project['id'], 'title': project['title'], 'dept': project['dept'], 'agency': project['agency'],
                    'rank': int(rank[i]), 'score': float(mine[i]), 'exact': float(mine_exact_norm[i]), 'meaning': float(mine_meaning_norm[i]),
                    'found': len(usable), 'top_terms': [w['term'] for w in self._weigh(usable, resume_id)[:3]],
                })
            ranks = rank[mine_listed]
            if every:
                out['ranks'] = {tables['projects'][i]: int(rank[i]) for i in range(len(rank)) if mine_listed[i]}
            close = mine_meaning[~np.isnan(mine_meaning)]
            out['best_cosine'] = float(close.max()) if close.size else None
            out['sky'] = sorted(int(r) for r in ranks)
            by = {}
            for i in range(len(rank)):
                if mine_listed[i]:
                    row = by.setdefault(self.projects[tables['projects'][i]]['agency'] or 'Other', [0, 0, 10 ** 9])
                    row[0] += 1
                    row[1] += int(rank[i] <= 20)
                    row[2] = min(row[2], int(rank[i]))
            out['institutes'] = [{'agency': a, 'lists': v[0], 'top20': v[1], 'best': v[2]}
                                 for a, v in sorted(by.items(), key=lambda kv: (-kv[1][1], kv[1][2], kv[0]))[:6]]
            out['counts'] = {'pool': size, 'listed': int(mine_listed.sum()), 'first': int((ranks == 1).sum()),
                             'top5': int((ranks <= 5).sum()), 'top20': int((ranks <= 20).sum())}
            out['timing'] = dict(tried['timing'], fit_ms=round((perf_counter() - started) * 1000))
            return out

    def encode_pieces(self, text, spans):
        """One vector for each passage of a resume."""
        if not spans:
            return np.zeros((0, 768), dtype=np.float32)
        return self.encoder.encode([PLACEHOLDER.sub(' ', text[a:b]).strip() or '.' for a, b in spans], is_query=False)

    def _stored_pieces(self, resume_id, text, count):
        """The passage vectors made ahead for a stored resume, or None where there are none for this text."""
        if not hasattr(self, 'stored_pieces'):
            self.stored_pieces = None
            if PIECES_INDEX.is_file() and PIECES_VECTORS.is_file():
                self.stored_pieces = (json.loads(PIECES_INDEX.read_text(encoding='utf-8')), np.load(PIECES_VECTORS, mmap_mode='r'))
        if self.stored_pieces is None:
            return None
        index, vectors = self.stored_pieces
        at = index.get(str(resume_id))
        # [first row, passages, length of the text they were cut from]: anything else and the text has changed.
        if not at or at[1] != count or at[2] != len(text) or at[0] + count > len(vectors):
            return None
        return np.array(vectors[at[0]:at[0] + count], dtype=np.float32)

    def passages(self, resume_id, subject_id, top=3):
        """The passages of one resume closest in meaning to a project when each is read on its own.
        The score itself compares the whole resume; this only shows where the likeness is strongest."""
        with self.lock:
            s = self._subject(subject_id)
            pasted = self.tried.get(resume_id)
            if pasted is None and resume_id not in self.resumes:
                raise NotFound(resume_id)
            if s['vector'] is None:
                return {'passages': [], 'pieces': 0}
            text = pasted['text'] if pasted else store._resume_store().get(resume_id)['text']
            held = self.pieces.get(resume_id)
            if held is None:
                spans = passage_spans(text)
                vectors = None if pasted else self._stored_pieces(resume_id, text, len(spans))
                if vectors is not None:
                    held = self._hold_pieces(resume_id, spans, vectors)
        if held is None:
            # Encoding takes seconds, so it runs without the engine's lock and other requests are answered
            # meanwhile; its own lock keeps it to one resume at a time.
            with self.pieces_lock:
                with self.lock:
                    held = self.pieces.get(resume_id)
                if held is None:
                    vectors = self.encode_pieces(text, spans)
                    with self.lock:
                        held = self._hold_pieces(resume_id, spans, vectors)
        spans, vectors = held
        scores = np.clip(vectors @ s['vector'], -1.0, 1.0)
        best = sorted(range(len(spans)), key=lambda i: (-scores[i], i))[:top]
        return {'passages': [[spans[i][0], spans[i][1], float(scores[i])] for i in best], 'pieces': len(spans)}

    def _hold_pieces(self, resume_id, spans, vectors):
        while len(self.pieces) >= MAX_PIECES:
            self.pieces.pop(next(iter(self.pieces)))
        self.pieces[resume_id] = (spans, vectors)
        return spans, vectors

    def _weigh(self, terms, doc_id):
        """Each found term with its share of this resume's BM25 score, largest first."""
        pasted = self.tried[doc_id] if isinstance(doc_id, str) else None
        n, average = self.index.numDocs(), self.index.avgDocLength()
        length = pasted['length'] if pasted else self.index.docLength(doc_id)
        length_weight = (1 - self.bm25.b) + self.bm25.b * length / average
        weighed = []
        for term in terms:
            tf = pasted['tf'].get(term, 0) if pasted else dict(self.index.getPostingList(term)).get(doc_id, 0)
            idf = math.log(n / self.index.docFreq(term))
            part = idf * ((self.bm25.k1 + 1) * tf / (self.bm25.k1 * length_weight + tf))
            weighed.append({'term': term, 'times': tf, 'in_resumes': self.index.docFreq(term), 'weight': part})
        weighed.sort(key=lambda w: (-w['weight'], w['term']))
        return weighed

    # ---------------------------------------------------------------------- resume
    def resume(self, resume_id, subject_id=None, mode='allow_unknown'):
        """One resume, with what the system read in it for this subject."""
        with self.lock:
            pasted = self.tried.get(resume_id)
            if pasted is None and resume_id not in self.resumes:
                raise NotFound(resume_id)
            if pasted:
                text, doc_id, assessment = pasted['text'], resume_id, pasted['assessment']
            else:
                record = store._resume_store().get(resume_id)
                text = record['text']
                doc_id = self.index.getDocId(resume_id)
                assessment = record.get('hard_layer', {})
            found, missing, lacking = [], [], []
            if subject_id:
                s = self._subject(subject_id)
                if pasted:
                    present = [t for t in s['terms'] if t in pasted['tf']]
                else:
                    present = [t for t in s['terms'] if doc_id in dict(self.index.getPostingList(t))]
                found = self._weigh([t for t in present if 0 < self.index.docFreq(t) < self.index.numDocs()], doc_id)
                missing = [t for t in s['terms'] if t not in present]
                # The project's terms this resume lacks, rarest first: the ones BM25 would give most for.
                lacking = sorted((t for t in missing if 0 < self.index.docFreq(t) < self.index.numDocs()),
                                 key=lambda t: (self.index.docFreq(t), t))[:5]
            spans = []
            for number, item in enumerate(found):
                words = item['term'].split()
                pattern = r'(?<![^\W_])' + GAP.join(re.escape(w) for w in words) + r'(?![^\W_])'
                for hit in re.finditer(pattern, text):
                    spans.append([hit.start(), hit.end(), number])
            spans.sort(key=lambda span: (span[0], -span[1]))
            kept, edge = [], 0
            for span in spans:           # at one starting point the longer term wins ("data quality" over "data")
                if span[0] >= edge:
                    kept.append(span)
                    edge = span[1]
            education = GateRules._education_span(text)
            return {
                'id': resume_id, 'text': text, 'spans': kept,
                'removed': [[m.start(), m.end()] for m in PLACEHOLDER.finditer(text)],
                'education': list(education) if education else None,
                'found': found, 'missing': missing, 'lacking': lacking,
                'category': '' if pasted else self.resumes[resume_id]['category'],
                'title': '' if pasted else self.resumes[resume_id]['title'],
                'words': pasted['length'] if pasted else self.index.docLength(doc_id),
                'yours': bool(pasted),
                'gate': {
                    'reason': ResumeGate(mode).reason(assessment),
                    'degrees': assessment.get('degree_levels', []),
                    'degrees_any': assessment.get('degree_levels_any', []),
                    'fields': assessment.get('stem_fields', []),
                    'skills': assessment.get('skill_evidence', []),
                    'scope': assessment.get('scope', ''),
                },
            }
