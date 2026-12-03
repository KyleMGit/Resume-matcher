import Classes.Path as Path
import re

# Efficiency and memory cost should be paid with extra attention.
# Essential private methods or variables can be added.
# this code is for fall 2026

# Please add comments along with your code.
TOKEN = re.compile(r'[A-Za-z0-9]+')
class WordTokenizer:

    def __init__(self, content):
        # Tokenize the input texts.
        self.tokens = TOKEN.findall(content)
        self.index = 0

    def nextWord(self):
        # Return the next word in the document.
        # Return None, if it is the end of the document.
        if self.index < len(self.tokens):
            word = self.tokens[self.index]
            self.index += 1
            return word
        return None