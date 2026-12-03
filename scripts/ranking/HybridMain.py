from Search.HybridRetrievalModel import DEFAULT_BM25_WEIGHT, HybridRetrievalModel
from scripts.ranking.run_ranker import make_parser, selected_projects, write_rankings


def main():
    parser = make_parser('Rank resumes by whole-term BM25 and embedding cosine similarity.')
    parser.add_argument('--bm25-weight', type=float, default=DEFAULT_BM25_WEIGHT,
                        help='BM25 weight from 0 to 1 (default: 0.5); cosine gets the rest')
    args = parser.parse_args()
    if not 0 <= args.bm25_weight <= 1:
        parser.error('--bm25-weight must be between 0 and 1, inclusive')
    projects = selected_projects(parser, args)
    try:
        search = HybridRetrievalModel.from_precomputed(args.bm25_weight)
        write_rankings(projects, args, search.rank_project, 'HYBRID', 'No usable BM25 or embedding scores.')
    except ImportError as exc:
        parser.exit(1, f'Hybrid dependency missing: {exc}. Run python -m pip install -r requirements.txt.\n')
    except (OSError, ValueError) as exc:
        parser.exit(1, f'Hybrid error: {exc}\n')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
