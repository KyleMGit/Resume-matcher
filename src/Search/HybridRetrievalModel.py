"""Fuse whole-term BM25 and embedding cosine scores per project."""
from Classes.Document import Document
from Search.BM25RetrievalModel import BM25RetrievalModel
import store

DEFAULT_BM25_WEIGHT = 0.5


def normalize(scores, include_zero=False):
    """Scale observed scores to [0, 1]; a constant arm adds no signal."""
    if not scores:
        return {}
    low = 0.0 if include_zero else min(scores.values())
    width = max(scores.values()) - low
    if width == 0:
        return {}
    return {doc_id: (score - low) / width for doc_id, score in scores.items()}


class HybridRetrievalModel:
    def __init__(self, bm25, embedding, bm25_weight=DEFAULT_BM25_WEIGHT):
        if not 0 <= bm25_weight <= 1:
            raise ValueError('BM25 weight must be between 0 and 1, inclusive.')
        self.bm25 = bm25
        self.embedding = embedding
        self.bm25_weight = bm25_weight

    @classmethod
    def from_precomputed(cls, bm25_weight=DEFAULT_BM25_WEIGHT):
        bm25 = embedding = None
        if bm25_weight > 0:
            bm25 = BM25RetrievalModel(store.get_index())
        if bm25_weight < 1:
            from Search.EmbeddingRetrievalModel import EmbeddingRetrievalModel
            embedding = EmbeddingRetrievalModel.from_precomputed()
        return cls(bm25, embedding, bm25_weight)

    def rank_project(self, project_num, topN, eligible_ids):
        """Score the whole eligible pool, blend, then cut to topN."""
        if topN is not None and topN < 0:
            raise ValueError('topN must be nonnegative or None')
        if not eligible_ids or topN == 0:
            return []

        lexical, semantic = [], []
        if self.bm25_weight > 0:
            query = store.get_bm25_query(project_num, eligible_ids=eligible_ids)
            if query is not None:
                lexical = self.bm25.retrieveQuery(query, None, eligible_ids)
        if self.bm25_weight < 1:
            semantic = self.embedding.rank_project(project_num, None, eligible_ids)

        bm25_scores = {doc.getDocId(): doc.getScore() for doc in lexical}
        cosine_scores = {doc.getDocId(): doc.getScore() for doc in semantic}
        lexical_norm = normalize(bm25_scores, include_zero=len(bm25_scores) < len(eligible_ids))
        cosine_norm = normalize(cosine_scores)

        # A resume with no usable score from either enabled arm isn't a result.
        candidates = {doc.getDocId(): doc.getDocNo() for doc in lexical + semantic}
        results = []
        for doc_id, resume_id in candidates.items():
            score = (self.bm25_weight * lexical_norm.get(doc_id, 0.0)
                     + (1 - self.bm25_weight) * cosine_norm.get(doc_id, 0.0))
            doc = Document()
            doc.setDocId(doc_id)
            doc.setDocNo(resume_id)
            doc.setScore(score)
            results.append(doc)
        results.sort(key=lambda doc: (-doc.getScore(), doc.getDocNo()))
        return results[:topN]
