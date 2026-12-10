"""Which projects a typed query means, for the find box and the All projects filter.

A query is read the way a person types it:
- filler words ("the", "for", "one", "about", "projects") are dropped;
- a word matches whole words and their plurals when the collection has that word ("sleep" is not
  "sleeping"), and the start of a word while it is still being typed ("enac" finds ENACT);
- an apostrophe stays inside its word, and one-letter pieces are ignored;
- a grant number matches in any form: whole, without its year, its serial alone, spaced or hyphenated;
- a word found nowhere falls back to the nearest spelling in the titles, departments and NIH terms;
- when no project has every word, the projects with the most of them are returned, and the answer says so.
Nothing here touches how resumes are scored.
"""
import bisect
import math
import re
import unicodedata

# Words of asking and talking, never searched: "which projects use deep learning on MRI" is a search for
# deep, learning and MRI, and "the" alone is nothing to look for.
FILLER = frozenset('''a an the of for and or but nor in on at to with without by from about into onto as than then so if
is are was were be been being am do does did done have has had having can could would should will shall may might must
it its this that these those there here i me my we our you your they them their he she his her
which what where who whom whose how why when any some each every both either such same other another also just only very
find show showing list give tell get see looking look want wanted need needs please help helps
use uses used using involve involves involved involving include includes included including
related relating regarding concerning based between among within across during while'''.split())
# Words that say "a project" and little else: left out beside other words, searched when they are all there is.
LOOSE = frozenset('''one ones project projects grant grants study studies research thing things something anything
stuff work works working'''.split())
# The few of those words that also close a phrase. Straight after a word that is searched they are part of what
# was typed ("substance use", "sleep study", "social work"); after "which projects" they are still asking.
TAIL = frozenset('use work study studies research'.split())
# NIH institutes and centres by the code NIH uses; the same names app.js shows, so a search for "aging" finds NIA.
INSTITUTES = {
    'NCI': 'Cancer', 'NHLBI': 'Heart, lung and blood', 'NIAID': 'Allergy and infectious diseases', 'NIMH': 'Mental health',
    'NIDDK': 'Diabetes, digestive and kidney', 'NINDS': 'Neurological disorders and stroke', 'NIA': 'Aging',
    'NIGMS': 'General medical sciences', 'NIDA': 'Drug abuse', 'NICHD': 'Child health and development',
    'NIDCD': 'Deafness and communication', 'NIAMS': 'Arthritis, muscle and skin', 'NIDCR': 'Dental and craniofacial',
    'NEI': 'Eye', 'NIAAA': 'Alcohol abuse and alcoholism', 'NIEHS': 'Environmental health', 'NINR': 'Nursing research',
    'NCATS': 'Translational sciences', 'NLM': 'Library of Medicine', 'NIBIB': 'Imaging and bioengineering',
    'FIC': 'Fogarty International Center', 'NIMHD': 'Minority health', 'OD': 'Office of the Director',
    'NCCIH': 'Complementary and integrative health', 'NHGRI': 'Human genome research', 'NCIPC': 'Injury prevention (CDC)',
    'NCIRD': 'Immunization and respiratory diseases (CDC)', 'AHRQ': 'Healthcare research and quality',
    'NCCDPHP': 'Chronic disease prevention (CDC)', 'NIOSH': 'Occupational safety and health (CDC)',
    'FDA': 'Food and Drug Administration',
}
APOSTROPHE = re.compile(r"(?<=[a-z0-9])['’](?=[a-z])")
WORD = re.compile(r'[a-z0-9]+')
MAX_WORDS = 8
MAX_CLOSEST = 40                 # projects listed when none has every word
COMMON = 8                       # a word this many projects use is a whole word, not the start of a longer one
FEW = 8                          # fewer listings than this with every word, and the near misses are listed too


def plain(text):
    """Lower case, accents dropped, an apostrophe inside a word removed: "Alzheimer's" reads "alzheimers"."""
    text = unicodedata.normalize('NFD', (text or '').lower())
    return APOSTROPHE.sub('', ''.join(c for c in text if not unicodedata.combining(c)))


