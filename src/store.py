"""THE CONTRACT. This is the only module the soft layer needs to import.

    import store

    store.get_resume_ids()                    -> list[str]
    store.get_resume_text(resume_id)           -> str        cleaned, PII-stripped, lowercase
    store.get_resume_meta(resume_id)           -> dict

    store.get_project_ids()                    -> list[str]  NIH project numbers
    store.get_project_terms(project_num)       -> list[str]  for the BM25 arm
    store.get_project_abstract(project_num)    -> str        for the embedding arm
    store.get_project_meta(project_num)        -> dict

    store.eligible(project_num, resume_id)     -> (bool, reason_code)

    store.get_index()                          -> MyIndexReader  df, cf, postings, lengths
    store.get_project_query(project_num)       -> Query          whole preferred terms, one per line
    store.get_bm25_query(project_num)          -> Query | None   None if no eligible lexical match
    store.process_text(text)                   -> list[str]      index terms of any text
    store.eligible_doc_ids(project_num)        -> set[int]       hard layer, as docids

Everything is lazy: importing this module touches no files. The first accessor call opens
the store it needs. Reads are a seek() plus one readline(), so nothing is held in memory.

"""
from __future__ import annotations

from typing import Dict, List, Tuple

import config
import HardLayer.EligibilityFilter as EligibilityFilter
from Classes.JsonlStore import JsonlStore

_resumes: JsonlStore | None = None
_projects: JsonlStore | None = None


def _resume_store() -> JsonlStore:
    global _resumes
    if _resumes is None:
        _resumes = JsonlStore(config.RESUMES_JSONL, config.RESUMES_OFFSETS)
    return _resumes


def _project_store() -> JsonlStore:
    global _projects
    if _projects is None:
        _projects = JsonlStore(config.PROJECTS_JSONL, config.PROJECTS_OFFSETS)
    return _projects


# ------------------------------------------------------------------ resumes (documents)
def get_resume_ids() -> List[str]:
    """Every resume id in the collection, eligible or not."""
    return _resume_store().keys()


def get_resume_text(resume_id: str) -> str:
    """Cleaned, PII-stripped, lowercased resume text."""
    return _resume_store().get(resume_id)["text"]


def get_resume_meta(resume_id: str) -> Dict:
    """Category, length, what PII was removed, and the hard layer verdict."""
    rec = _resume_store().get(resume_id)
    return {**rec.get("meta", {}), "hard_layer": rec.get("hard_layer", {})}


def iter_resumes():
    """Sequential scan for bulk work, e.g. building the BM25 index or embedding."""
    for rec in _resume_store().iter_records():
        yield rec["id"], rec["text"]


# ------------------------------------------------------------------ projects (queries)
def get_project_ids() -> List[str]:
    return _project_store().keys()


def get_project_terms(project_num: str) -> List[str]:
    """RePORTER pref_terms, split and deduplicated. The BM25 query source."""
    return _project_store().get(project_num)["terms"]


def get_project_abstract(project_num: str) -> str:
    """Normalised abstract text. The embedding query source."""
    return _project_store().get(project_num)["abstract"]


def get_project_title(project_num: str) -> str:
    return _project_store().get(project_num)["title"]


def get_project_meta(project_num: str) -> Dict:
    rec = _project_store().get(project_num)
    return {**rec.get("meta", {}), "hard_layer": rec.get("hard_layer", {})}


def iter_projects():
    for rec in _project_store().iter_records():
        yield rec["id"], rec


# ------------------------------------------------------------------------- hard layer
def eligible(project_num: str, resume_id: str, mode: str = EligibilityFilter.DEFAULT_MODE,
             min_project_signals: int = 1) -> Tuple[bool, str]:
    """The hard layer for one pair. Returns (eligible, reason_code).

    Reason codes: PASS, PASS_DEGREE_UNKNOWN, PASS_SKILL_EVIDENCE, PROJECT_NOT_COMPUTATIONAL,
    RESUME_NO_STEM_DEGREE, RESUME_NO_DEGREE_FOUND. See HardLayer/EligibilityFilter.py.
    """
    hardLayer = EligibilityFilter.EligibilityFilter(mode, min_project_signals)
    ok, reason = hardLayer.isEligible(_project_store().get(project_num),
                                      _resume_store().get(resume_id))
    return ok, reason


def eligible_resume_ids(project_num: str, mode: str = EligibilityFilter.DEFAULT_MODE,
                        min_project_signals: int = 1) -> List[str]:
    """The candidate pool for one project, already filtered.

    Scans the resume store once, so call it per project rather than per resume.
    Empty when the project fails the project gate.
    """
    hardLayer = EligibilityFilter.EligibilityFilter(mode, min_project_signals)
    proj = _project_store().get(project_num)
    if not hardLayer.projectGate.passes(proj.get("hard_layer", {})):
        return []
    return _resume_ids_for_gate(hardLayer.resumeGate)


