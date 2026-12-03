from scripts.ranking.run_ranker import make_parser, selected_projects, write_rankings


def main():
    parser = make_parser('Rank resumes by embedding cosine similarity.')
    args = parser.parse_args()
    project_numbers = selected_projects(parser, args)

    try:
        from Search.EmbeddingRetrievalModel import EmbeddingRetrievalModel

        search = EmbeddingRetrievalModel.from_precomputed()
        write_rankings(project_numbers, args, search.rank_project, 'EMBEDDING', 'No usable text to rank.')
    except ImportError as exc:
        parser.exit(1, f'Embedding dependency missing: {exc}. Run python -m pip install -r requirements.txt.\n')
    except (OSError, ValueError) as exc:
        parser.exit(1, f'Embedding error: {exc}\n')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
