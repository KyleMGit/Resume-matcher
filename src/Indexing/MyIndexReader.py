import json

import Classes.Path as Path

# Reads the inverted index written by MyIndexWriter (Unit 3).
#
# Everything a best-match retrieval model needs is one call away:
#
#   BM25 (Unit 4 slide 32)      needs  N              numDocs()
#                                      df_t           docFreq(term)
#                                      tf_td          getPostingList(term)
#                                      L_d            docLength(docid)
#                                      L_ave          avgDocLength()
#   Language model (Unit 5)     needs  tf_td, L_d as above, plus
#                                      cf_t           collectionFreq(term)
#                                      |C|            collectionLength()
#
# Access method (Unit 3 slides 42-43). The term dictionary and the document
# table are small, so they are loaded into memory once: the dictionary as a
# hash table (a Python dict), which gives O(1) lookup of a term. The posting
# lists stay on disk. The dictionary holds each list's byte offset and length,
# so fetching one list is a single seek and a single read, and a query touches
# only the lists of its own terms. That is the dictionary-in-RAM,
# postings-on-disk split of Unit 3 slide 35.
#
# IMPORTANT: every term passed in must already be an index term, that is, it
# must have gone through TermPipeline.process (lowercased, stemmed). Looking up
# "engineering" finds nothing; the index term is "engin".


class MyIndexReader:

    def __init__(self, indexDir=None):
        self.indexDir = indexDir if indexDir else Path.IndexResumeDir

        # term -> [df, cf, offset, length]
        self.dictionary = {}
        with open(self.indexDir + "dictionary.txt", "r", encoding="utf8") as f:
            for line in f:
                term, df, cf, offset, length = line.rstrip("\n").split("\t")
                self.dictionary[term] = [int(df), int(cf), int(offset), int(length)]

        # docid -> docNo, docid -> length, and the reverse map docNo -> docid
        self.docNos = []
        self.docLengths = []
        self.docIds = {}
        with open(self.indexDir + "docs.txt", "r", encoding="utf8") as f:
            for line in f:
                docid, docNo, length = line.rstrip("\n").split("\t")
                self.docIds[docNo] = int(docid)
                self.docNos.append(docNo)
                self.docLengths.append(int(length))

        with open(self.indexDir + "stats.json", "r", encoding="utf8") as f:
            self.stats = json.load(f)

        # Kept open for the life of the reader; binary, because offsets are bytes.
        self.postingsFile = open(self.indexDir + "postings.txt", "rb")

    # ---- documents -------------------------------------------------------

    def getDocId(self, docNo):
        # Return the integer docid of a resume id, or -1 if it is not in the index.
        return self.docIds.get(docNo, -1)

    def getDocNo(self, docId):
        # Return the resume id that an integer docid stands for.
        return self.docNos[docId]

    def docLength(self, docId):
        # Return the length of a document, counted in index terms
        # (after stopword removal), which is the L_d that BM25 uses.
        return self.docLengths[docId]

    # ---- terms -----------------------------------------------------------

    def docFreq(self, term):
        # Return the number of documents that contain the term. 0 if none do.
        entry = self.dictionary.get(term)
        return entry[0] if entry else 0

    def collectionFreq(self, term):
        # Return the number of times the term occurs in the whole collection.
        entry = self.dictionary.get(term)
        return entry[1] if entry else 0

    def getPostingList(self, term):
        # Return the posting list of the term as a list of [docid, tf] pairs,
        # sorted by docid. Return an empty list if the term is not in the index.
        entry = self.dictionary.get(term)
        if entry is None:
            return []
        self.postingsFile.seek(entry[2])
        line = self.postingsFile.read(entry[3]).decode("utf8")
        postingList = []
        for pair in line.split():
            docid, tf = pair.split(":")
            postingList.append([int(docid), int(tf)])
        return postingList

    # ---- collection statistics ------------------------------------------

    def numDocs(self):
        # Return N, the number of documents in the collection.
        return self.stats["numDocs"]

    def avgDocLength(self):
        # Return the average document length in index terms.
        return self.stats["avgDocLength"]

    def collectionLength(self):
        # Return the total number of index terms in the collection.
        return self.stats["collectionLength"]

    def vocabularySize(self):
        # Return the number of distinct index terms.
        return self.stats["vocabularySize"]

    def close(self):
        self.postingsFile.close()
