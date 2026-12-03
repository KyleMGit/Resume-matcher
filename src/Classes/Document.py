# Ranked document interface from Assignments 3 and 4.
class Document:
    def __init__(self):
        self.docid = ''
        self.docno = ''
        self.score = 0.0

    def getDocId(self):
        return self.docid

    def getDocNo(self):
        return self.docno

    def getScore(self):
        return self.score

    def setDocId(self, docid):
        self.docid = docid

    def setDocNo(self, no):
        self.docno = no

    def setScore(self, score):
        self.score = score
