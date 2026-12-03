# Resume Matcher — INFSCI 2140

A class-project retrieval demo: select a stored NIH project and rank resumes for related skills or experience. **Projects are queries; resumes are documents.** A grant is not a job posting, and a ranking score is not a hiring decision or a probability of fit.

This README covers the runnable pipeline. The [technical reference](TECHNICAL_REFERENCE.md) covers the Python API, file formats, scoring, design decisions, and evaluation status.

## Quick start: rank with the built snapshot

Run from the project root. Use the same Python interpreter for installation and execution; Python 3.11 is the project environment. A fresh GitHub clone contains code and documentation only. Prepare the data and model locally:

```bash
python -m pip install -r requirements.txt
python -B -m scripts.data.fetch_projects
python -B -m scripts.data.setup_assets
python -B -m scripts.data.clean_projects
python -B -m scripts.data.clean_resumes --csv data/raw/Resume.csv --no-ner
python -B -m scripts.data.BuildIndexMain
python -B -m scripts.data.build_embeddings
```

The live RePORTER pull can differ from the evaluated snapshot. Raw/cleaned resumes, embeddings, the index, and evaluation artifacts are not distributed in the repository.

With the local stores and index built:

```bash
python -m pip install -r requirements.txt
python -B -m scripts.ranking.BM25Main 4R01NS120922-02
python -B -m scripts.ranking.EmbeddingMain 4R01NS120922-02
python -B -m scripts.ranking.HybridMain 4R01NS120922-02
```

`requirements.txt` covers all rankers and the data preparation tools. If the cleaned stores, index, and embedding files are already present, ranking does not download data or load the embedding model. If the embedding files are missing, build them in step 4 below.

## Pipeline at a glance

```text
NIH RePORTER v2 → raw project JSONL → cleaned project store ─┬→ preferred-term list → whole-term index
                                                           ├→ project embeddings
                                                           └→ project gate evidence
Kaggle Resume CSV → scrubbed resume store ─┬→ inverted index + ID mapping
                                         ├→ resume embeddings
                                         └→ resume gate evidence

Choose a project number → apply both gates → whole-term BM25, cosine, or 50/50 hybrid → top N resumes
```

## 1. Acquire the datasets and model assets

| Command | Parameters and behavior | Output |
|---|---|---|
| `python -B -m scripts.data.fetch_projects` | Default: University of Pittsburgh at Pittsburgh, FY 2025–2026. Override with `--org-names` and `--fiscal-years`. The script uses stable API pagination, verifies completeness and unique application IDs, and keeps one record per project number, preferring the parent award. | `data/raw/reporter_projects.jsonl` |
| `python -B -m scripts.data.setup_assets` | Stages Kaggle Resume Dataset v1 and the pinned Nomic ModernBERT model. `--resume-source PATH` accepts a local ZIP, directory, or CSV **when no resume CSV is already staged**. `--offline` uses installed or locally cached assets only. | `data/raw/Resume.csv`; tokenizer and `onnx/model_int8.onnx` under `models/modernbert-embed-base/<revision>/` |
| `python -B -m scripts.data.ingest_kaggle PATH` | Local resume import without model setup. `--dest PATH` overrides the CSV destination. | `data/raw/Resume.csv` by default |

The built snapshot has **2,242 NIH projects** and starts from **2,484 Kaggle CSV rows**. The live API pull is narrower than the original saved-search link and can return a different project lineup. Do not refresh it just to run the existing demo or reproduce a fixed evaluation set.

## 2. Clean the text and record eligibility evidence

| Command | What it does | Output |
|---|---|---|
| `python -B -m scripts.data.clean_projects` | Lowercases and normalizes titles and abstracts, removes leading abstract boilerplate, and splits and deduplicates RePORTER preferred terms. Stores computational signals found in the title, abstract, and terms. | `data/processed/projects_clean.jsonl`, its `.offsets.json` lookup, and `data/reports/project_clean_report.json` |
| `python -B -m scripts.data.clean_resumes --csv data/raw/Resume.csv` | Uses the Kaggle ID and plain-text resume. Scrubs personal information before lowercasing, then records detected degree, field, and tool evidence. One empty source row is dropped in the bundled data. `--no-ner` disables optional spaCy name detection; `--out-dir DIR` lets a test write a separate resume store and scrub report. | `data/processed/resumes_clean.jsonl`, its `.offsets.json` lookup, and `data/reports/pii_scrub_report.json` |

`store.get_project_abstract(project_num)`, `store.get_project_terms(project_num)`, and `store.get_resume_text(resume_id)` read the cleaned records by ID. Cleaned resumes are **scrubbed, not anonymous**; keep resume data and derived vectors local.

## 3. Build the project vocabulary and whole-term BM25 index

```bash
python -B -m scripts.data.BuildIndexMain
```

Collects and deduplicates preferred terms from **all 2,242 projects**, then scans **all 2,483 cleaned resumes** for those terms. Each preferred term is a single key, even if it contains several words. The matcher normalizes case, punctuation, and spacing and preserves recognized technical names like `C++`. It does not stem or remove stopwords: `design-of-experiments` can match `design of experiments`, but isolated mentions of `design` and `experiments` do not count as that phrase.

The builder writes `project_terms.txt` (the full vocabulary, including keys with no resume hits), `dictionary.txt`, `postings.txt`, `docs.txt`, and `stats.json` under `data/index/resumes/`, plus `data/reports/index_report.json`. The current build collected **14,196 whole keys**, of which **2,525** appear in at least one resume. `docs.txt` still maps every resume ID to its integer document ID, even if it has no matches; both rankers use that mapping.

