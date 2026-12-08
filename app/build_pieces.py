"""Encode ahead the passages of every resume a ranked list can show, for "Closest passages".

Encoding one resume's passages costs about 15 processor-seconds, which a small host spends
while every other request waits. This writes app/cache/pieces.npy (one row per passage) and
app/cache/pieces.json ({resume id: [first row, passages, length of the text]}); the engine
reads them where they exist and encodes live where they do not. Not in Git; they travel
with the data bundle and in an image built from this folder.

Run on a machine whose encoder matches the stored vectors (app/HANDOFF.md):
    python -B -m app.build_pieces --part 0/4 --to <folder>     # one of four parts, side by side
    python -B -m app.build_pieces --join <folder>              # then put the parts together
"""
import argparse
import json
from pathlib import Path

import numpy as np

import store
from app.engine import PIECES_INDEX, PIECES_VECTORS, Engine, passage_spans


def part(engine, which, of, folder):
    ids = sorted(engine.index.getDocNo(d) for d in set().union(*engine.pools.values()) if d >= 0)[which::of]
    index, rows = {}, []
    for n, resume_id in enumerate(ids):
        text = store._resume_store().get(resume_id)['text']
        spans = passage_spans(text)
        index[str(resume_id)] = [sum(len(r) for r in rows), len(spans), len(text)]
        rows.append(engine.encode_pieces(text, spans))
        if n % 20 == 0:
            print(f'part {which}: {n} of {len(ids)}', flush=True)
    np.save(folder / f'part{which}.npy', np.concatenate(rows) if rows else np.zeros((0, 768), dtype=np.float32))
    (folder / f'part{which}.json').write_text(json.dumps(index), encoding='utf-8')
    print(f'part {which}: done, {len(ids)} resumes', flush=True)


def join(folder):
    index, rows, first = {}, [], 0
    for path in sorted(folder.glob('part*.json')):
        vectors = np.load(path.with_suffix('.npy'))
        for resume_id, (at, count, length) in json.loads(path.read_text(encoding='utf-8')).items():
            index[resume_id] = [first + at, count, length]
        rows.append(vectors)
        first += len(vectors)
    PIECES_VECTORS.parent.mkdir(exist_ok=True)
    np.save(PIECES_VECTORS, np.concatenate(rows).astype(np.float32))
    PIECES_INDEX.write_text(json.dumps(index), encoding='utf-8')
    print(f'{len(index)} resumes, {first} passages -> {PIECES_VECTORS}')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--part', help='which/of, e.g. 0/4')
    parser.add_argument('--to', type=Path)
    parser.add_argument('--join', type=Path)
    args = parser.parse_args()
    if args.join:
        join(args.join)
    else:
        which, of = (int(x) for x in args.part.split('/'))
        args.to.mkdir(parents=True, exist_ok=True)
        part(Engine(), which, of, args.to)
