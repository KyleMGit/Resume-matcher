"""Shared command-line options and TREC output for the two rankers."""
import argparse
import sys

import store


def make_parser(description):
    parser = argparse.ArgumentParser(description=description)
    parser.add_argument('project_numbers', nargs='*', help='project numbers from the local project store')
    parser.add_argument('--all-projects', '--all', action='store_true',
                        help='consider every project in the local store, subject to the gates')
    parser.add_argument('--top', type=int, default=5, help='maximum results per project (default: 5)')
    parser.add_argument('--mode', choices=('allow_unknown', 'strict', 'lenient'), default='allow_unknown',
                        help='resume gate mode (default: allow_unknown)')
    parser.add_argument('--min-project-signals', type=int, default=1,
                        help='minimum project gate signal groups (default: 1)')
    return parser


def selected_projects(parser, args):
    if args.all_projects and args.project_numbers:
        parser.error('--all-projects cannot be combined with explicit project numbers')
    if not args.all_projects and not args.project_numbers:
        parser.error('provide a project number or use --all-projects')
    if args.top < 1:
        parser.error('--top must be at least 1')
    if args.min_project_signals < 1:
        parser.error('--min-project-signals must be at least 1')

    project_ids = store.get_project_ids()
    if args.all_projects:
        return project_ids
    known_ids = set(project_ids)
    for project_num in args.project_numbers:
        if project_num not in known_ids:
            parser.error(f'unknown project number: {project_num}')
    return args.project_numbers


def write_rankings(project_numbers, args, retrieve, run_tag, no_matches_message):
    ranked = blocked = no_matches = rows = 0
    for project_num, eligible_ids in store.iter_project_pools(project_numbers, args.mode, args.min_project_signals):
        if not eligible_ids:
            blocked += 1
            if not args.all_projects:
                print(f'{project_num}: No eligible resumes under the selected gate.', file=sys.stderr)
            continue
        results = retrieve(project_num, args.top, eligible_ids)
        if not results:
            no_matches += 1
            if not args.all_projects:
                print(f'{project_num}: {no_matches_message}', file=sys.stderr)
            continue
        ranked += 1
        for rank, result in enumerate(results, 1):
            print(f'{project_num} Q0 {result.getDocNo()} {rank} {result.getScore():.12g} {run_tag}')
            rows += 1
    if args.all_projects:
        print(f'{run_tag}: {len(project_numbers)} projects considered; {ranked} ranked; '
              f'{blocked} no eligible resumes; {no_matches} no matches; {rows} rows.', file=sys.stderr)
