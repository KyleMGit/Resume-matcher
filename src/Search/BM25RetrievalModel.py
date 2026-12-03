import math

import Classes.Document as Document


class BM25RetrievalModel:
    def __init__(self, indexReader, k1=1.2, k3=1.2, b=0.75):
        self.indexReader = indexReader
        self.k1 = k1
        self.k3 = k3
        self.b = b

    def retrieveQuery(self, query, topN, eligible_ids=None):
        """Return ranked Documents; topN=None returns every positive match.

        As in HW3/HW4, query is a course Query whose terms are already processed.
        Pass the hard layer's integer doc IDs to restrict which resumes can rank.
        """
        if topN is not None and topN < 0:
            raise ValueError('topN must be nonnegative or None')
        if query is None or topN == 0 or (eligible_ids is not None and not eligible_ids):
            return []

        query_term_counts = {}
        for term in query.getQueryContent().splitlines():
            query_term_counts[term] = query_term_counts.get(term, 0) + 1

        # The hard layer filters candidates, not collection statistics.
        num_docs = self.indexReader.numDocs()
        average_length = self.indexReader.avgDocLength()
        if average_length == 0:
            return []

        # Unit 4, slide 32: IDF × document term weight × query term weight.
        scores = {}
        for term, query_frequency in query_term_counts.items():
            document_frequency = self.indexReader.docFreq(term)
            # A missing term has no postings. A term in every resume has IDF zero.
            if document_frequency == 0 or document_frequency == num_docs:
                continue
            idf = math.log(num_docs / document_frequency)
            query_weight = (self.k3 + 1) * query_frequency / (self.k3 + query_frequency)

            for doc_id, term_frequency in self.indexReader.getPostingList(term):
                if eligible_ids is not None and doc_id not in eligible_ids:
                    continue
                document_length = self.indexReader.docLength(doc_id)
                length_weight = (1 - self.b) + self.b * document_length / average_length
                document_weight = ((self.k1 + 1) * term_frequency
                                   / (self.k1 * length_weight + term_frequency))
                scores[doc_id] = scores.get(doc_id, 0.0) + idf * document_weight * query_weight

        results = []
        for doc_id, score in scores.items():
            document = Document.Document()
            document.setDocId(doc_id)
            document.setDocNo(self.indexReader.getDocNo(doc_id))
            document.setScore(score)
            results.append(document)

        results.sort(key=lambda document: (-document.getScore(), document.getDocNo()))
        return results[:topN]
