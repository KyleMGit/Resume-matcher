import PreProcessData.DomainTermNormalizer as DomainTermNormalizer
import PreProcessData.StopWordRemover as StopWordRemover
import PreProcessData.WordNormalizer as WordNormalizer
import PreProcessData.WordTokenizer as WordTokenizer

# Turns a piece of text into its list of index terms.
#
# This is the inner loop of HW1Main.py from Assignment 1, moved into one class so
# that documents and queries are guaranteed to go through the same steps:
#
#     tokenize  ->  lowercase  ->  drop stopwords  ->  stem
#
# Unit 2, slide 54: query preprocessing performs the exact same steps as document
# preprocessing, so that the query representation is comparable to the document
# representation. If resumes were stemmed with one stemmer and project terms with
# another, or one side kept stopwords and the other did not, the two vocabularies
# would not line up and matching would silently degrade. Using one TermPipeline
# object for both sides makes that mistake impossible.
#
# The three classes it calls (WordTokenizer, WordNormalizer, StopWordRemover) are the
# Assignment 1 classes, unchanged. Two steps are added around them, both because of
# what this particular collection contains:
#
#   1. Before tokenizing, DomainTermNormalizer rewrites tool names such as "c++" and
#      ".net" into single tokens, because the tokenizer and the stopword list would
#      otherwise erase them. See that class for the measurements.
#
#   2. Tokens made only of digits are not indexed. Unit 2 slide 31: "generally, don't
#      index as text". In resumes they are almost all years (2014, 2013, 2012 are the
#      three most common), and in abstracts they are aim numbers. They were 4.0% of the
#      vocabulary and 5.8% of the postings and described no skill. Tokens that mix
#      letters and digits (python3, b2b, 3d, sql2008) are kept.


class TermPipeline:

    def __init__(self):
        # One stopword set and one stemmer (with its word -> stem cache) are built
        # once and shared by every document and every query.
        self.domainTerms = DomainTermNormalizer.DomainTermNormalizer()
        self.stopwordRemover = StopWordRemover.StopWordRemover()
        self.normalizer = WordNormalizer.WordNormalizer()
        # Counters, so the index build can report what preprocessing removed.
        self.tokensSeen = 0         # tokens before anything is removed
        self.numbersDropped = 0     # digit-only tokens not indexed
        self.stopwordsDropped = 0   # stopwords not indexed
        self.tokensKept = 0         # tokens that became index terms

    def process(self, content):
        # Return the index terms of the input text, in order, repeats included.
        # Repeats matter: the number of times a term occurs is its term frequency.
        terms = []
        tokenizer = WordTokenizer.WordTokenizer(self.domainTerms.rewrite(content))
        while True:
            word = tokenizer.nextWord()
            if word == None:
                break
            self.tokensSeen += 1
            if word.isdigit():
                self.numbersDropped += 1
                continue
            word = self.normalizer.lowercase(word)
            if self.stopwordRemover.isStopword(word) == False:
                terms.append(self.normalizer.stem(word))
            else:
                self.stopwordsDropped += 1
        self.tokensKept += len(terms)
        return terms