## 4. Precompute embeddings for both sides

```bash
python -B -m scripts.data.build_embeddings
```

Uses cleaned **unstemmed** resume text and project abstracts, not index terms. The local model writes one normalized **768-dimensional** vector per record. The two `.npz` files in `data/embeddings/` contain **2,483 resume vectors** and **2,242 project vectors**, keyed by ID. Each filename identifies the cleaned data snapshot and encoder version. A repeat build reuses completed files; interruption checkpoints stay in `_scratch/`. Use `--only resumes` or `--only projects` to build just the changed side. Run `setup_assets` first if the local model is missing.

## 5. Filter, rank, and return results

- **Project filter:** The project must match at least one computational signal group by default. **1,116** of the 2,242 stored projects pass. `--min-project-signals 2` raises that threshold to two groups.
- **Resume filter:** `--mode allow_unknown` (default) admits **781 resumes**: 351 with detected computational STEM degree evidence and 430 with no degree detected. Unknown is not verified. `--mode strict` keeps the 351 degree-evidence matches; `--mode lenient` admits the strict pool plus the computing-tool rule, for 372 total. Both rankers use the same pool for the same gate settings.
- **Whole-term BM25:** Looks up the selected project's normalized preferred terms, using exact, ordered matches and full-collection statistics. An individual word scores only if it is itself a listed term for that project. There is no unigram, title, or abstract fallback and no padding with zero-score resumes. A project with no usable preferred-term matches returns no BM25 results; the separate embedding ranker can still use its abstract.
- **Embedding:** Looks up the project vector and computes a dot product against each eligible resume vector. Because the vectors are normalized, this is cosine similarity. No text encoding happens at ranking time.
- **Hybrid:** Runs whole-term BM25 and cosine over the same eligible pool, min–max normalizes their scores separately for the project, then blends them **50/50** before choosing the top results. A missing lexical match gets zero BM25. If no resume has a lexical match for the project, the hybrid ranks by embeddings alone. Use `--bm25-weight W` to test other weights in `[0, 1]`; cosine gets `1 − W`.

All three CLIs accept one or more project numbers, or `--all-projects` (`--all`) instead. `--top N` defaults to 5 and requires a positive integer. They sort by descending score, breaking ties by resume ID, and write these six space-separated fields to stdout; notes and batch summaries go to stderr:

```text
project_number Q0 resume_id rank score run_tag
```

`rank` starts at 1; the tag is `BM25`, `EMBEDDING`, or `HYBRID`. Solo scores are raw; the hybrid score is a blend on a project-relative scale, not a probability. Example batch commands:

```bash
python -B -m scripts.ranking.BM25Main --all-projects --top 5 > _scratch/bm25_whole_terms_top5.run
python -B -m scripts.ranking.EmbeddingMain --all-projects --top 5 > _scratch/embedding_top5_precomputed.run
python -B -m scripts.ranking.HybridMain --all-projects --top 5 > _scratch/hybrid_top5_all.run
python -B -m scripts.ranking.export_hybrid_csv --output _scratch/nih_hybrid_75_25_top5.csv
```

The CSV command uses 75% cosine and 25% BM25, with the default eligibility gates. It writes project number, title, rank, resume ID, score and status; a project with no results has one status row and blank match fields. No resume text is exported.

On the current snapshot, whole-term BM25 returned **5,528 rows** across **1,106 projects**, with 10 gate-passing projects yielding no lexical matches. Embeddings returned **5,580 rows** for all **1,116** gate-passing projects. These are coverage counts, not relevance measurements. The bundled general-purpose resumes are not representative of a specialist applicant pool. Check the command’s exit status and summary before using a redirected file: a failed batch can leave partial rows behind.

## 6. Call it from Python or a future frontend

From the project root, `import scripts` makes `src/` importable the same way the CLI does. Load the vectors and gate pools once at startup, not on every selection:

```python
import scripts
import store
from Search.HybridRetrievalModel import HybridRetrievalModel

search = HybridRetrievalModel.from_precomputed(bm25_weight=0.5)
pools = dict(store.iter_project_pools(store.get_project_ids()))

# On selection of a known stored project:
project_num = '4R01NS120922-02'
results = search.rank_project(project_num, 5, pools[project_num])
rows = [(doc.getDocNo(), doc.getScore()) for doc in results]
```

The CLI and Python lookup exist; **the frontend and HTTP API do not**. See the [Python API reference](TECHNICAL_REFERENCE.md#python-api) for the solo rankers and hybrid parameters.

## Checks, workspace, and current limits

```bash
python -B -m scripts.checks.smoke_test
python -B -m scripts.checks.ReportsMain
```

The smoke test checks parsing, gate behavior, and store/index consistency. `ReportsMain` writes collection, vocabulary, and gate diagnostics under `data/reports/`. The separate gate audit checks degree-filter decisions; it is **not a relevance evaluation**. On the class project's expanded AI-judged pool, the 75% cosine / 25% BM25 hybrid led the four tested methods at **0.7199 mean nDCG@5**. The CLI still defaults to 50/50; human agreement is not yet measured. See the [evaluation notes](TECHNICAL_REFERENCE.md#relevance-evaluation).

Keep tests, trial output, caches, and backups under `_scratch/`, out of the submission. Source code lives under `src/`; runnable modules live under `scripts/data/`, `scripts/ranking/`, and `scripts/checks/`. Rebuild locally when no ranker is reading the stores or index; their files are published separately. Rebuild the lexical index after the project preferred-term vocabulary or cleaned resumes change, but not when selecting a project or restarting the app. Rebuild the corresponding vectors after updating either cleaned store.
