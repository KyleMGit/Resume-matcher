import Classes.Path as Path

# Efficiency and memory cost should be paid with extra attention.
# Essential private methods or variables can be added.

# Please add comments along with your code.
class StopWordRemover:

    def __init__(self):
        self.stopwords = set()  # Use a set for O(1) average time complexity for lookups.
        # NT: address of stopword.txt is Path.StopwordDir.
        with open(Path.StopwordDir, 'r', encoding='utf8') as f: #encoding='utf8' matters because open() without encoding uses cp1252.
                for line in f:
                     self.stopwords.add(line.strip().lower())  # Store stopwords in lowercase for case-insensitive comparison.
        return

    def isStopword(self, word):
        # Return true if the input word is a stopword, or false if not.
        return word in self.stopwords
