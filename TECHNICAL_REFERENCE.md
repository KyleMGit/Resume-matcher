# INFSCI 2140 — Technical reference

See the [README](README.md) for setup, step-by-step commands, and a frontend example. This reference describes the built pipeline; the final section labels planned work separately.

## Data contracts and artifacts

| Artifact | Key and contents |
|---|---|
| [`data/processed/projects_clean.jsonl`](data/processed/projects_clean.jsonl) | String NIH project number (`id`); `title`, `abstract`, `terms`, `meta` (organization, year, and other award fields), and `hard_layer` (groups, counts, and matched evidence). |
| [`data/processed/resumes_clean.jsonl`](data/processed/resumes_clean.jsonl) | String resume ID (`id`); scrubbed unstemmed `text`, `meta` (including category and scrub counts), and `hard_layer` (degree, field, tool evidence, and verdicts). |
| `data/processed/*_clean.offsets.json` | ID-to-byte-offset lookup. `JsonlStore` seeks directly to a record; rankers do not need to load all cleaned text. |
| `data/index/resumes/` | `project_terms.txt` is the sorted, normalized vocabulary from all stored projects. `dictionary.txt` holds full keys with at least one hit, document and collection frequencies, and posting file locations. `postings.txt` holds `[docid, term_frequency]` pairs. `docs.txt` holds integer doc IDs, external resume IDs, and full normalized word counts. `stats.json` holds collection totals. |
| `data/embeddings/{resumes,projects}-*.npz` | `ids` is a one-dimensional array of string IDs. `vectors` is an aligned `float32` matrix of normalized 768-dimensional rows. Files correspond to one cleaned dataset snapshot and one encoder version. They are loaded with pickle disabled. |
| `models/modernbert-embed-base/<revision>/` | Pinned tokenizer and ONNX weights. These are used to **build** vectors, not to rank. The pin and checksums are in [`src/Search/ModelFiles.py`](src/Search/ModelFiles.py). |

Use external resume IDs for display and store lookups. Use internal integer doc IDs for the index and candidate pools. Those integers are assigned when the index is built; do not treat them as stable across snapshot rebuilds. `getDocId(resume_id)` returns `-1` when missing; do not pass `-1` to `getDocNo(doc_id)`.

## Python API

From the project root, `import scripts` adds `src/` to the import path before `import store`. Alternatively, put `src/` on `PYTHONPATH`. The store opens its on-disk files lazily.

### Lookups and iteration (`store`)

| Call | Return |
|---|---|
| `get_project_ids()` / `get_resume_ids()` | `list[str]` of all stored IDs, including ineligible records. |
| `get_project_title(project_num)` / `get_project_abstract(project_num)` | Cleaned string. |
| `get_project_terms(project_num)` | `list[str]` of cleaned preferred terms, not stems. |
| `get_project_meta(project_num)` / `get_resume_meta(resume_id)` | Metadata dict including `hard_layer`. |
| `get_resume_text(resume_id)` | Cleaned, unstemmed resume text with redaction markers. |
| `iter_projects()` / `iter_resumes()` | Iterators over `(project_num, record)` or `(resume_id, text)` for bulk work. |
| `describe()` | Aggregate project/resume and gate counts. |

### Eligibility and query preparation (`store`)

| Call | Return and parameters |
|---|---|
| `eligible(project_num, resume_id, mode='allow_unknown', min_project_signals=1)` | `(bool, reason_code)` for one pair. |
| `eligible_resume_ids(project_num, mode='allow_unknown', min_project_signals=1)` | `list[str]` of matching external resume IDs. |
| `eligible_doc_ids(project_num, mode='allow_unknown', min_project_signals=1)` | `set[int]` of matching index document IDs. |
| `iter_project_pools(project_numbers, mode='allow_unknown', min_project_signals=1)` | Yields `(project_num, frozenset_of_doc_ids)` in input order. Scans the resume store once when a passing project needs a pool. An empty pool means no ranking for that project. |
| `get_project_query(project_num)` | A course `Query`. `getTopicId()` is the project number; `getQueryContent().splitlines()` gives a list of whole normalized preferred terms. Words within a term are separated by spaces. |
| `get_bm25_query(project_num, mode='allow_unknown', min_project_signals=1, *, eligible_ids=None)` | `Query` or `None` if the project has no preferred terms or no eligible resume has a positive lexical match. Pass the selected pool as `eligible_ids` to avoid rescanning it. |
| `get_index()` | The shared `MyIndexReader`. |

