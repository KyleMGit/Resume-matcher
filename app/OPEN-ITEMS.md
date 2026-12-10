# Resume Matcher UI: open items

Working list for the UI built on top of Kyle's Resume-matcher repo. Tick items off as they land; add new ones under the section they belong to.

**The app:** `Resume-matcher/app/`. Start it from `Resume-matcher/` with `.venv\Scripts\python.exe -B -m app.server`, then open http://127.0.0.1:8765/. It uses the real rankers and real resume text and runs on this machine only, unless started with `--hosted` (see `DEPLOY.md`).

**Read section 7 first.** Sections 1 to 6 are the log of the interface before 2026-12-08. Their engine facts hold, but many of their labels ("New match", the five-step strip, "Stopped at the gate", "Adjust") belong to pages the cut-down interface replaced.

**The mock:** https://claude.ai/artifact/WEDDB4rny9Eu1HTVgCRPaa (source `prototype/app.html`). Older look, invented data. It stays a mock because real resume text must not be published.

Flows: https://claude.ai/artifact/Rvufkw3H6JY8Fetzr4BShj

## 1. Done on 2026-12-06 (real app)

- [x] **Real rankings.** The app's top five equal `HybridRetrievalModel.rank_project` for all 1,116 projects and match `nih_hybrid_75_25_top5.csv` row for row. Re-check with `python -B -m app.check ..\nih_hybrid_75_25_top5.csv`.
- [x] **Local HTTP API.** `app/server.py`, standard library only, listens on 127.0.0.1.
- [x] **Real resume text,** shown only by the local app, with the terms that scored highlighted and the education section the degree gate read marked.
- [x] **Score split is real.** The two normalised parts are computed beside the blend and recombine to the score exactly.
- [x] **All 2,242 projects load,** paged 50 at a time, with area filters and a "Not computational" filter that shows what the project gate stopped.
- [x] **Original capitalisation.** All 2,242 titles and 1,619 abstracts fetched from NIH RePORTER and kept only where they clean to the stored text. The other 623 abstracts are stored lower case and shown with sentence capitals added; acronyms in them stay lower case.
- [x] **New match is real.** Pasted text goes through the project gate and the local encoder (about a quarter of a second).
- [x] **Shortlist is saved** in the browser and survives a reload.
- [x] **Sylph adapted as the design base** (tokens, type, Ledger table, Slant control, status coins, words rules).

## 1b. Done on 2026-12-06, visual pass (screenshots, outside critique, fixes)

- [x] **Resume sheet rebuilt.** Headed by the degree the gate read, with rank and score. A blue half and an amber half show each part of the score, including where the resume would rank on that part alone. A map shows where each matched term falls in the resume; a mark opens the full text at that place. Evidence rows show each term's share of the exact-terms score.
- [x] **Settings moved into the five steps.** The no-degree setting sits in step 2 and the score mix in step 5, which also shows that mix's nDCG@5. "Show 5 / 10 / 20" sits on the list.
- [x] **Score spread** under the list: every scored resume's score, with the ones shown in ink and the open one marked.
- [x] **New match reads as you type**: kinds of work found, known terms, and whether it would be ranked or stopped. Five starting uses (fill a role, staff a grant aim, build a team, find a collaborator, and one the gate stops).
- [x] **Projects page**: recent work as tiles, a Computational / Stopped at the gate switch, kind filters.
- [x] **Colour meanings**: amber is only the meaning score now; "stopped" and notices are ink on grey. Kept is a green bookmark everywhere.
- [x] **Checks**: 36 scripted checks pass; rankings still equal Kyle's model and CSV.
- [ ] **Critique points not taken**: the sidebar's green selected state stays (it is Sylph's rule); no editable titles for pasted descriptions; no viewport bracket on the map in Full text; no per-group copy on the shortlist; the narrow layout still lists resumes above the open one (it now scrolls to it).

## 2. Still open: system

