"""Build the resume index using whole preferred terms from all stored projects."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from time import perf_counter

import config
from Indexing.MyIndexWriter import MyIndexWriter
from PreProcessData.DomainTermNormalizer import DomainTermNormalizer
from PreProcessData.ProjectTerms import ProjectTermMatcher, normalize_terms
import store


def build_index(projects, resumes, index_dir):
    normalizer = DomainTermNormalizer()
    vocabulary = set()
    project_count = 0
    for _, project in projects:
        vocabulary.update(normalize_terms(project['terms'], normalizer))
        project_count += 1

    matcher = ProjectTermMatcher(vocabulary, normalizer)
    index_dir = Path(index_dir)
    writer = MyIndexWriter(index_dir.as_posix() + '/')
    occurrences = 0
    resumes_with_matches = 0
    for resume_id, text in resumes:
        terms, length = matcher.scan(text)
        writer.indexADocument(resume_id, terms, doc_length=length)
        occurrences += len(terms)
        resumes_with_matches += bool(terms)
    stats = writer.close()
    (index_dir / 'project_terms.txt').write_text(''.join(term + '\n' for term in sorted(vocabulary)), encoding='utf-8')
    return {
        'indexType': 'whole-project-terms',
        'projects': project_count,
        'documents': stats['numDocs'],
        'projectTerms': len(vocabulary),
        'multiwordProjectTerms': sum(' ' in term for term in vocabulary),
        'indexedTerms': stats['vocabularySize'],
        'indexedMultiwordTerms': sum(' ' in term for term in writer.postings),
        'matchedTermOccurrences': occurrences,
        'resumesWithMatches': resumes_with_matches,
        'avgDocLengthInWords': stats['avgDocLength'],
        'indexBytes': sum(path.stat().st_size for path in index_dir.iterdir()),
    }


def main():
    start = perf_counter()
    config.ensure_dirs()
    config.SCRATCH.mkdir(parents=True, exist_ok=True)
    target = config.INDEX / 'resumes'
    target.mkdir(parents=True, exist_ok=True)
    # Build before replacing any live file. Do not run rankers during publication.
    with TemporaryDirectory(prefix='whole_term_index_', dir=config.SCRATCH) as folder:
        stage = Path(folder)
        report = build_index(store.iter_projects(), store.iter_resumes(), stage)
        for name in ('dictionary.txt', 'postings.txt', 'docs.txt', 'stats.json', 'project_terms.txt'):
            (stage / name).replace(target / name)
    (config.REPORTS / 'index_report.json').write_text(json.dumps(report, indent=2) + '\n', encoding='utf-8')
    print(f"{report['projects']:,} projects; {report['projectTerms']:,} preferred-term keys; "
          f"{report['indexedTerms']:,} keys matched across {report['documents']:,} resumes.")
    print(f'Wrote whole-term index to {target} in {perf_counter() - start:.2f} seconds.')


if __name__ == '__main__':
    main()