def words_of(text):
    return WORD.findall(plain(text))


def stem(word):
    """A word without its plural or possessive ending, so "sensors" and "sensor" are one word."""
    if len(word) > 4 and word.endswith('ies'):
        return word[:-3] + 'y'
    if len(word) > 4 and word.endswith('es') and word[:-2].endswith(('s', 'x', 'z', 'ch', 'sh')):
        return word[:-2]
    if len(word) > 3 and word.endswith('s') and not word.endswith(('ss', 'us', 'is')):
        return word[:-1]
    return word


def distance(a, b, limit):
    """Edit distance counting a swap of two neighbouring letters as one, or limit + 1 once it is past the limit."""
    if abs(len(a) - len(b)) > limit:
        return limit + 1
    before, last = None, list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        row = [i]
        for j, cb in enumerate(b, 1):
            cost = min(last[j] + 1, row[j - 1] + 1, last[j - 1] + (ca != cb))
            if before is not None and i > 1 and j > 1 and ca == b[j - 2] and a[i - 2] == cb:
                cost = min(cost, before[j - 2] + 1)
            row.append(cost)
        if min(row) > limit:
            return limit + 1
        before, last = last, row
    return last[-1]


def pattern(forms=None, prefix=None):
    """A pattern for a word in running text: any of its forms whole, or a word that starts with the prefix."""
    loose = lambda w: re.escape(w[:-1]) + "['’]?s" if w.endswith('s') and len(w) > 2 else re.escape(w)
    ways = [re.escape(prefix) + '[a-z0-9]*'] if prefix else []
    ways += [loose(w) for w in sorted(forms or (), key=len, reverse=True) if not (prefix and w.startswith(prefix))]
    return r'(?<![a-z0-9])(?:' + '|'.join(ways) + r')(?![a-z0-9])'


