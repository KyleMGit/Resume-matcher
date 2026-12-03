"""Export the top five 75%-cosine / 25%-BM25 matches for each stored NIH project."""
import argparse
import csv
from pathlib import Path
from tempfile import NamedTemporaryFile

import store
from Search.HybridRetrievalModel import HybridRetrievalModel

BM25_WEIGHT = 0.25
TOP = 5
FIELDS = ('project_number', 'project_title', 'rank', 'resume_id', 'score', 'status')


def write_csv(output, pools, get_title, rank_project):
    writer = csv.writer(output)
    writer.writerow(FIELDS)
    projects = matches = 0
    for project, eligible in pools:
        projects += 1
        title = get_title(project)
        if title.lstrip().startswith(('=', '+', '-', '@')):
            title = "'" + title
        if not eligible:
            writer.writerow((project, title, '', '', '', 'no_eligible_resumes'))
            continue
        results = rank_project(project, TOP, eligible)
        if not results:
            writer.writerow((project, title, '', '', '', 'no_matches'))
            continue
        for rank, doc in enumerate(results, 1):
            writer.writerow((project, title, rank, doc.getDocNo(), f'{doc.getScore():.12g}', 'matched'))
            matches += 1
    return projects, matches


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, default=Path('_scratch/nih_hybrid_75_25_top5.csv'))
    args = parser.parse_args()
    target = args.output
    stage = None
    try:
        model = HybridRetrievalModel.from_precomputed(bm25_weight=BM25_WEIGHT)
        ids = store.get_project_ids()
        target.parent.mkdir(parents=True, exist_ok=True)
        with NamedTemporaryFile(mode='w', encoding='utf-8-sig', newline='', dir=target.parent,
                                prefix=target.stem + '-', suffix='.tmp', delete=False) as output:
            stage = Path(output.name)
            projects, matches = write_csv(output, store.iter_project_pools(ids),
                                          store.get_project_title, model.rank_project)
            if projects != len(ids):
                raise ValueError('Project coverage mismatch; no results published.')
        stage.replace(target)
    except (ImportError, OSError, ValueError) as exc:
        parser.exit(1, f'CSV export failed: {exc}\n')
    finally:
        if stage is not None:
            stage.unlink(missing_ok=True)
    print(f'{target}: {matches:,} matches across {projects:,} projects (including projects without results).')


if __name__ == '__main__':
    main()
