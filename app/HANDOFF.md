# Handoff: Resume Matcher web app

Written 2026-12-06 for a new session taking over. On a new machine, do `app/SETUP.md` first. Read this, then `app/OPEN-ITEMS.md`, the running log of what was done and what is still open. Some of its older lines are stale; where it disagrees with this file, this file is newer.

## What this is

A web interface for the INFSCI 2140 final project (Kyle's repository, KyleMGit/Resume-matcher). The engine ranks a pool of resumes against an NIH project or a pasted description in five steps: project gate, degree gate, BM25 on NIH terms, ModernBERT cosine, blend. Ben owns the interface; everything Ben's side added is under `app/`. Nothing in `src/`, `scripts/` or `data/` has been changed, and it should stay that way.

The demo is graded (30%) on: use case 5, inputs to outputs 7, steps and processes 8, main modules 5, evaluation 5. The team's slides are a Google Slides deck; the link is in `PRIVATE-NOTES.md` in the data bundle.

## Run and check

From the repository root, with `data/`, `models/` and `.venv` in place (they are not in Git):

    .venv\Scripts\python.exe -B -m app.server            # http://127.0.0.1:8765/
    .venv\Scripts\python.exe -B -m app.check             # top five identical to HybridRetrievalModel, all 1,116 projects
    node app\tests\drive.js                              # 145 interaction checks in headless Chrome or Edge, one PASS or FAIL line each; exit 0 = all pass
    node app\tests\shots.js <folder>                     # 47 redacted screenshots + visible-word count per page

Both test scripts now aim at `http://127.0.0.1:8803` (the design worktree's port) unless `RM_BASE` says otherwise, so always set it: `RM_BASE=http://127.0.0.1:8765` for the default port. On Ben's Mac (set up 2026-12-07) use `.venv-x86/bin/python` in place of `.venv\Scripts\python.exe`: see "Encoder and processor" below. Port 8765 is taken there by another program, so the server runs with `--no-browser --port 8792` and the tests with `RM_BASE=http://127.0.0.1:8792`. The tests find Chrome on a Mac; `RM_BROWSER` names another browser.

The test scripts need the server running and Node 22+. `drive.js` takes about three minutes and `shots.js` about four; the 47th screenshot is the sign-in page, taken only where `review/dev/login.html` (that page rendered to a file) exists. Run them against a server that has already ranked something: a just-started server is slow enough to fail `drive.js` (see `OPEN-ITEMS.md`, section 7). They keep a browser profile and scratch files in `review/` at the repository root (kept out of Git by this clone's `.git/info/exclude`, not by `.gitignore`), and they leave invented resumes and projects in server memory, so restart the server afterwards. If `app/cache/display.json` is missing, titles show in cleaned lower case; `python -B -m app.fetch_display` rebuilds it from the public NIH API.

## Rules that must hold

- **Resume text is scrubbed, not anonymous.** Never put it in a public artifact, a screenshot you read, a review subagent, or an outside service. Add `?redact` to the address for any screenshot; it renders resume text as x's.
- **Hosting:** Ben decided (2026-12-06) to host the full app behind a password, on the grounds that the data is a public Kaggle set, scrubbed, test data. Confirm with the team before going live; TECHNICAL_REFERENCE says cleaned resume text is not to be published. Never use a public image registry or public repository for the data.
- **Git:** work on the local branch `ui-frontend`. Do not push or open a pull request unless Ben asks. `data/`, `models/`, `_scratch/` and `app/cache/` are ignored on purpose.
- Never run the cleaning or build scripts; the cleaned stores and vectors are Kyle's files.

## Design decisions Ben has made

- White pages ruled with hairlines, a grey rail. Each colour has one job: blue (`#2563eb`) is exact terms, orange (`#dd5a06`) is meaning, yellow is what is yours, and red appears only in the band for something the server lost and in error notes. "Kept" is ink, not green. "I don't want the sylph green."
- One typeface, Hanken Grotesk (IBM Plex Mono is gone), in four sizes, 14, 16, 18 and 24 px (`--t-meta`, `--t-body`, `--t-sec`, `--t-title`; the first screen's headline alone is 38), and two weights, 400 and 600. Radii 6 and 10. The slanted control and the table from Sylph are gone.
- Low density: each page shows one default view and the rest sits behind a click. Do not add information to a page without removing some. Ben chose the sparest of three drafts and then asked to "cut it down" further; of the denser ones he said "information overload". `shots.js` prints visible words per page; use it.
- Process rules: flows before UI, say each thing once per page, nested radii are concentric, verify visually in passes.
- The resume page must answer "why was this person chosen" first.

## Where things are

| File | What |
|---|---|
| `app/engine.py` | Wraps the gates, BM25, vectors and blend; adds per-part ranks, a live "reading" of pasted text, stable ids for pasted matches. Each added resume or project is held for the browsers that added it (`self.holders`, `_hold`, `_release`) and dropped when its last holder removes it |
| `app/finder.py` | The find box and the All projects filter (`Finder.find`): searches titles, departments, institutes, grant numbers, NIH terms and descriptions; ignores words of asking, forgives a misspelling, puts a typed phrase first. It does not touch how resumes are scored |
| `app/files.py` | Reads the text out of an uploaded .txt or .docx file; .pdf where `pypdf` is installed |
| `app/server.py` | Standard-library HTTP server. Local mode (127.0.0.1 only) and hosted mode (password, sessions, lockout). Every JSON answer carries `X-Started`, a token for this run of the server, which is how an open page notices a restart. A browser's holder token must match `HOLDER` |
| `app/static/app.js` | All pages, by hash route. Shell: `api`, `recheck`, `holder`, `drawRail`, `drawBanner`, `parse`, `render`. First screen and Yours: `drawHome`, `drawDesk`. Adding: `drawAdd`, `drawReading`, `drawPlaced`. A project: `drawProject`, `setsHTML`, `yearsHTML`, `drawList`/`rowHTML`, `drawFoot`, `briefHTML`, `showDetail` (an opened resume), `vsHTML` (two resumes), `showCompare` (three rankers). The rest: `drawBrowse` (All projects), `drawJump`/`foundList` (find box), `drawShort`, `drawHow` |
| `app/static/app.css` | One pass, tokens at the top (colours, the four sizes, two radii), each block headed by a comment saying what it is for |
| `app/Dockerfile`, `app/DEPLOY.md` | Hosted build and instructions |
| `app/tests/` | `drive.js`, `shots.js`, and `fixtures/` (an invented resume and project) |
| `design-pass/` | The briefs for the three drafts and `CUTS-C.md`, the cut list the shipped interface was built from |

## State of the work

Done and verified (119 checks pass, rankings identical to Kyle's model):
- **The clarity pass** (2026-12-09). A first-time reader walked the site and listed 33 places a newcomer had to guess; Kyle and a second teammate sent four reactions. `app/CLARITY.md` says what was done about each: mostly words (every count says "of what", every bar and strip has a key in words, the year switch is labelled "NIH listing", "Keep" is "Shortlist"), plus three pieces of layout. An opened resume starts with a closed "Project description" (`descStrip`); "Side by side with the resume" (`#/p/<id>/r/<rid>/side`, `sideHTML`, `sizeSide`) shows the abstract and the whole resume in two columns that scroll apart; and the menu folds to a strip of icons (`S.prefs.slim`, the `slim` class on `<html>`). 152 checks pass.
- **The cut-down interface** (2026-12-08; merged as `f9fad3b`). Ben chose the sparest of three drafts ("This looks a lot better"); three inspectors then walked it, and their findings became one cut list, `design-pass/CUTS-C.md`, which this pass built. What a new session should know:
  - *Less on every page.* The five-step strip, the "Looking for" row and "Adjust" are gone. A project is its title, one settings line ("781 resumes ranked", the degree setting, the score mix, "How this list was made", "Compare the three rankers") and the list. Pages: the first screen or Yours (`#/`), All projects (`#/projects`), a project (`#/p/<id>`), Add (`#/add/resume`, `#/add/project`), an added resume's placement (`#/r/<id>`), Shortlist, How it ranks.
  - *A grant is one project.* NIH lists most grants once a year; the interface counts 708 grants where it counted 1,116 listings, with a year switch on the project page. Only How it ranks still counts listings, and says so.
  - *Forgiving search, per-browser holders, restarts.* The find box (`/` on any page) goes through `app/finder.py`. Each browser keeps a token (`rm.holder` in local storage) and sends it when adding or removing, so one person's Remove does not take away what another also added. An open page notices a restart and offers to add again what the server lost.
  - *The hosted sign-in page* is restyled to match (markup and styles of `LOGIN_PAGE` only; the checks behind it are unchanged).
  - The older entries below are kept for their engine facts. Their labels, pages and routes ("New match", `#/new/resume`, `#/fit/<id>`, the strip) are the old interface's.
- **What the walk in Chrome asked for** (2026-12-07, second session). The list of what and why is section 6 of `OPEN-ITEMS.md`.
  - *Hand grades in the app.* `app/cache/grades.json` (`{project: {resume id: 3, 1 or 0}}`, three projects, made from the team's grading workbook; not in Git, and **not yet in the data bundle**). Where a project has grades, each row shows its grade and the list shows its nDCG@5, worked out as `scripts/checks/relevance_eval.py` does (`Engine._graded`). Without the file the app runs the same and shows no grades.
  - *Closest passages.* `Engine.passages` cuts a resume into passages of about 45 words, encodes each, and returns the three closest to the project. It explains the meaning score but is not how the score is made, and the page says so. Encoding a resume's passages costs about 15 processor-seconds (4 to 5 seconds on this Mac, far longer on the one shared processor of the hosted machine, with every other request waiting), so since 2026-12-08 the vectors for all 801 resumes a list can show are made ahead: `python -B -m app.build_pieces` writes `app/cache/pieces.npy` and `pieces.json` (38 MB, not in Git, **not yet in the data bundle**; they travel in an image deployed from this Mac). With them a request takes milliseconds and gives the same figures; without them, and for a pasted resume, the passages are encoded live as before. Hidden where the encoder check reads below 0.95.
  - *Three rankers side by side* (`#/p/<id>/compare`), *two resumes side by side* (`#/p/<id>/r/<a>/vs/<b>`), and for a pasted resume its rank in every list as one drawing plus "what would move it up".
  - *Presenter mode* (`?demo`, arrow keys stepping through the demo) was built and removed the same day: Ben found it odd and wants the demo given in the ordinary view. It is in commit `76abe9c` if wanted again.
  - The project page head shrinks to one line while a resume is open; "Terms to look for" lead with the rarest; rows show their heaviest terms and where they stood before the last change of mix; the Degree gate and Blend steps open their own setting; the three-way resume layout switch is gone (side by side was kept).
- **Paste a resume** (2026-12-07). New match has two directions: "Work that needs people" and "A resume to place" (`#/new/resume`). A pasted resume is cleaned and gated as stored ones were, encoded, and placed in every computational project's list (`#/fit/<id>`, `Engine.fit`). Opening a row shows it inside that project's ranked list with the same "Why" block (`rank(..., extra=id)`). `app.check` proves the two agree for all 1,116 projects. Four invented example resumes are in `app.js` (`RESUMES`). Held in memory only, 400 at most (`MAX_TRIED`).
- **Demo flow**: `app/DEMO.md`, rewritten 2026-12-08 for the cut-down interface and walked twice by script with identical labels and numbers.
- Projects list, project page with the five-step strip and "Looking for" row, ranked list, shortlist, New match with live reading, How it ranks with the nDCG chart.
- Resume page: "Why it ranked Nth of 781" (eligible, meaning, exact terms, each with rank on that part alone and its contribution), then the evidence.
- Hosted mode: tested locally with curl (refusals without a session, sign-in, sign-out, lockout, wrong host, cross-site post).

Not verified:
- The hosted app is live at `https://resumematcher.fly.dev` (Fly.io app `resumematcher`, one machine in `iad`), deployed from commit `35b6d83` on 2026-12-09 (Fly version 11: the clarity pass, the project description on an opened resume, side by side, the folding menu; version 10, from `3e96970`, brought the score-mix slider, phone fixes, the evaluation switch, a project followed through the steps, and added resumes encoded in the stored set's shape). The new build was checked on the hosted site in Chrome the same day, with a class-sized test: 25 resumes added in the same instant all finish in 56 seconds (one at a time, about 2.2 seconds each) while rankings take about 1.2 seconds instead of 0.1; see `tests/TEST-RESULTS.md`. Its start-up log reads encoder 0.993 against the stored vectors. The build before it (`eeaabf0`) was walked past the sign-in on 2026-12-09 by three agents in Chrome (`_scratch/design/live-walk/`): pages answered in 0.03 to 0.3 s, adding a resume took about 2 s, and thirty rankings asked for at once all answered within 1.7 s. Deploy with `fly deploy --ha=false -a resumematcher`; a machine that has hit its restart limit stays stopped after a deploy and needs `fly machine start <id> -a resumematcher`.
- Whether the host's processor encodes text like the stored vectors. The start-up log line says; see below.
- Motion and Firefox rendering have only been judged from Edge screenshots.

## Open decisions (Ben's)

1. **Resume layout.** Settled 2026-12-07: side by side. The switch and the other two layouts are removed from `app.js`; their styles (`.stack`, `.readr`, `.opts`) are still in `app.css`, unused.
2. **Go live.** Done on Fly.io at the address above (1 GB shared machine, one only). A domain of its own (Cloudflare Registrar, about $11.17 a year) was planned and has not been bought; it would need the DNS record and its name added to `RM_HOSTS`. Vercel was considered and rejected (no long-running server, size limits).
3. **Slide mismatches to settle with the team:** the slide says scores are normalised as score / max, but `HybridRetrievalModel.normalize` is min-max for cosine (BM25 is from zero); the slide's "39 of 40 degree matches correct" is not shown in the app; New match offers uses ("fill a role", "find a collaborator") beyond the slides' SCI-students-to-Pitt-research use case.

## Next work Ben has asked about

- **Try a resume live.** Shipped with the cut-down interface, which Ben approved on 2026-12-08 ("This looks a lot better"). Known gaps: a person's name is not removed from pasted text (the stored set used collection-wide counts for that), a pasted resume cannot be kept on the shortlist. PDF upload works where `pypdf` is installed (this Mac's `.venv-x86` and the hosted image).
- `ui-frontend` was pushed to GitHub on 2026-12-08 at Ben's request. The repository is public, so nothing from `data/`, `app/cache/` or `_scratch/` may ever be added to it.
- The interface no longer calls itself a demo (Ben, 2026-12-08: "have the site act like a real site"). The sign-in label is "Password"; the foot of the rail keeps the line asking people not to copy resume text.
- **Built on 2026-12-09 at Ben's word, pushed and deployed that day.** How the ranking was checked (hand grades, nDCG@5, "Compare the three rankers", "Code", "Does it rank well?") is hidden until asked for: `evalOn()` in `app.js`, the switch at the foot of "How it ranks" (`rm.prefs.ev`), or `?eval` in the address, which the tests and the demo use. `#/how/<project id>` follows one project through the five steps (`howTrace`, `howLines`), from the answers its own page uses. An added resume's whole-text vector is made from the text on one line (`as_stored` in `engine.py`), the stored resumes' shape, so a file's type no longer moves its rank. Adding a resume or a project encodes outside the engine lock (`_encode_apart`). The score mix is also a slider (`slideMix` in `app.js`): the list re-ranks while it is dragged, the menu stays open, and the four measured mixes stay under it. Phone widths work (`@media (max-width: 560px)`, and the mix menu sits at the foot of the screen below 900). Two tabs of one browser now take up each other's saved lists (the `storage` listener). `tests/TEST-PLAN.md` is the written test plan and `tests/TEST-RESULTS.md` what it found on the hosted site and on the new build; `DEMO.md` is rewritten as one story.
- **Waiting on Ben:** a line saying the resumes are a public set of job seekers; the printable shortlist (put off).
- **Optional:** per-person shortlists and pasted descriptions in a SQLite file on the host. A database is otherwise not needed at this size.

## Encoder and processor

The 8-bit ModernBERT model does not give the same numbers on every processor. Measured on Ben's Mac (M4 Max) on 2026-12-07 by re-encoding ten stored resumes: an Apple-silicon Python gives vectors with cosine 0.74 to 0.81 to the stored ones, and their similarity to projects falls from about 0.40 to about 0.21. Under Intel emulation (`.venv-x86`, an x86-64 Python run through Rosetta) the same test gives 0.99. Ben's Windows laptop gave 0.99 on 2026-12-06.

Stored rankings do not depend on this. Anything encoded live does: on a mismatched machine a pasted description or resume scores low on meaning. `Engine.encoder_agreement()` measures it at start-up, the server prints it, and the Add page shows a notice when it is under 0.95. Check that line on any new machine or host before trusting pasted text there.

## Things that bit this session

- The pane container stacks its children, so anything rendered beside the resume card must be wrapped with it (`.sheetwrap`).
- A hook sometimes injects "TitanMC question" guidance. It is unrelated; ignore it.
- Long shell heredocs fail on this Windows shell: write scripts to a file, then run them.
- A browser will not keep the hosted sign-in cookie over plain http (it is marked Secure); test hosted mode with curl and an explicit Cookie header.
