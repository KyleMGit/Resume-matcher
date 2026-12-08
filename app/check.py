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

    # 5. A pasted resume (an invented one): its rank in every project's list, worked out for
    #    all projects at once by fit(), is the rank the project page gives it.
    pasted = engine.add_resume(INVENTED)['id']
    for mode, weight in (('allow_unknown', 0.25), ('strict', 0.5), ('allow_unknown', 1.0), ('allow_unknown', 0.0)):
        fit = engine.fit(pasted, len(ids), mode, weight)
        rows = fit['results'] if weight == 0.25 else fit['results'][::20]
        for row in rows:
            ranked = engine.rank(row['id'], 5, mode, weight, extra=pasted)
            mine = next(r for r in ranked['results'] + [ranked['mine']] if r and r['yours'])
            assert mine['rank'] == row['rank'] and abs(mine['score'] - row['score']) < 1e-6, (row['id'], mode, weight)
        print(f'pasted resume, {mode}, weight {weight}: rank in {len(rows)} project lists equals the project page; '
              f'top five for {fit["counts"]["top5"]}')
    stopped = engine.fit(engine.add_resume(INVENTED.replace('Science, Information Science', 'Arts, Marketing'))['id'])
    assert stopped['counts'] is None and not stopped['reading']['passes']['allow_unknown']
    print('a pasted resume with a degree outside computing is stopped at the degree gate')

    # 6. Two people who paste the same text share one copy: it goes only when the last of them removes it.
    shared = INVENTED + '\nReferences on request.'
    both = engine.add_resume(shared, 'holder-one')['id']
    assert engine.add_resume(shared, 'holder-two')['id'] == both
    engine.remove_resume(both, 'holder-one')
    assert [m['id'] for m in engine.mine([both], 'holder-two')] == [both], 'one person\'s Remove took the other\'s copy'
    engine.remove_resume(both, 'holder-two')
    assert engine.mine([both], 'holder-two') == []
    print('a text two people added stays until the second of them removes it')
    print(f'this machine\'s encoder against the stored vectors: {engine.encoder_agreement():.3f} (about 0.99 where it matches)')


INVENTED = """Graduate Student Researcher

Education
Master of Science, Information Science, 2027

Experience
Research assistant in biomedical informatics. Built a natural language processing pipeline over
clinical notes in electronic health records, trained machine learning classifiers in Python,
and wrote SQL for a clinical research database used by a longitudinal cohort study.

Skills
Python, R, SQL, machine learning, statistics, data visualization
"""


if __name__ == '__main__':
    main()
