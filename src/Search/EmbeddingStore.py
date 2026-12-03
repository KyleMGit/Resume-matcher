"""Local vector files for the current cleaned data and encoder version."""
import hashlib
from pathlib import Path
import tempfile

import numpy as np

import config
from Search.ModelFiles import MODEL_REVISION


def snapshot_key(source):
    digest = hashlib.sha256(source.read_bytes()).hexdigest()[:16]
    return f'modernbert-int8-v1-{MODEL_REVISION[:12]}-{digest}'


def embedding_path(kind):
    source = {'resumes': config.RESUMES_JSONL, 'projects': config.PROJECTS_JSONL}[kind]
    return config.DATA / 'embeddings' / f'{kind}-{snapshot_key(source)}.npz'


def embedding_paths():
    return embedding_path('resumes'), embedding_path('projects')


def load_vectors(path, *, id_key='ids'):
    with np.load(path, allow_pickle=False) as data:
        ids, vectors = data[id_key], data['vectors']
        if ids.ndim != 1 or ids.dtype.kind != 'U' or len(set(ids)) != len(ids):
            raise ValueError(f'Invalid embedding IDs in {path}')
        if (vectors.shape != (len(ids), 768) or vectors.dtype != np.float32
                or not np.allclose(np.linalg.norm(vectors, axis=1), 1.0)):
            raise ValueError(f'Invalid embedding vectors in {path}')
        return dict(zip(ids, vectors))


def save_vectors(path, vectors, *, id_key='ids'):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=path.parent, suffix='.npz', delete=False) as file:
        temporary = Path(file.name)
    try:
        matrix = np.stack(list(vectors.values())) if vectors else np.empty((0, 768), dtype=np.float32)
        np.savez(temporary, **{id_key: np.asarray(list(vectors), dtype=str), 'vectors': matrix})
        temporary.replace(path)
    finally:
        temporary.unlink(missing_ok=True)
