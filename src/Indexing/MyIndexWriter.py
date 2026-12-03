import json
import os
from collections import Counter

import Classes.Path as Path

# Builds the inverted index of the resume collection (Unit 3).
#
# The index is the four components named on Unit 3 slide 37, kept as four
# separate files so each can be read on its own ("decoupling", slide 36):
#
#   dictionary.txt   the term dictionary. One line per term, in dictionary order:
#                    term, document frequency, collection frequency, and the byte
#                    offset and byte length of that term's posting list.
#   postings.txt     the posting lists. One line per term, in the same order:
#                    docid:tf pairs sorted by docid.
#   docs.txt         the document table. One line per document: docid, the resume
#                    id it stands for, and the document length in index terms.
#   stats.json       collection statistics: number of documents, total number of
#                    index terms, average document length, vocabulary size.
#
# Posting format: document ids WITH term frequencies, and no positions.
# Unit 3 slide 22: the posting format is determined by the query language you
# promise to support. The soft layer ranks with BM25, which needs to know how
# many times a term occurs in a document, so frequencies are required and
# docids alone would not be enough. Nothing in this project asks a proximity
# question of the index, so positions are left out: slide 31 prices them at
# "sometimes larger than the document collection itself".
#
# Construction: one pass, entirely in memory. The block-and-merge construction
# of Unit 3 slides 38-40 exists because a large index does not fit in RAM. This
# collection is about 2,500 documents, so the whole index fits many times over
# and a merge step would add code without adding anything.


class MyIndexWriter:

    def __init__(self, indexDir=None):
        # 1. Remember where the index files go.
        # 2. Make preparation for function indexADocument().
        self.indexDir = indexDir if indexDir else Path.IndexResumeDir
        os.makedirs(self.indexDir, exist_ok=True)
        self.postings = {}          # term -> list of [docid, tf], in docid order
        self.docNos = []            # docid -> docNo (the resume id)
        self.docLengths = []        # docid -> number of index terms in the document
        self.collectionLength = 0   # total number of index terms in the collection

    def indexADocument(self, docNo, terms, *, doc_length=None):
        # Add one document to the index.
        # docNo is the external identifier (the resume id).
        # Whole-term callers supply the full word count, not just the number of hits.
        #
        # Document ids are integers handed out in arrival order: 0, 1, 2, ...
        # Because each new document gets the largest id so far, appending to a
        # term's posting list keeps that list sorted by docid with no sort step.
        docid = len(self.docNos)
        self.docNos.append(docNo)
        length = len(terms) if doc_length is None else doc_length
        self.docLengths.append(length)
        self.collectionLength += length

        # Counter turns the term list into term -> term frequency in this document.
        for term, tf in Counter(terms).items():
            postingList = self.postings.get(term)
            if postingList is None:
                postingList = []
                self.postings[term] = postingList
            postingList.append([docid, tf])
        return docid

    def close(self):
        # Write the four index files. Call once, after the last document.

        # Posting lists first, in dictionary (sorted) order, noting where each one
        # starts and how long it is. Binary mode, so the offsets are true byte
        # positions that the reader can seek to.
        dictionaryLines = []
        offset = 0
        with open(self.indexDir + "postings.txt", "wb") as postingsFile:
            for term in sorted(self.postings):
                postingList = self.postings[term]
                line = " ".join("%d:%d" % (docid, tf) for docid, tf in postingList) + "\n"
                data = line.encode("utf8")
                postingsFile.write(data)

                df = len(postingList)                       # documents containing the term
                cf = sum(tf for _, tf in postingList)       # occurrences in the collection
                dictionaryLines.append("%s\t%d\t%d\t%d\t%d\n" % (term, df, cf, offset, len(data)))
                offset += len(data)

        with open(self.indexDir + "dictionary.txt", "w", encoding="utf8") as dictionaryFile:
            dictionaryFile.writelines(dictionaryLines)

        with open(self.indexDir + "docs.txt", "w", encoding="utf8") as docsFile:
            for docid, docNo in enumerate(self.docNos):
                docsFile.write("%d\t%s\t%d\n" % (docid, docNo, self.docLengths[docid]))

        numDocs = len(self.docNos)
        stats = {
            "numDocs": numDocs,
            "collectionLength": self.collectionLength,
            "avgDocLength": (self.collectionLength / numDocs) if numDocs else 0.0,
            "vocabularySize": len(self.postings),
        }
        with open(self.indexDir + "stats.json", "w", encoding="utf8") as statsFile:
            json.dump(stats, statsFile, indent=2)
        return stats