Reader calls: `numDocs()`, `avgDocLength()`, `collectionLength()`, `docFreq(term)`, `collectionFreq(term)`, `getPostingList(term)`, `docLength(doc_id)`, `getDocId(resume_id)`, and `getDocNo(doc_id)`. Pass normalized whole keys such as `machine learning` to term lookups, not a stem or a substring. `PreProcessData.ProjectTerms.normalize_terms(terms)` returns normalized, deduplicated keys. The old `store.process_text()` stemmer helper is for coursework diagnostics only; it no longer produces BM25 query keys.

### Ranking classes and outputs

```python
import scripts
import store
from Search.BM25RetrievalModel import BM25RetrievalModel
from Search.EmbeddingRetrievalModel import EmbeddingRetrievalModel
from Search.HybridRetrievalModel import HybridRetrievalModel

project_num = '4R01NS120922-02'
eligible_ids = store.eligible_doc_ids(project_num)
query = store.get_bm25_query(project_num, eligible_ids=eligible_ids)

bm25 = BM25RetrievalModel(store.get_index(), k1=1.2, k3=1.2, b=0.75)
lexical = bm25.retrieveQuery(query, 5, eligible_ids=eligible_ids)

embedding = EmbeddingRetrievalModel.from_precomputed()
semantic = embedding.rank_project(project_num, 5, eligible_ids)

hybrid = HybridRetrievalModel(bm25, embedding, bm25_weight=0.5)
ensemble = hybrid.rank_project(project_num, 5, eligible_ids)
```

All three methods return course `Document` objects with `getDocId()` (integer ID), `getDocNo()` (external resume ID), and `getScore()` (a raw solo score or normalized blend). `topN=None` returns all scored matches, and `topN=0` returns an empty list at the Python boundary. BM25 accepts `eligible_ids=None` for unfiltered scoring, but pass the actual pool for the demo. Embedding and hybrid require a candidate set. The embedding compatibility method `retrieveQuery(query, topN, eligible_ids)` reads `query.getTopicId()`; it does not use the query text. This is lookup for known stored projects, not semantic search for a new pasted description. `HybridRetrievalModel.from_precomputed(bm25_weight=0.5)` loads the existing scoring inputs for server startup.

To encode new data offline, `ResumeEncoder(config.MODELS).encode(texts, is_query=True)` produces project vectors; `is_query=False` produces resume vectors. The builder removes the scrubber’s markers such as `[name]` or `[email]` before encoding resumes. It does not strip arbitrary bracketed skill words. Use the build CLI to persist and version the vectors for the installed snapshot.

## Implementation and design tradeoffs

### Data scope and privacy