- [ ] **Terms for pasted text (decide with Kyle).** A pasted description has no NIH-assigned terms, so the app uses the known project terms that occur in it word for word. On one stored abstract that found 43 terms against NIH's 119, with 38 shared. A real term-extraction step would be better.
- [ ] **Live encoding is close, not identical.** A stored abstract encoded on its own has cosine about 0.99 to its stored vector, and can give a slightly different meaning-only top five. The stored vectors were encoded in batches and the int8 model's output shifts a little with batch contents. Affects pasted descriptions only.
- [ ] **Pasted matches live in server memory** and are lost when the server stops. The same text gets the same ID again, so a shortlist kept against it reconnects once it is pasted again. Decide whether to save them.
- [x] **Why "meaning" ranked a resume is not shown.** Answered on 2026-12-07 by "Closest passages" on an opened resume (section 6).
- [ ] **Generic NIH terms.** Terms such as "affect", "data" and "work" count as matches. This is how the repo scores; say so in the demo or raise it with Kyle.
- [ ] **Row headings.** Rows are headed by what the degree gate read ("Bachelor's in engineering", "No degree stated"). The dataset's category ("finance", "chef") is no longer shown anywhere.
- [ ] **"Lenient" degree mode** is not offered in the interface.

## 3. Still open: design

- [ ] **Motion has still not been watched by a person.** Scripted checks pass and one captured frame shows rows mid-glide during a re-rank, but nobody has judged the feel, and the green sweep on Keep was not visible in the frame I captured. Open the app and try: change the score mix, open a resume, press Keep.
- [ ] **Sylph rules deliberately not taken:** "no page transitions" (short slides were kept because they were asked for) and the green-wash rules beyond "kept".
- [ ] **Area tiles are now ink, not coloured.** Sylph keeps structure in ink. Colour is spent on the two score parts and on "kept". Revisit if it reads as too plain.
- [ ] **The design-system artifacts are out of date.** Neither "Resume Matcher Design System" nor the Geometric import describes what the app now uses. Write one that records the Sylph-derived tokens and this app's own pieces (score colours, run strip, evidence list).
- [ ] **The mock artifact still has the old look.**
- [ ] **Only checked in Edge and Chrome.** Not yet looked at in Firefox.
- [ ] **Light theme only.** Sylph has a dark theme; not adapted.
- [ ] **Accessibility pass.** Keyboard order, labels and contrast not audited as a whole.
- [ ] **Narrow layout** stacks correctly but the resume sits far below the list.
- [ ] **Resume text is flat.** The stored text is lower case with few line breaks. The Evidence view works around it; Full text is a plain block.

## 4. Decisions still open

- [ ] **Who presents, and how?** Assumed: a teammate demos live. How each rubric line maps to the app is the table in `DEMO.md`.
- [ ] **Default mix.** The app uses 25% exact / 75% meaning; the repo's command line defaults to 50/50.
- [ ] **Where the app lives.** It sits in `Resume-matcher/app/`, committed on branch `ui-frontend`. Whether it joins Kyle's main line is still to agree with him.
- [ ] **"Copy as text" format.**

## 5. Setup and housekeeping

- [ ] **Embeddings are tied to a data fingerprint.** Kyle's embedding files were copied into `Resume-matcher/data/embeddings/` under the names this machine's cleaned data expects. If the cleaned data is rebuilt, the names change and the files must be copied in again. Never run the cleaning or build scripts casually.
- [x] **Scripted walk-through.** 119 checks through headless Chrome or Edge, in `app/tests/drive.js`, and 47 screenshots from `app/tests/shots.js`. The commands are in `HANDOFF.md`.
- [x] **Mock build step.** `node build.js` inside `prototype/`.


## 1c. Done on 2026-12-06, density and colour pass

- Colour is back to the first prototype's scheme (grey paper, ink, blue #3b82f6 for accent and exact terms, orange #db5a00 for meaning). No Sylph green; a plain green marks kept only. Sylph still supplies type, the slanted control, tables, radii and motion.
- Every page shows one default view with the rest one click away (Adjust, Kind of work, Read the rest, Show the numbers, N not found, the five steps on How it ranks). Visible words at 1500 px fell by roughly half on most pages; counts are in the scratch folder of that session only.
- The resume page is now side by side: what the project asks for (first sentence, kinds of work, its terms with the ones found picked out) beside what this resume has (where the terms fall, one excerpt for the picked term). One split bar shows both score parts on one scale.
- Removed: the score spread chart, the per-row term lines, keyboard hint row, table headers on Projects and Shortlist, the kinds-of-work icon column, the full-text jump list. Older lines above that mention these are stale.
- Critique points not taken: collapsing the five steps to one sentence (the demo is graded on showing the steps), hiding the example uses on New match, disabling Rank resumes for text that would be stopped (running it is how the gate is shown), capping the full text.
- 43 scripted checks pass (_scratch/ui-walkthrough/drive.js). Still unjudged by a person: motion, and rendering in Firefox.
- Resume page layout is undecided: the app carries three to compare (Side by side, Matches first, Read the resume) behind a "Resume layout" switch above the resume card. When Ben picks one, remove the switch and the other two (S.prefs.layout in app/static/app.js).
- The kinds of work a project asks for now sit under its title as a "Looking for" row, whichever resume layout is used.
- The resume page now opens with "Why it ranked Nth of 781": eligible (degree gate), meaning (rank on meaning alone, contribution), exact terms (terms found, the heaviest three, rank on exact terms alone, contribution).
- Checked against the slides (2026-12-06). Mismatches to settle with the team: the slide says scores are normalised as score / max, but HybridRetrievalModel uses min-max for cosine (BM25 is from zero); the slide's "39 of 40 degree matches correct" is not in the app; New match offers uses beyond the slides' SCI-students-to-Pitt-NIH-research use case.
- Hosting on a public page is undecided: the real resume text may not be published (TECHNICAL_REFERENCE). A public build would have to withhold or mask resume text, or sit behind a login.

