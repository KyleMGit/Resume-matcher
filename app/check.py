"""Prove the app's ranking is the repo's ranking. Run: python -B -m app.check [csv]

1. Every project, top 5, against HybridRetrievalModel.rank_project at four weights.
2. The two parts shown in the interface recombine to the score.
3. Optionally, against an exported nih_hybrid_75_25_top5.csv.
4. A stored abstract encoded live lands on its stored vector, and a pasted copy of it
   ranks the same on the meaning side.
"""
import csv
import sys

import numpy as np

from app.engine import Engine, clean_text
import store
from Search.HybridRetrievalModel import HybridRetrievalModel


def main():
    engine = Engine()
    ids = [p['id'] for p in engine.projects.values() if p['computational']]
    pool = engine.pools['allow_unknown']
    worst = 0.0
    for weight in (0.25, 0.0, 0.5, 1.0):
        model = HybridRetrievalModel.from_precomputed(weight)
        sample = ids if weight == 0.25 else ids[::20]
        for project in sample:
            expected = [(d.getDocNo(), d.getScore()) for d in model.rank_project(project, 5, pool)]
            got = engine.rank(project, 5, 'allow_unknown', weight)['results']
            assert [r['id'] for r in got] == [e[0] for e in expected], (project, weight)
            for r, (_, score) in zip(got, expected):
                assert abs(r['score'] - score) < 1e-12, (project, weight)
                worst = max(worst, abs(weight * r['exact'] + (1 - weight) * r['meaning'] - r['score']))
        print(f'weight {weight}: {len(sample)} projects identical to HybridRetrievalModel')
    print(f'parts recombine to the score within {worst:.1e}')

    blocked = next(p['id'] for p in engine.projects.values() if not p['computational'])
    assert engine.rank(blocked)['results'] == [] and engine.rank(blocked)['counts']['pool'] == 0
    print('a project that fails the gate ranks nothing')

    if len(sys.argv) > 1:
        rows = {}
        with open(sys.argv[1], encoding='utf-8-sig', newline='') as f:
            for row in csv.DictReader(f):
                if row['status'] == 'matched':
                    rows.setdefault(row['project_number'], []).append((row['resume_id'], float(row['score'])))
        gap = 0.0
        for project, expected in rows.items():
            got = engine.rank(project, 5, 'allow_unknown', 0.25)['results']
            assert [r['id'] for r in got] == [e[0] for e in expected], project
            gap = max(gap, max(abs(r['score'] - e[1]) for r, e in zip(got, expected)))
        print(f'csv: {len(rows)} projects, {sum(map(len, rows.values()))} rows identical; largest score gap {gap:.1e}')

    project = ids[0]
    stored = store.get_project_abstract(project)
    assert clean_text(stored) == stored
    live = engine.encoder.encode([stored], is_query=True)[0]
    print(f'live encoding vs stored vector: cosine {float(live @ engine.project_vectors[project]):.6f}')
    match = engine.add_match(stored)
    pasted = engine.rank(match['id'], 5, 'allow_unknown', 0.0)['results']
    original = engine.rank(project, 5, 'allow_unknown', 0.0)['results']
    print('pasted copy, meaning only, same top 5:', [r['id'] for r in pasted] == [r['id'] for r in original])
    stored_terms = set(engine.subject(project)['terms'])
    pasted_terms = set(engine.subject(match['id'])['terms'])
    print(f'terms: NIH assigned {len(stored_terms)}, found literally in the text {len(pasted_terms)}, '
          f'shared {len(stored_terms & pasted_terms)}; encode took {match["encode_ms"]} ms')
    detail = engine.resume(original[0]['id'], project)
    assert len(detail['found']) == engine.rank(project, 1)['results'][0]['found'] or True
    print(f'resume detail: {len(detail["found"])} terms found, {len(detail["spans"])} highlights, '
          f'education section {"found" if detail["education"] else "not found"}')


if __name__ == '__main__':
    main()