- The project uses [NIH RePORTER](https://reporter.nih.gov/) (the narrower Pitt FY 2025–26 API criteria in [`src/config.py`](src/config.py)) and [Kaggle Resume Dataset v1](https://www.kaggle.com/datasets/snehaanbhawal/resume-dataset/data) (2,484 CSV rows, 24 reported occupational categories). Keeping a parent record per project number gives a simple selectable key, at the cost of more specific subproject abstracts. Keep the project and resume ID lists fixed for an evaluation run.
- Resume scrubbing comes before tokenization. Case-sensitive address and name heuristics run before lowercasing. An early address rule removed useful text; a stricter rule and regression tests protect the known cases. A replacement count is not scrubber accuracy. Residual details such as locations or names in prose can remain; do not publish raw or cleaned resume text or vectors, or send the cleaned store to a hosted relevance judge as-is.
- Stable paging by `appl_id` and a completeness check prevent overlapping API pages from silently dropping records. Data refreshes are separate from ranking. The cleaned store and byte-offset sidecar are not crash-atomic as a pair; rebuild away from running readers.

### Hard layer

Eligibility is a rule-based filter, not a scoring arm. The project gate checks nine signal groups, such as machine learning, statistics, imaging, and software engineering. Requiring 1, 2, or 3 groups lets **1,116**, **431**, or **183** of the stored projects pass. This is a signal of possible computational work, not a job opening or a project-specific degree requirement.

The resume gate looks for degree/field proximity, preferring an identified education section. It avoids interpreting mentions such as a certificate, course, or unrelated job phrase as the field of a degree. Main codes: `PASS`, `PASS_DEGREE_UNKNOWN`, `PASS_SKILL_EVIDENCE`, `PROJECT_NOT_COMPUTATIONAL`, `RESUME_NO_STEM_DEGREE`, and `RESUME_NO_DEGREE_FOUND`. A detected degree without a recognized field does not prove a non-STEM degree. `allow_unknown` only admits an explicit no-degree-found assessment, not missing metadata. `lenient` is a separate rule (strict plus qualifying tool evidence, at least three computing tools), not a superset of `allow_unknown`. Changing these runtime modes or the project threshold does not require rebuilding the index or vectors.

### Whole-term BM25 and coursework structure

`python -B -m scripts.data.BuildIndexMain` builds the vocabulary from each project's preferred-term list and scans each resume once for exact token sequences from that vocabulary. Case is folded and punctuation is normalized; hyphenated and space-separated forms can match. On the resume side, sentence and field punctuation, line breaks, and redaction markers stop a phrase from spanning unrelated text. Recognized tool names are normalized before tokenization. Stopwords, numbers, and word forms are retained. One key represents the entire `design of experiments` phrase, not three independent query terms. The Assignment 2-style index stores frequencies, not positions: it supports the pre-indexed phrases, not arbitrary phrase or proximity queries. The Assignment 3/4-style `Query` → ranked `Document` → TREC interface is preserved.

The Unit 4 slide 32 BM25 form uses `log(N / df)` and saturated query and document term frequencies, with document length normalization (`k1=1.2`, `k3=1.2`, `b=0.75`). Document length is the full normalized word count, not the count of matched keys. Candidate filtering happens at scoring; IDF and length statistics come from all indexed resumes. Queries contain no duplicate keys after normalization. No source terms or no positive lexical matches means no BM25 results; embeddings remain a separate abstract-based strategy. General job-seeker resumes can understate technical-term coverage relative to a specialist pool, and even an exact term hit is not evidence of relevance on its own.

### Embedding model and runtime

The [pinned Nomic ModernBERT Embed model](https://huggingface.co/nomic-ai/modernbert-embed-base) runs locally through CPU ONNX. With its 8,192-token limit, every bundled project abstract and all resumes fit; the longest measured resume is 6,926 tokens including model input overhead. By comparison, MiniLM and MPNet at their default limits fit 25 and 130 of the 2,483 resumes, respectively. The choice was based on text coverage, not proven ranking quality. No sliding windows are needed. Future over-limit input is rejected rather than silently truncated.

The build saves normalized vectors by ID and can resume from `_scratch/` checkpoints. On selection, the scorer stacks only the eligible resume vectors, computes exact dot products against one project vector, sorts by score and ID, and takes the requested prefix. No hosted inference, model load, vector database, or per-request text encoding is needed.

### Hybrid score fusion

Score both arms with `topN=None` on the same eligible pool. Per project, min–max normalize each arm separately. A resume without a positive lexical match has raw BM25 zero, included in the lexical minimum. Normalize cosine over the vectors that exist; a missing vector contributes zero **after** normalization, not a synthetic raw cosine of zero. A constant or empty arm contributes zero ranking signal. Compute `w * normalized_bm25 + (1 - w) * normalized_cosine`, where `w=0.5` by default. Sort by descending fused score and external resume ID, then take the top N. The endpoints `--bm25-weight 0` and `1` use only the corresponding arm and still output a normalized score.

Without relevance labels, checking agreement, score distributions, or overlap across weights is a sanity check, not a measure of which split is best. Keep 50/50 as the baseline. If collecting judgments, compare a small preset grid (for example 25/75, 50/50, and 75/25) with both solo rankers on the same gate and judged pool. If using those judgments to pick a split, report its evaluation on different projects where feasible; otherwise call it exploratory.

## Checks and existing evidence

| Command or artifact | What it tells you |
|---|---|
| `python -B -m scripts.checks.smoke_test` | Pipeline smoke checks, including the real stores and index. Temporary output is under `_scratch/`. |
| `python -B -m scripts.checks.ReportsMain` | Query vocabulary overlap, category breakdown, and computational/degree gate diagnostics. Outputs are under `data/reports/`. |
| `python -B -m scripts.checks.audit_gate score --round 2` | Scores the saved round-2 degree audit **if its marked worksheet and key are present**. `--round` picks a sample; `--raters PATH ...` adds voting marks; `--compare PATH ...` adds non-voting comparisons; `--current` scores against the current stored rules. The separate `build` action creates a worksheet; do not use `--force` on marked work. |
| `_scratch/verify_embedding_cli.py` / `_scratch/embedding_top5_precomputed.run` | The saved evidence checked 10 CLI results against cosine with the model unavailable. The full run produced 5,580 rows for 1,116 eligible projects. Median warm ranking was 1.19 ms locally, excluding startup and UI. |

Historical degree-gate evidence is for **strict mode**, not the current default or ranking quality. In the first round, three raters judged 60 resumes; mean pairwise Cohen’s kappa was 0.791. In a separate 100-resume sample marked by one AI rater, 39 of 40 sampled passes were marked correct. That is a limited, AI-judged precision estimate, not independent human validation. No misses in the original random samples does not establish perfect recall; a targeted IT-category review found misses. The earlier design also records that the AI assisted with development and marked the second audit round. Follow the course’s AI-use disclosure requirements.

## Relevance evaluation

The four methods were compared on a shared pool of **63,312** unique project–resume pairs from top-30 runs across **1,116** gate-passing projects. GPT‑6.2 Sol (high effort) graded blinded pairs on a 3/1/0 scale for direct, partial, or no relevance. nDCG@5 uses linear gains and an ideal ranking drawn from the shared judged pool for each project.

| Method | Mean nDCG@5 |
| --- | ---: |
| Whole-term BM25 | 0.5738 |
| Embedding cosine | 0.6766 |
| 50/50 hybrid | 0.6890 |
| 75% cosine / 25% BM25 | 0.7199 |

The weight comparison is exploratory on this snapshot; the corpus is general job-seeker resumes paired with NIH grants, and human agreement has not yet been measured. Human review uses a separate blinded workbook and private ID key. The code includes the core pooling/scoring tool; datasets and experimental outputs are kept local.

## Planned, not implemented

- **Frontend and HTTP API:** Load both vector stores and eligibility pools at startup; use project ID selection to request the top five. The Python call already works.

- **Human agreement:** Collect independent human judgments and compare them with the saved AI judgments on the same blinded pairs.

## Documentation history

The original project notes credit Nemanja with design, preprocessing, and the hard layer; Kyle with implementation, the soft layer, and evaluation; and Ben with project management and provenance.

The former README, design, API contract, outline review, and scratch notes are preserved as `.bak` files under `_scratch/docs_before_consolidation/`. Those are historical records; use this reference and the current README for runnable commands and current behavior.