def _resume_ids_for_gate(resume_gate):
    return [rec["id"] for rec in _resume_store().iter_records()
            if resume_gate.passes(rec.get("hard_layer", {}))]


def iter_project_pools(project_numbers, mode=EligibilityFilter.DEFAULT_MODE, min_project_signals=1):
    """Yield (project number, eligible doc IDs) in the given order.

    The resume rule depends only on mode, so passing projects can share one
    immutable pool. A blocked project always gets an empty pool.
    """
    gate = EligibilityFilter.EligibilityFilter(mode, min_project_signals)
    projects = _project_store()
    pool = None
    for project_num in project_numbers:
        project = projects.get(project_num)
        if not gate.projectGate.passes(project.get("hard_layer", {})):
            yield project_num, frozenset()
            continue
        if pool is None:
            index = get_index()
            pool = frozenset(index.getDocId(rid) for rid in _resume_ids_for_gate(gate.resumeGate))
        yield project_num, pool


# ------------------------------------------------------------------------------ status
def describe() -> Dict:
    """Counts, for a sanity check and for the write-up's collection section."""
    r, p = _resume_store(), _project_store()
    n_elig = sum(
        1 for rec in r.iter_records() if rec.get("hard_layer", {}).get("eligible_strict")
    )
    n_comp = sum(
        1 for rec in p.iter_records() if rec.get("hard_layer", {}).get("computational")
    )
    return {
        "resumes_in_collection": len(r),
        "resumes_eligible_strict": n_elig,
        "projects_available": len(p),
        "projects_computational": n_comp,
    }


# ------------------------------------------------------- index and query terms (BM25 arm)
# Added 2026-11-11. The functions above are unchanged.
_index = None
_pipeline = None



def get_index():
    """The resume inverted index, as a MyIndexReader.

    Gives the soft layer N, df, cf, tf postings, document lengths and the average
    document length: everything BM25 or a language model asks for. Build it first with
    `python -m scripts.data.BuildIndexMain`.
    """
    global _index
    if _index is None:
        import Indexing.MyIndexReader as MyIndexReader
        if not (config.INDEX / 'resumes' / 'project_terms.txt').is_file():
            raise FileNotFoundError('Whole-term index not built. Run python -B -m scripts.data.BuildIndexMain.')
        _index = MyIndexReader.MyIndexReader()
    return _index


def get_term_pipeline():
    """Legacy coursework term pipeline, retained for diagnostics."""
    global _pipeline
    if _pipeline is None:
        import PreProcessData.TermPipeline as TermPipeline
        _pipeline = TermPipeline.TermPipeline()
    return _pipeline


def process_text(text: str) -> List[str]:
    """Legacy stemmed tokens for diagnostics; not used by whole-term BM25."""
    return get_term_pipeline().process(text)


def get_project_query(project_num: str):
    """Return a Query with one normalized RePORTER preferred term per line."""
    from Classes.Query import Query
    from PreProcessData.ProjectTerms import normalize_terms

    query = Query()
    query.setTopicId(project_num)
    query.setQueryContent('\n'.join(normalize_terms(get_project_terms(project_num))))
    return query


def eligible_doc_ids(project_num: str, mode: str = EligibilityFilter.DEFAULT_MODE,
                     min_project_signals: int = 1) -> set:
    """The hard layer result as a set of integer docids, for filtering posting lists.

    Posting lists carry docids, not resume ids, so this is the form a
    term-at-a-time scorer wants: skip any posting whose docid is not in the set.
    Empty when the project fails the project gate.
    """
    index = get_index()
    return {index.getDocId(rid)
            for rid in eligible_resume_ids(project_num, mode, min_project_signals)}


def get_bm25_query(project_num: str, mode: str = EligibilityFilter.DEFAULT_MODE,
                   min_project_signals: int = 1, *, eligible_ids=None):
    """Prepare a lexical query, or return None if no eligible resume shares a term.

    Pass the precomputed set from eligible_doc_ids to reuse the ranker's pool;
    otherwise mode and min_project_signals determine the pool here.
    """
    query = get_project_query(project_num)
    if eligible_ids is None:
        eligible_ids = eligible_doc_ids(project_num, mode, min_project_signals)
    if not eligible_ids:
        return None
    index = get_index()
    for term in query.getQueryContent().splitlines():
        if index.docFreq(term) == index.numDocs():
            continue  # IDF is zero; the ranker would not score this term.
        for doc_id, _ in index.getPostingList(term):
            if doc_id in eligible_ids:
                return query
    return None
