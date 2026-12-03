import numpy as np

import Classes.Document as Document
from Search.EmbeddingStore import embedding_paths, load_vectors
import store


class EmbeddingRetrievalModel:
    def __init__(self, index_reader, resumes_path, projects_path):
        self.index_reader = index_reader
        try:
            self.resume_vectors = load_vectors(resumes_path)
            self.project_vectors = load_vectors(projects_path)
        except FileNotFoundError as exc:
            raise FileNotFoundError('Missing current embeddings. Run python -B -m scripts.data.build_embeddings first.') from exc

    @classmethod
    def from_precomputed(cls):
        return cls(store.get_index(), *embedding_paths())

    def retrieveQuery(self, query, topN, eligible_ids):
        """Rank a stored project by the Query's topic ID, not its text."""
        if query is None:
            return []
        return self.rank_project(query.getTopicId(), topN, eligible_ids)

    def rank_project(self, project_num, topN, eligible_ids):
        """Return the best eligible resumes for a stored NIH project number."""
        if topN is not None and topN < 0:
            raise ValueError('topN must be nonnegative or None')
        project_vector = self.project_vectors.get(project_num)
        if project_vector is None or not eligible_ids or topN == 0:
            return []

        candidates = []
        for doc_id in sorted(eligible_ids):
            if doc_id < 0:  # -1 is the index's missing-ID sentinel, not a candidate.
                continue
            resume_id = self.index_reader.getDocNo(doc_id)
            if resume_id in self.resume_vectors:
                candidates.append((doc_id, resume_id))
        if not candidates:
            return []

        # Vectors already have unit length, so dot product is cosine similarity.
        matrix = np.stack([self.resume_vectors[resume_id] for _, resume_id in candidates])
        scores = np.clip(matrix @ project_vector, -1.0, 1.0)
        results = []
        for (doc_id, resume_id), score in zip(candidates, scores):
            document = Document.Document()
            document.setDocId(doc_id)
            document.setDocNo(resume_id)
            document.setScore(float(score))
            results.append(document)
        results.sort(key=lambda document: (-document.getScore(), document.getDocNo()))
        return results[:topN]
