"""Pool the three top-30 runs and score fully judged projects with pooled nDCG@5."""
import argparse
import csv
import hashlib
import json
import math
from pathlib import Path
import random

METHODS = {'BM25': 'bm25_top30.run', 'EMBEDDING': 'embedding_top30.run', 'HYBRID': 'hybrid_top30.run'}
SEED = 2140


def parse_run(lines, method, ranked_rows=None):
    run = {}
    for line in lines:
        project, q0, resume, rank, score, tag = line.split()
        group = run.setdefault(project, [])
        if (q0 != 'Q0' or tag != method or int(rank) != len(group) + 1
                or int(rank) > 30 or resume in group or not math.isfinite(float(score))):
            raise ValueError(f'Invalid {method} row: {line!r}')
        group.append(resume)
        if ranked_rows is not None:
            ranked_rows.append((project, method, resume, rank, score))
    return run


def blind_pool(runs):
    pairs = sorted({(p, r) for run in runs.values() for p, resumes in run.items() for r in resumes})
    random.Random(SEED).shuffle(pairs)
    key = {f'pair-{i:06d}': pair for i, pair in enumerate(pairs, 1)}
    blind = [{'pair_id': pair_id, 'project_id': pair[0]} for pair_id, pair in key.items()]
    return key, blind


def evaluate(runs, labels, projects):
    if any(type(grade) is not int or grade not in {0, 1, 3} for grade in labels.values()):
        raise ValueError('Judgment grades must be 0, 1, or 3.')
    totals = dict.fromkeys(runs, 0.0)
    per_project = {}
    zero_ideal = 0
    discounts = [math.log2(rank + 1) for rank in range(1, 6)]

    def dcg(grades):
        return sum(grade / discount for grade, discount in zip(grades, discounts))

    for project in projects:
        pool = {r for run in runs.values() for r in run.get(project, [])}
        missing = [r for r in pool if (project, r) not in labels]
        if missing:
            raise ValueError(f'{project}: {len(missing)} missing judgments in the pooled top 30.')
        ideal = dcg(sorted((labels[project, r] for r in pool), reverse=True))
        if not ideal:
            zero_ideal += 1
        row = {}
        for method, run in runs.items():
            score = dcg(labels[project, r] for r in run.get(project, [])[:5]) / ideal if ideal else None
            row[method] = score
            if score is not None:
                totals[method] += score
        per_project[project] = row
    count = len(per_project) - zero_ideal
    return {'cutoff': 5, 'gain': 'linear 3/1/0', 'ideal': 'shared judged top-30 pool',
            'zero_ideal_projects': zero_ideal, 'projects_in_mean': count,
            'mean_ndcg_at_5': {m: total / count if count else None for m, total in totals.items()},
            'per_project': per_project}


def load_judgments(path, key):
    labels = {}
    for line in path.read_text(encoding='utf-8').splitlines():
        row = json.loads(line)
        pair_id = row['pair_id']
        if pair_id not in key or key[pair_id] in labels:
            raise ValueError(f'Unexpected or duplicate pair ID: {pair_id}')
        if not isinstance(row['conclusion'], str) or not row['conclusion'].strip():
            raise ValueError(f'Missing conclusion for {pair_id}')
        labels[key[pair_id]] = row['grade']
    return labels


def build(directory):
    import store

    ranked_rows = []
    runs, hashes = {}, {}
    for method, filename in METHODS.items():
        data = (directory / filename).read_bytes()
        hashes[method] = hashlib.sha256(data).hexdigest()
        runs[method] = parse_run(data.decode('ascii').splitlines(), method, ranked_rows)
    eligible = {p: {store.get_index().getDocNo(d) for d in pool if d >= 0}
                for p, pool in store.iter_project_pools(store.get_project_ids()) if pool}
    for method, run in runs.items():
        if any(p not in eligible or not set(resumes) <= eligible[p] for p, resumes in run.items()):
            raise ValueError(f'{method} contains ineligible projects or candidates.')
        if method != 'BM25' and (set(run) != set(eligible) or any(len(r) != 30 for r in run.values())):
            raise ValueError(f'{method} is incomplete for the current snapshot.')
    key, blind = blind_pool(runs)
    with (directory / 'ranked_top30.tsv').open('w', encoding='utf-8', newline='') as file:
        writer = csv.writer(file, delimiter='\t')
        writer.writerow(('project_id', 'method', 'resume_id', 'rank', 'score'))
        writer.writerows(ranked_rows)
    with (directory / 'blind_pool.jsonl').open('w', encoding='utf-8') as file:
        for row in blind:
            file.write(json.dumps(row) + '\n')
    (directory / 'private_pair_key.json').write_text(json.dumps(key), encoding='utf-8')
    manifest = {'seed': SEED, 'projects_considered': len(store.get_project_ids()),
                'eligible_projects': list(eligible), 'pair_count': len(key), 'ranking_sha256': hashes,
                'rows': {method: sum(map(len, run.values())) for method, run in runs.items()}}
    (directory / 'manifest.json').write_text(json.dumps(manifest, indent=2), encoding='utf-8')
    # Reopen the public output and verify exact pair coverage without unblinding it.
    with (directory / 'blind_pool.jsonl').open(encoding='utf-8') as file:
        recovered = [json.loads(line) for line in file]
    if recovered != blind or any(set(row) != {'pair_id', 'project_id'} for row in recovered):
        raise ValueError('Blinded output did not round-trip.')
    print(f"{len(eligible)} eligible projects, {len(ranked_rows)} ranked rows, {len(key)} unique blinded pairs.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('action', choices=('build', 'score'))
    parser.add_argument('--directory', type=Path, default=Path('_scratch/relevance_eval'))
    parser.add_argument('--judgments', type=Path, help='JSONL with pair_id, grade, conclusion per row')
    args = parser.parse_args()
    folder = args.directory
    try:
        if args.action == 'build':
            build(folder)
            return
        if args.judgments is None:
            parser.error('score requires --judgments')
        manifest = json.loads((folder / 'manifest.json').read_text(encoding='utf-8'))
        runs = {}
        for method, filename in METHODS.items():
            data = (folder / filename).read_bytes()
            if hashlib.sha256(data).hexdigest() != manifest['ranking_sha256'][method]:
                raise ValueError(f'{method} rankings differ from the judged snapshot.')
            runs[method] = parse_run(data.decode('ascii').splitlines(), method)
        key, _ = blind_pool(runs)
        stats = evaluate(runs, load_judgments(args.judgments, key), manifest['eligible_projects'])
        stats['judgment_source'] = args.judgments.name
        out = folder / 'ndcg_at_5.json'
        with out.open('x', encoding='utf-8') as file:
            json.dump(stats, file, indent=2)
        print(json.dumps(stats['mean_ndcg_at_5'], indent=2))
    except (OSError, ValueError, KeyError) as exc:
        parser.exit(1, f'Evaluation error: {exc}\n')


if __name__ == '__main__':
    main()