## 1d. Done on 2026-12-07, on Ben's Mac

- Paste a resume: read, gated, encoded and placed in every project's list, then opened inside one. Details in `HANDOFF.md`. 47 scripted checks pass.
- Demo flow written and walked: `DEMO.md`.
- The language model encodes text differently on Apple silicon; the app now measures this at start-up and says so on New match. See `HANDOFF.md`, "Encoder and processor".
- [x] Ben has not yet looked at the paste-a-resume pages. He has now (2026-12-08): they are part of the draft he chose, rebuilt as "Add a resume or project" and "Yours".
- [ ] A pasted resume keeps the person's name. Decide whether that matters behind a password.
- [x] `app/tests/` fills with browser profiles (`edgeprof*`) and screenshots when the tests run. `Dockerfile.dockerignore` now keeps the folder out of the image.
- [ ] The earlier check line "pasted copy, meaning only, same top 5: False" still prints False with a 0.99 encoder. It was already listed above as "live encoding is close, not identical".

## 6. From the walk in Chrome, 2026-12-07

Walked every page at 1440 wide and at 1280 by 720 (a projector), resume text masked.

Fixed during the walk:

- [x] The heaviest matched terms showed no excerpt. Where two terms start at the same word ("data" and "data quality"), the shorter one took the place and the longer got "Matched after tool names were normalised". The longer now wins.
- [x] "What gets read" on the resume side of New match broke into one word per line.
- [x] Switching sides on New match while a reading was on its way raised a script error.

To improve, most useful for the demo first. All built the same day as a first full draft and looked at in Chrome at 1280 by 720; Ben has not yet seen them.

- [x] **The project page does not fit a projector.** At 1280 by 720 the title, "Looking for" row and five steps took 312 px and the open resume got 265 px. The header now shrinks to the title and the five steps while a resume is open (123 px).
- [x] **"Terms to look for" opens with noise.** Was alphabetical; now the rarest terms lead (ENACT: clinical decision making, individual patient, lifestyle factors, natural language processing).
- [x] **Ranked rows cannot be told apart.** Each row has a second line with its three heaviest matched terms.
- [x] **A change of mix leaves no trail.** Rows say "was 3rd" or "new to the top 5" after a change, and the settings row gives the mix's nDCG@5.
- [x] **Two switches both begin "Side by side".** Side by side kept; the layout switch is deleted. The evidence switch now reads "Matched terms" and "Full text".
- [x] **Where a pasted resume would rank:** rows say which terms are shared and show the grant number; the cut-off and the timing are gone; "What was read from it" reopens the reading and the text. Still open: the page uses about two thirds of a wide window.
- [x] **Projects opens as a flat list of 1,116 titles.** One sentence says what the app does, and three "Start here" tiles open the hand-graded projects (shown until a project has been opened or kept).
- [x] **Adjust sits apart from the steps it changes.** The Degree gate and Blend steps open their own setting.
- [x] The sidebar marks "Projects" while a pasted resume is open inside a project.

New ideas, built as the same draft:

- [x] **Show the hand grades.** Each row of a graded project shows 3, 1 or 0 and the list shows its nDCG@5, updating with the mix. Needs `app/cache/grades.json`.
- [x] **Explain the meaning score.** Built by passage (about 45 words) rather than by sentence: the three closest passages, each with its cosine, and a note that the score itself reads the whole resume.
- [x] **Three rankers side by side.** `#/p/<id>/compare`, top 8 of each, lines joining the same resume.
- **Presenter mode.** Built (`?demo`, arrow keys stepping through 17 steps), then removed the same day: Ben found it odd and the demo is given in the ordinary view.
- [x] **A skyline for a pasted resume.** Its rank in every list as one drawing, best first, with a line naming the institutes where it places most often. Not grouped by institute.
- [x] **"What would move it up."** Shown when a pasted resume is open inside a project.
- [x] **Compare two resumes.** "Compare with 2nd" on an open resume; `#/p/<id>/r/<a>/vs/<b>`.

