# Resume Matcher web app

A local interface over the rankers in `src/`. It changes nothing in `src/`, `scripts/` or `data/`.

New machine? Follow `SETUP.md`.

## Run it

From the project root, with the data, index, embeddings and model already in place:

    python -B -m app.server

It opens http://127.0.0.1:8765/. Loading the index and vectors takes a few seconds. Stop it with Ctrl+C.

By default the server listens on this machine only. Resume text is scrubbed, not anonymous, so do not expose the port or screenshot resume text. To put it on a private, password-protected page see `DEPLOY.md`. A new session should start with `HANDOFF.md`.

## What is here

| File | Purpose |
| --- | --- |
| `engine.py` | Calls the gates, BM25 model, stored vectors and the hybrid normalisation, and keeps the two score parts the interface shows. |
| `finder.py` | The find box: searches project titles, departments, institutes, grant numbers, NIH terms and descriptions. It has no part in how resumes are scored. |
| `files.py` | The text of an uploaded .txt or .docx file (and .pdf where the `pypdf` package is installed). Nothing is kept. |
| `server.py` | Serves `static/` and a JSON API (`/api/overview`, `projects`, `find`, `subject`, `rank`, `resume`, `passages`, `read`, `match`, `extract`, `resume-read`, `resume-add`, `fit`, `mine`, `status`, and the two removals). Standard library only. `--hosted` adds a password sign-in. |
| `check.py` | `python -B -m app.check [nih_hybrid_75_25_top5.csv]` proves the app's top five equal `HybridRetrievalModel.rank_project` for every project. |
| `fetch_display.py` | Optional, run once. Fetches titles and abstracts in original capitalisation from the public NIH RePORTER API into `cache/`, kept only where they clean to exactly the stored text. |
| `tests/` | `drive.js` (interaction checks) and `shots.js` (redacted screenshots) for headless Chrome or Edge. The server must be running, and `RM_BASE` must name it (`RM_BASE=http://127.0.0.1:8765`). |
| `static/` | The page: `index.html`, `app.css`, `app.js`, the font (Hanken Grotesk, OFL). Icons are from Lucide (ISC). |

## Added resumes and descriptions

"Add a resume or project" takes a file (.docx, .txt, or .pdf where `pypdf` is installed) or pasted text. A description is cleaned like a stored abstract, checked by the project gate and encoded by the local model; it has no NIH-assigned terms, so its terms are the known project terms that occur in it word for word. A resume is cleaned and gated as the stored ones were and placed in every project's list. Both live in memory and are lost when the server stops.

Append `?redact` to the address to render resume text as x's, for screenshots and tests.
