import numpy as np

from Search.ModelFiles import MODEL_FILE, MODEL_ID, MODEL_REVISION, require_model_files


class ResumeEncoder:
    """Embed full texts locally, with the model's search query/document prefixes."""

    def __init__(self, model_cache):
        self.model_cache = model_cache
        self.max_tokens = 8192
        self.tokenizer = None
        self.session = None

    def _load(self):
        tokenizer_path, weights_path = require_model_files(self.model_cache)
        import onnxruntime as ort
        from tokenizers import Tokenizer

        tokenizer = Tokenizer.from_file(str(tokenizer_path))
        tokenizer.no_truncation()
        tokenizer.no_padding()
        session_options = ort.SessionOptions()
        session_options.intra_op_num_threads = 4
        self.session = ort.InferenceSession(str(weights_path),
                                            sess_options=session_options,
                                            providers=['CPUExecutionProvider'])
        self.tokenizer = tokenizer
        self.pad_id = tokenizer.token_to_id('[PAD]')

    def encode(self, texts, *, is_query):
        if self.tokenizer is None:
            self._load()
        prefix = 'search_query: ' if is_query else 'search_document: '
        tokens = [entry.ids for entry in self.tokenizer.encode_batch([prefix + text for text in texts])]
        for token_ids in tokens:
            if len(token_ids) > self.max_tokens:
                raise ValueError(f'Input has {len(token_ids)} tokens (limit {self.max_tokens}); refusing to truncate.')

        # Batch similarly sized texts and limit padding. At most 8192 padded tokens
        # per batch; the longest resumes are run individually.
        order = sorted(range(len(tokens)), key=lambda i: len(tokens[i]), reverse=True)
        vectors = np.empty((len(tokens), 768), dtype=np.float32)
        start = 0
        while start < len(order):
            width = len(tokens[order[start]])
            batch_size = min(8, self.max_tokens // width)
            batch = order[start:start + batch_size]
            ids = np.full((len(batch), width), self.pad_id, dtype=np.int64)
            mask = np.zeros_like(ids)
            for row, i in enumerate(batch):
                length = len(tokens[i])
                ids[row, :length] = tokens[i]
                mask[row, :length] = 1
            # The official ONNX export already mean-pools using the attention mask.
            pooled, = self.session.run(['sentence_embedding'], {'input_ids': ids, 'attention_mask': mask})
            norms = np.linalg.norm(pooled, axis=1, keepdims=True)
            if not np.isfinite(norms).all() or (norms == 0).any():
                raise ValueError('The embedding model returned a non-finite or zero vector.')
            vectors[batch] = pooled / norms
            start += len(batch)
        return vectors