class Finder:
    def __init__(self):
        self.rows = {}               # project id -> what find() reads of it
        self.vocabulary = []         # every word of every stored project, sorted, for words still being typed
        self.by_stem = {}            # stem -> the words that share it
        self.used = {}               # word -> how many stored projects have it
        self.spellings = {}          # word of a title, department, institute or NIH term -> projects that have it

    def add(self, project_id, title, dept, agency, described, terms):
        """One stored project. Call ready() after the last."""
        named = words_of(title)
        details = words_of(' '.join([dept or '', agency or '', INSTITUTES.get(agency, '')]))
        term_words = words_of(' ; '.join(terms))
        self.rows[project_id] = {
            'title': frozenset(named), 'details': frozenset(details), 'named': title or '',
            'text': frozenset(words_of(described)) | frozenset(term_words),
            'number': re.sub(r'[^a-z0-9]', '', project_id.lower()), 'described': described, 'terms': terms,
        }
        for word in set(named) | set(details) | set(term_words):
            if len(word) >= 4 and word.isalpha():
                self.spellings[word] = self.spellings.get(word, 0) + 1

    def ready(self):
        for row in self.rows.values():
            for word in row['title'] | row['details'] | row['text']:
                self.used[word] = self.used.get(word, 0) + 1
        self.vocabulary = sorted(w for w in self.used if len(w) > 1)
        for word in self.vocabulary:
            self.by_stem.setdefault(stem(word), set()).add(word)

    def _forms(self, word, extra):
        """The words a typed word stands for: itself and its plurals when the collection has it,
        else every word that starts with it. (forms, typed as a prefix?)
        A word only a few projects use may still be the start of another ("enac" on the way to ENACT),
        so it stands for both; a common one ("sleep") stands for itself, not for "sleeping"."""
        root = stem(word)
        whole = set(self.by_stem.get(root, ())) | {w for w in extra if stem(w) == root}
        if len(word) < 3 or sum(self.used.get(w, 1) for w in whole) >= COMMON:
            return whole, False
        at = bisect.bisect_left(self.vocabulary, word)
        started = set()
        while at < len(self.vocabulary) and self.vocabulary[at].startswith(word):
            started.add(self.vocabulary[at])
            at += 1
        started |= {w for w in extra if w.startswith(word)}
        return (started | whole, bool(started - whole))

    def _nearest(self, word):
        """The closest spelling among the words of titles, departments and NIH terms, or None."""
        if len(word) < 4 or not word.isalpha():
            return None
        limit = 1 if len(word) < 7 else 2
        best = None
        # A slip usually leaves the first letter alone; words that keep it are tried first.
        for same_start in (True, False):
            for known, count in self.spellings.items():
                if (known[0] == word[0]) != same_start:
                    continue
                d = distance(word, known, limit if same_start else 1)
                if d <= (limit if same_start else 1) and (best is None or (d, -count) < best[:2]):
                    best = (d, -count, known)
            if best:
                return best[2]
        return None

    def find(self, q, pasted=()):
        """pasted: the asker's own descriptions, as (id, title, text, terms)."""
        typed = [w for w in words_of(q) if len(w) > 1][:MAX_WORDS * 2]
        searched = lambda w: w not in FILLER and w not in LOOSE
        kept = [w for at, w in enumerate(typed) if searched(w) or (w in TAIL and at and searched(typed[at - 1]))]
        kept = kept or [w for w in typed if w not in FILLER]
        dropped = [w for w in typed if w not in kept]
        kept = list(dict.fromkeys(kept))[:MAX_WORDS]
        rows = dict(self.rows)
        for project_id, title, text, terms in pasted:
            rows[project_id] = {'title': frozenset(words_of(title)), 'details': frozenset(), 'named': title or '',
                                'text': frozenset(words_of(text)) | frozenset(words_of(' ; '.join(terms))),
                                'number': '', 'described': text, 'terms': terms}
        extra = set()
        for project_id, _, _, _ in pasted:
            extra |= rows[project_id]['title'] | rows[project_id]['text']
        out = {'q': q, 'words': [], 'dropped': dropped, 'spelled': [], 'missing': [], 'all': True, 'rows': []}
        if not kept:
            return out

        # A grant number, however it is written: "5U24TR004111-04", "U24 TR004111", "004111".
        whole = re.sub(r'[^a-z0-9]', '', plain(q))
        if len(whole) >= 4 and any(c.isdigit() for c in whole):
            numbered = [project_id for project_id, row in rows.items() if row['number'] and whole in row['number']]
            if numbered:
                out['words'] = [{'typed': q.strip(), 'number': whole}]
                out['rows'] = [{'id': project_id, 'n': 1, 'tn': 0, 'at': 'title', 'num': True} for project_id in numbered]
                return out

        words = []
        for word in kept:
            forms, started = self._forms(word, extra)
            numbered = len(word) >= 3 and any(c.isdigit() for c in word) and any(word in row['number'] for row in rows.values())
            entry = {'typed': word}
            if not forms and not numbered:
                near = self._nearest(word)
                if near:
                    out['spelled'].append({'typed': word, 'used': near})
                    forms, started = self._forms(near, extra)
            if not forms and not numbered:
                out['missing'].append(word)
                continue
            if forms:
                # What the page underlines: whole words, and for a word still being typed, words that start with it.
                entry['forms'] = sorted(w for w in forms if not (started and w.startswith(word)))
                if started:
                    entry['prefix'] = word
                entry['_way'] = pattern(entry['forms'], word if started else None)
                entry['_re'] = re.compile(entry['_way'], re.I)
            if numbered:
                entry['number'] = word
            entry['_set'] = forms
            words.append(entry)
        out['words'] = [{k: v for k, v in entry.items() if not k.startswith('_')} for entry in words]
        if not words:
            return out
        # The typed words side by side, in order ("heart attack"), count for more than the same words apart.
        beside = None
        if len(words) > 1 and all('_way' in entry for entry in words):
            beside = re.compile(r"[^a-z0-9]+".join(entry['_way'] for entry in words), re.I)

        hits, most = [], 0
        used = [0] * len(words)      # how many projects have each word; the fewer, the more the word says
        for project_id, row in rows.items():
            n = tn = outside = 0
            num = False
            has, in_text_only = [], []
            for at, entry in enumerate(words):
                forms = entry['_set']
                in_title = bool(forms) and not row['title'].isdisjoint(forms)
                in_details = bool(forms) and not row['details'].isdisjoint(forms)
                in_number = 'number' in entry and entry['number'] in row['number']
                in_text = bool(forms) and not row['text'].isdisjoint(forms)
                if not (in_title or in_details or in_number or in_text):
                    continue
                n += 1
                tn += in_title
                num = num or in_number
                has.append((at, in_title))
                used[at] += 1
                if not (in_title or in_details or in_number):
                    outside += 1
                    in_text_only.append(at)
            if n:
                most = max(most, n)
                hits.append([n, tn, outside, num, in_text_only, project_id, row, has])
        # Among projects that have the same number of the words, the ones with the rarer words come first, and a
        # word in the title counts half as much again: for "wearable sensors for sleep", the projects with
        # "wearable" before those with only sensors and sleep, and a wearable project titled for sleep first.
        rarity = [math.log(1 + len(rows) / max(1, count)) for count in used]
        for h in hits:
            h.append(round(sum(rarity[at] * (1.5 if in_title else 1) for at, in_title in h[7]), 3))
            # Where the typed words stand together as a phrase: in the description (the place, for the line
            # shown), else in the title or an NIH term. Such a project comes before one with the words apart.
            where = together = None
            if beside and h[0] == len(words):
                row = h[6]
                where = beside.search(row['described'])
                # One term at a time: the last word of one term and the first of the next are not a phrase.
                together = bool(where or beside.search(row['named']) or any(beside.search(str(t)) for t in row['terms']))
            h += [bool(together), where]
        wanted = len(words) + len(out['missing'])
        out['all'] = most == wanted
        best = [h for h in hits if h[0] == most]
        # With three words or more and only a few projects that have them all, those with all but one follow.
        near = [h for h in hits if h[0] == most - 1] if out['all'] and most >= 3 and len(best) < FEW else []
        order = lambda h: (-h[9], -h[8], -h[1], h[2], h[5])
        best.sort(key=order)
        near.sort(key=order)
        if not out['all']:
            best = best[:MAX_CLOSEST]
        for n, tn, outside, num, in_text_only, project_id, row, has, weight, together, where in best + near[:MAX_CLOSEST]:
            # The line shown from the description is the one with the rarest of the words found there.
            first_text = words[max(in_text_only, key=lambda at: rarity[at])] if in_text_only else None
            found = {'id': project_id, 'n': n, 'tn': tn, 'wt': weight, 'at': 'text' if outside else 'title'}
            if n < most:
                found['near'] = True
            if num:
                found['num'] = True
            if together:
                found['beside'] = True
            if outside and together and not where and any(beside.search(str(t)) for t in row['terms']):
                found.update(self._excerpt(row, None, beside))       # the NIH term that is the phrase
            elif outside:
                found.update(self._excerpt(row, where or first_text['_re'].search(row['described']), first_text['_re']))
            out['rows'].append(found)
        return out

    @staticmethod
    def _excerpt(row, at, word):
        """A line of the description around the place found, or the NIH term that holds the word."""
        described = row['described']
        if not at:
            term = next((str(t).strip() for t in row['terms'] if word.search(plain(str(t)))), '')
            return {'in': 'terms', 'snippet': term}
        start, end = max(0, at.start() - 48), min(len(described), at.end() + 120)
        while start > 0 and described[start - 1].isalnum():
            start -= 1
        while end < len(described) and described[end].isalnum():
            end += 1
        return {'in': 'description', 'snippet': ('… ' if start else '') + ' '.join(described[start:end].split()) + (' …' if end < len(described) else '')}