## 7. The cut-down interface, 2026-12-08

Ben chose the sparest of three drafts; three inspectors walked it, and their findings became the cut list in `design-pass/CUTS-C.md`, built in four rounds and merged as `f9fad3b`. What changed is summarised in `HANDOFF.md`, "State of the work"; the demo in `DEMO.md` is rewritten for it. 119 scripted checks pass and the rankings still equal Kyle's model.

Follow-ups, none of them fixed:

- [ ] **The first ranking after a restart takes about 12 seconds.** Later ones are quick. For a demo, open a project once beforehand.
- [ ] **A lost holder token strands its items.** A resume or project added under a token the browser later loses (cleared site data, a private window closed) stays in server memory until the restart, and nobody can remove it.
- [x] **Closest passages were slow or never arrived on the hosted site** (Ben, 2026-12-08). Cause: about 15 processor-seconds of encoding per resume on one shared processor, under the engine's lock. Fixed for stored resumes by making the vectors ahead (`app/build_pieces.py`, `app/cache/pieces.*`). A pasted resume's passages are still encoded live, but no longer under the engine's lock (`Engine.pieces_lock`), so other requests are answered meanwhile; on the hosted site they still take some seconds the first time.
- [x] **Fixed 2026-12-09 (`as_stored` in `engine.py`):** an added resume's text is put on one line, with typewriter quotes and dashes, before its whole-resume vector is made, because that is the shape of the stored resumes (two line breaks in the median one, none with a curly apostrophe in a sample of 50). The same resume now ranks the same as .txt, .docx, .pdf or pasted. Added resumes place lower than before, since the lift a neat layout gave is gone: the example student went from "top 5 in 21 and top 20 in 86" to "top 5 in 9 and top 20 in 33" on this Mac. The measurements that led to it follow.
- [x] **The same added resume ranked differently by layout alone** (found on the hosted site, 2026-12-09: one invented resume read "top 20 in 73" as .docx and "top 20 in 51" as a PDF, with the same 141 words). Measured here on yearly listings, same words each time: as written with blank lines between sections, first in 5, top 5 in 39, top 20 in 146; no blank lines, 5 / 41 / 135; wrapped at 95 characters as a PDF reads back, 4 / 36 / 120; all on one line, 1 / 19 / 66; a curly apostrophe in place of a straight one, 3 / 33 / 124. The exact-terms score does not move; the meaning score does (0.608 to 0.561 on ENACT). `clean_resume` keeps line breaks, and the stored resumes are mostly flat, so a neatly laid out resume may be getting a lift the stored ones do not. Rejoining a PDF's wrapped lines was tried first and made the gap no smaller.
- [ ] From the same walk, not changed: the same text added twice is one item (the second file name replaces the first, without saying so); adding a resume that is not ranked makes it the one shown in every project's list; with anything added the first screen is "Yours", not the opening screen; the shortlist does not say which mix its ranks are under; Esc from "Compare with 2nd" goes to the list, not back to the resume.
- [x] **PDF upload.** `pypdf` 7.3.1 is installed in `.venv-x86` (Ben, 2026-12-08) and in `app/Dockerfile`. An invented PDF resume is read and gated; a fake one is refused in plain words. Scanned PDFs hold no text and are not handled. The Windows laptop needs `pip install pypdf` too.
- [x] **The hosted sign-in page fell back to the system font.** Ben agreed to `font-src 'self' data:` in the content policy (`guard_headers`) on 2026-12-08, so the font embedded in the page loads.
- [ ] **`drive.js` fails against a cold server.** Run from the main checkout with a brand-new browser profile, it failed two timing-dependent steps on 2026-12-08, while the same script from the worktree passed 119 of 119 against the same server. The new profile is not the cause: an unchanged copy with a new profile passed 119 of 119 against a server that had been in use. A server started seconds earlier is: the same copy stopped after 34 checks at line 137, where "Show 10" gets the default 8-second wait and the next line reads the eighth row. Most waits in the script are 8 seconds or a fixed pause, which a cold or busy server outlasts. Until they are lengthened, run it against a server that has already ranked something.
