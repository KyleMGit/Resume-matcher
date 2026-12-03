import Classes.Path as Path
from nltk.stem import PorterStemmer

# Efficiency and memory cost should be paid with extra attention.
# Essential private methods or variables can be added.

# Please add comments along with your code.
class WordNormalizer:

    def __init__(self):
        self.stemmer = PorterStemmer()  # Initialize the PorterStemmer instance for stemming words
        self.cache = {}     # Maps word - stem
                            # Each distinct word is stemmed once

    def lowercase(self, word):
        # Transform the word uppercase characters into lowercase.
        return word.lower()

    def stem(self, word):
        # Return the stemmed word with PorterStemmer imported previously.
        result = self.cache.get(word)
        if result is None:
            result = self.stemmer.stem(word)
            self.cache[word] = result
        return result