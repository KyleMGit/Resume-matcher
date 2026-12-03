"""Precompute resume and project embeddings with the installed local model."""
import argparse

import config
from PreProcessData.ResumeCollection import PLACEHOLDER
from Search.EmbeddingStore import embedding_path, load_vectors, save_vectors, snapshot_key
from Search.ResumeEncoder import ResumeEncoder
import store


def build_vectors(rows, path, encoder, *, is_query, scratch, legacy=None):
    texts = {}
    for record_id, text in rows:
        if not is_query:
            text = PLACEHOLDER.sub(' ', text)
        if text.strip():
            texts[record_id] = text if is_query else text.strip()

    checkpoint = scratch / f'{path.stem}.partial.npz'
    vectors = {}
    if path.is_file():
        vectors = load_vectors(path)
        if vectors.keys() == texts.keys():
            print(f'{path.name}: {len(vectors)} vectors already built.', flush=True)
            return
    elif checkpoint.is_file():
        vectors = load_vectors(checkpoint)
    elif legacy is not None and legacy.is_file():
        vectors = load_vectors(legacy, id_key='resume_ids')

    vectors = {key: vector for key, vector in vectors.items() if key in texts}
    missing = [key for key in texts if key not in vectors]
    for start in range(0, len(missing), 64):
        ids = missing[start:start + 64]
        batch = encoder.encode([texts[key] for key in ids], is_query=is_query)
        vectors.update(zip(ids, batch))
        save_vectors(checkpoint, vectors)
        print(f'{path.name}: {len(vectors)}/{len(texts)}', flush=True)

    save_vectors(path, vectors)
    checkpoint.unlink(missing_ok=True)
    print(f'Saved {len(vectors)} vectors to {path}', flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--only', choices=('projects', 'resumes'), help='Build just one of the two stores.')
    args = parser.parse_args()
    try:
        encoder = ResumeEncoder(config.MODELS)
        if args.only != 'resumes':
            projects = ((number, record['abstract']) for number, record in store.iter_projects())
            build_vectors(projects, embedding_path('projects'), encoder, is_query=True, scratch=config.SCRATCH)
        if args.only != 'projects':
            legacy = config.SCRATCH / f'{snapshot_key(config.RESUMES_JSONL)}.npz'
            build_vectors(store.iter_resumes(), embedding_path('resumes'), encoder, is_query=False,
                          scratch=config.SCRATCH, legacy=legacy)
    except (ImportError, OSError, ValueError) as exc:
        parser.exit(1, f'Embedding build failed: {exc}\n')


if __name__ == '__main__':
    main()
