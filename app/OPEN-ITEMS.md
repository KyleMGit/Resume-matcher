# Resume Matcher UI: open items

Working list for the UI built on top of Kyle's Resume-matcher repo. Tick items off as they land; add new ones under the section they belong to.

**The app:** `Resume-matcher/app/`. Start it from `Resume-matcher/` with `.venv\Scripts\python.exe -B -m app.server`, then open http://127.0.0.1:8765/. It uses the real rankers and real resume text and runs on this machine only.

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
- [ ] **Why "meaning" ranked a resume is not shown.** Blue highlights explain the exact-term score; nothing explains the amber share. Needs sentence-level similarity, which the repo does not compute.
- [ ] **Generic NIH terms.** Terms such as "affect", "data" and "work" count as matches. This is how the repo scores; say so in the demo or raise it with Kyle.
- [ ] **Row headings.** Rows are headed by what the degree gate read ("Bachelor's in engineering", "No degree found"). The dataset's category ("finance", "chef") is shown only inside the resume, labelled as coming from the source dataset.
- [ ] **"Lenient" degree mode** is not offered in the interface.

## 3. Still open: design

- [ ] **Motion has still not been watched by a person.** Scripted checks pass and one captured frame shows rows mid-glide during a re-rank, but nobody has judged the feel, and the green sweep on Keep was not visible in the frame I captured. Open the app and try: change the score mix, open a resume, press Keep.
- [ ] **Sylph rules deliberately not taken:** "no page transitions" (short slides were kept because they were asked for) and the green-wash rules beyond "kept".
- [ ] **Area tiles are now ink, not coloured.** Sylph keeps structure in ink. Colour is spent on the two score parts and on "kept". Revisit if it reads as too plain.
- [ ] **The design-system artifacts are out of date.** Neither "Resume Matcher Design System" nor the Geometric import describes what the app now uses. Write one that records the Sylph-derived tokens and this app's own pieces (score colours, run strip, evidence list).
- [ ] **The mock artifact still has the old look.**
- [ ] **Only checked in Edge.** Not yet looked at in Firefox (table corners, the slanted control).
- [ ] **Light theme only.** Sylph has a dark theme; not adapted.
- [ ] **Accessibility pass.** Keyboard order, labels and contrast not audited as a whole.
- [ ] **Narrow layout** stacks correctly but the resume sits far below the list.
- [ ] **Resume text is flat.** The stored text is lower case with few line breaks. The Evidence view works around it; Full text is a plain block.

## 4. Decisions still open

- [ ] **Who presents, and how?** Assumed: a teammate demos live. The demo rubric maps to the app as: use case (Projects, New match), inputs to outputs (project page), steps (the five-step strip with live counts), modules (How it ranks names each file), evaluation (How it ranks).
- [ ] **Default mix.** The app uses 25% exact / 75% meaning; the repo's command line defaults to 50/50.
- [ ] **Where the app lives.** It sits in `Resume-matcher/app/` on local branch `ui-frontend`. Nothing is committed or pushed. Agree with Kyle.
- [ ] **"Copy as text" format.**

## 5. Setup and housekeeping

- [ ] **Embeddings are tied to a data fingerprint.** Kyle's embedding files were copied into `Resume-matcher/data/embeddings/` under the names this machine's cleaned data expects. If the cleaned data is rebuilt, the names change and the files must be copied in again. Never run the cleaning or build scripts casually.
- [ ] **Scripted walk-through.** 36 checks through headless Edge, in `Resume-matcher/_scratch/ui-walkthrough/drive.js` (run with `node drive.js` while the server is freshly started). Screenshots are in a temporary folder that a reboot can clear.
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
- [ ] Ben has not yet looked at the paste-a-resume pages. They are a first full draft.
- [ ] A pasted resume keeps the person's name. Decide whether that matters behind a password.
- [x] `app/tests/` fills with browser profiles (`edgeprof*`) and screenshots when the tests run. `Dockerfile.dockerignore` now keeps the folder out of the image.
- [ ] The earlier check line "pasted copy, meaning only, same top 5: False" still prints False with a 0.99 encoder. It was already listed above as "live encoding is close, not identical".

## 6. From the walk in Chrome, 2026-12-07

Walked every page at 1440 wide and at 1280 by 720 (a projector), resume text masked.

Fixed during the walk:

- [x] The heaviest matched terms showed no excerpt. Where two terms start at the same word ("data" and "data quality"), the shorter one took the place and the longer got "Matched after tool names were normalised". The longer now wins.
- [x] "What gets read" on the resume side of New match broke into one word per line.
- [x] Switching sides on New match while a reading was on its way raised a script error.

To improve, most useful for the demo first:

- [ ] **The project page does not fit a projector.** At 1280 by 720 the title, "Looking for" row and five steps take 312 px and the open resume gets 265 px, so "Why it ranked" is never seen whole. Shrink the header to one line while a resume is open, or let the whole page scroll.
- [ ] **"Terms to look for" opens with noise.** The list is alphabetical, so ENACT shows address, adopted, agreement, american. Order by weight so informatics, data quality and health records lead.
- [ ] **Ranked rows cannot be told apart.** Two rows read "Bachelor's in computer science an…" with 0.88 and 0.87 and near-identical bars. Add a second line with the two or three heaviest matched terms.
- [ ] **A change of mix leaves no trail.** Rows reorder but nothing says who moved. Mark each row "was 4th" after a change, and show the mix's nDCG@5 beside the control.
- [ ] **Two switches both begin "Side by side"** (resume layout, and evidence view), one above the other. Settle the layout and delete its switch.
- [ ] **Where a pasted resume would rank:** rows do not say why (the heaviest shared terms are already returned); two different grants share one title; "Passes computin…" is cut off; "473 ms to encode" is a timing, not a fact about meaning; the pasted text and what the gate read cannot be reopened; half the width is empty.
- [ ] **Projects opens as a flat list of 1,116 titles.** No sentence says what the app does and nothing suggests where to start. Add three "start here" tiles (the hand-graded projects).
- [ ] **Adjust sits apart from the steps it changes.** Let step 2 and step 5 open their own setting.
- [ ] The sidebar marks "Projects" while a pasted resume is open inside a project.

New ideas, not built:

- [ ] **Show the hand grades.** On the three graded projects, mark each row 3, 1 or 0 and show this list's nDCG@5, updating as the mix changes. The evaluation becomes something the audience watches. 175 grades exist; grades are not resume text.
- [ ] **Explain the meaning score.** Encode the resume sentence by sentence and mark in orange the three closest to the project. Most of the score has no evidence on screen today.
- [ ] **Three rankers side by side.** Exact, meaning and blend as three columns for one project, with a line joining each resume across them.
- [ ] **Presenter mode.** A `?demo` address that steps through the six beats of `DEMO.md` with the arrow keys, with larger type and no sidebar.
- [ ] **A skyline for a pasted resume.** One strip of 1,116 marks, its rank in every project's list, grouped by NIH institute.
- [ ] **"What would move it up."** For a pasted resume, the project's heaviest terms it lacks (already computed).
- [ ] **Compare two resumes** for one project, to show why 3rd beats 4th.
