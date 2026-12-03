"""Whole RePORTER terms for the lexical index; no stemming or stopword removal."""
import re

from PreProcessData.DomainTermNormalizer import DomainTermNormalizer
from PreProcessData.ResumeCollection import PLACEHOLDER

WORD = re.compile(r'[^\W_]+')
BOUNDARY = re.compile(r'[\r\n.,;:!?|()\[\]{}–—]+')


def normalize_terms(terms, normalizer=None):
    """Clean a list of preferred terms without splitting one term into query keys."""
    if normalizer is None:
        normalizer = DomainTermNormalizer()
    cleaned = {}
    for term in terms:
        key = ' '.join(WORD.findall(normalizer.rewrite(term).casefold()))
        if key:
            cleaned[key] = None
    return list(cleaned)


class ProjectTermMatcher:
    def __init__(self, terms, normalizer):
        self.normalizer = normalizer
        self.terms = set(terms)
        sizes = {}
        for term in self.terms:
            words = term.split()
            sizes.setdefault(words[0], set()).add(len(words))
        self.sizes = {word: sorted(lengths) for word, lengths in sizes.items()}

    def scan(self, text):
        """Return matched keys (including repeats) and the full normalized word count."""
        text = self.normalizer.rewrite(PLACEHOLDER.sub(' | ', text)).casefold()
        matched = []
        length = 0
        for segment in BOUNDARY.split(text):
            words = WORD.findall(segment)
            length += len(words)
            for left, word in enumerate(words):
                for size in self.sizes.get(word, ()):
                    right = left + size
                    if right > len(words):
                        break
                    term = ' '.join(words[left:right])
                    if term in self.terms:
                        matched.append(term)
        return matched, length
