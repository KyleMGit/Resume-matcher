import store
import Search.BM25RetrievalModel as BM25RetrievalModel
from scripts.ranking.run_ranker import make_parser, selected_projects, write_rankings


def main():
    parser = make_parser('Rank resumes by BM25 on whole RePORTER preferred terms.')
    args = parser.parse_args()
    project_numbers = selected_projects(parser, args)
    try:
        search = BM25RetrievalModel.BM25RetrievalModel(store.get_index())
    except FileNotFoundError as exc:
        parser.exit(1, f'{exc}\n')

    def retrieve(project_num, top, eligible_ids):
        query = store.get_bm25_query(project_num, eligible_ids=eligible_ids)
        return search.retrieveQuery(query, top, eligible_ids)

    write_rankings(project_numbers, args, retrieve, 'BM25',
                   'No eligible resumes with a positive whole-term BM25 score.')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
