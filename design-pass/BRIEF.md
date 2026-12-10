# Resume Matcher: interface design pass

A brief for three Claude Opus 5.5 agents, each building its own draft of the same app, then reviewing one another. A lead session launches you, reads your reports and sends each round's instruction. The lead's message tells you which builder you are (A, B or C) and which round to do.

## Why this exists

Resume Matcher is a class project (INFSCI 2140, University of Pittsburgh). It ranks 2,483 resumes against 2,242 Pitt NIH research projects in five steps and shows why each resume ranked where it did. It is shown live to an instructor and classmates on a projector, and classmates sign in to a hosted copy to try it.

Ben, who owns the interface, has looked at the current one and said, in his words:

- "the UI still looks pretty horrid"
- "I really dislike the navigation for projects"
- "I also don't see where I can upload my own stuff and see it impact the data set"

Three times before, Ben has rejected pages that agent reviewers had passed. Reviewers can judge whether a screen works; they cannot judge his taste. So this pass produces three different full drafts for him to choose from, and your reviews of each other are about whether a draft works for a person using it, backed by what a screenshot shows.

## The task

Build a full-length draft of the whole app in the direction assigned to you: every screen, working against the real server, not a mock-up of one page. The current look is rejected, so do not keep a piece of it by default; keep what you can argue for and replace the rest. A draft is judged on three things, in this order:

1. **Finding and moving between projects.** 1,116 computational projects (and 1,126 stopped at the first gate) are today one flat paged list of titles with a search box. A person should be able to get to a project they have in mind, browse ones they do not know, and get back to where they were, without losing their place.
2. **Bringing your own.** A person can upload a file (.pdf, .docx, .txt) or paste text, for a resume or for a project description, from a place they can see on every screen. Then they can see what it did to the data:
   - an uploaded resume is listed somewhere persistent as theirs, shows where it would rank across projects, and appears at its true rank, marked as theirs, in a project's ranked list when they open that project;
   - an uploaded project appears in the project navigation marked as theirs and opens like any other, with its ranked resumes;
   - both survive a page reload, can be removed, and the page says plainly when the server has restarted and no longer holds them.
3. **The rest of the app reads as one designed thing** at 1440 by 900 (a laptop) and 1280 by 720 (the projector), and does not fall apart at 820 wide.

Everything the app does today stays reachable: the five-step strip and its two settings (degree gate, score mix), the ranked list with hand grades and nDCG@5, "why it ranked" with the three parts, closest passages, matched terms and full text, comparing two resumes, comparing the three rankers, the shortlist, the paste-a-project and paste-a-resume flows with their live reading, the page placing a resume in every project's list, "How it ranks", and the hosted sign-in page. You may move, merge, rename or restyle any of it.

### The three directions

They differ where Ben's complaint is sharpest, the way into projects. If yours turns out wrong once you are building, say why in your report and build what you think is right; do not drift toward another builder's.

- **A, the finder.** One screen for narrowing: type, and filter by facets with counts (NIH institute, department, kind of computing work, hand-graded, yours), results changing as you go, dense sortable rows, arrow keys and Enter. Opening a project and coming back keeps the query and position.
- **B, the two-pane browser.** Like a mail client or file browser: a navigation column you browse by structure (institute, then department, then project, with counts) and the project with its ranked resumes beside it, so choosing a project never replaces the list you chose it from.
- **C, start from yours.** The first screen is about what the person brings: drop a resume or a project description there and the app is built around the result. What is theirs stays one step away everywhere. Projects are reached by a jump box (a key press from anywhere), recents and what their own items rank well for; browsing the whole set is secondary.

### What you have to work with

- Read `app/HANDOFF.md` in your worktree first. The interface is `app/static/index.html`, `app/static/app.js` (one file, plain JavaScript, no build step) and `app/static/app.css`, served by `app/server.py` from `app/engine.py`.
- Routes for bringing your own already exist. `POST /api/extract` `{name, data}` (data is the file in base64) returns `{text, kind, words}`; .docx and .txt work, and PDF answers with a message saying this copy cannot read PDFs yet, which the interface should show as it is. `POST /api/resume-read` and `/api/read` give the live reading of a resume or description; `/api/resume-add` and `/api/match` keep one in the server's memory and return its id; `/api/fit?id=` places a resume in every project's list; `/api/rank?id=&extra=` ranks one held resume inside a project's list; `/api/mine?ids=` says which ids the server still holds; `/api/resume-remove` and `/api/match-remove` drop one. The engine ranks one held resume at a time, so if a person holds several, the interface decides which is active and says so. A hosted server shares its pasted projects among everyone signed in, so show a person only the ones their own browser added.
- Invented files to upload: `app/tests/fixtures/invented-resume.docx`, `invented-resume.txt`, `invented-project.txt`.
- Two projects to use throughout, so the three drafts can be compared screen for screen: ENACT, id `5U24TR004111-04` (hand-graded), and resume `26585242`, which ranks 3rd in it at the default settings.
- A list of interface habits to avoid is at `/Users/benfaib/Class/Information Retrieval/Project/Resume-matcher/_scratch/design/llm-ui-smells.md`; Ben asked that you read it. Its test for any element: does it help the person understand what the tool does, where they are, or what to do next? If not, cut it. The habits it names, plus two from Anthropic's guide: small uppercase or monospace labels above headings; numbered section labels; badges and status dots for states that are normal; indigo or violet buttons, diagonal gradients, blurred colour blobs, glass blur; a bordered rounded card around everything, cards inside cards, a grid of identical cards; emoji; marketing verbs and slogans; copy that explains the software's own workings or timings instead of the person's task; a hint that repeats its button; a disabled button labelled with an instruction; and the over-correction of cream paper, an editorial serif, terracotta or sage accents, italic accent words and pill-shaped buttons. After your first full set of screenshots, name the look you fell into instead and decide whether it is earned.
- Ben's `unslop`, `design-taste-frontend` and `web-interface-guidelines` skills are available to you if you want them.

## What done means, for a build or a revision

Ben's rule for this pass: **no visual work is reported as complete, and no revision as made, without a screenshot taken after the last change and looked at by the agent reporting it.** A sentence about how a screen looks counts only with the path of the screenshot that shows it.

Capture with headless Chrome over the DevTools protocol, the way `app/tests/shots.js` does, always with `?redact` on the address, and open each image with the Read tool. A round's screens go in `review/shots/r<round>/` in your worktree, named as below with the width appended (`03-project-1280.png`):

| Name | State | Sizes |
|---|---|---|
| `01-home` | First screen, fresh browser (empty local storage) | 1440×900, 1280×720 |
| `02-find` | Part-way through finding ENACT by your navigation | 1440×900 |
| `03-project` | ENACT open, default settings | 1440×900, 1280×720, 820×1100 |
| `04-resume` | Resume `26585242` open inside ENACT | 1440×900, 1280×720 |
| `05-mix` | ENACT with the score mix set to exact terms only | 1440×900 |
| `06-add-resume` | The invented .docx chosen, read, not yet added | 1440×900 |
| `07-placed` | What the person sees once it is added | 1440×900 |
| `08-in-list` | That resume inside a project's ranked list, marked as theirs | 1440×900 |
| `09-add-project` | The invented project added, its ranked list open | 1440×900 |
| `10-yours` | Where their resume and project are listed, and the project in the navigation | 1440×900 |
| `11-how` | How it ranks | 1440×900 |
| `12-shortlist` | Shortlist with two resumes kept | 1440×900 |
| `13-rankers` | The three rankers compared for ENACT | 1440×900 |

A build round is done when all of these hold:

- every screen in the table has been captured after your last code change and you have looked at each one;
- `review/round-<n>.md` lists each screen with its path, one line on what it shows, and what in it is still wrong by your own eye (say so plainly; a draft with named faults is more use than one called finished);
- `"/Users/benfaib/Class/Information Retrieval/Project/Resume-matcher/.venv-x86/bin/python" -B -m app.check` passes (rankings identical to the reference model), and `app/tests/drive.js`, updated to your markup so it still checks the same behaviours plus upload, passes against your server with no script errors;
- your work is committed on your branch and your server is left running on your port.

## The review rounds

The lead sends these after the builds. Each of you reviews one other draft and is reviewed by one other.

- **Review.** Use the other draft as a person would, on its own server, and take your own screenshots of it into your worktree; do not review from its author's screenshots or from its code. Try to do the three things it is judged on, in order. Write findings to `/Users/benfaib/Class/Information Retrieval/Project/Resume-matcher/_scratch/design/findings/<author>-by-<you>.md`: each with an id, the screen, your screenshot's path, what a person runs into, and what you would do. Report everything you find, small or uncertain included, with a severity and your confidence beside each so they can be ranked afterwards; do not filter. Add what the draft does better than yours.
- **Revise.** For every finding against your draft, either fix it and add the path of a screenshot taken after the fix, or decline it with a reason, in the same file under the finding. Nothing is left unanswered.
- **Re-check.** The reviewer captures the screen again and marks each finding closed or still open. Only the reviewer closes a finding, and only against a fresh screenshot of their own. Open findings go back to the author.

## Boundaries

- Work only inside your own worktree, on your own branch. Another builder's worktree is read-only to you. Do not push, merge, or change another branch.
- Do not change how anything is scored: `Engine._blend`, `_lexical`, `_semantic`, `_extra_bm25`, `_extra_cosine`, the gates, and everything under `src/`, `scripts/` and `data/`. You may add to `app/engine.py` and `app/server.py` what navigation or listing needs (facet counts, for instance). Leave the sign-in, session, host and origin checks in `app/server.py` as they are.
- Leave `app/Dockerfile`, `fly.toml` and the notes (`HANDOFF.md`, `DEMO.md`, `OPEN-ITEMS.md`, `DEPLOY.md`) alone; the lead updates those once a draft is chosen.
- Install nothing, and load nothing from another site: no web fonts, icon sets, scripts or images by URL. Everything is served from `app/static`.
- Resume text is scrubbed, not anonymous. Do not open files under `data/`, and do not print the text of a stored resume from an API response into your own output; look at resumes only in `?redact` screenshots, and use the invented fixtures as input. NIH project text is public.
- Other people's work is running on this machine. Start your server and your headless browser on the ports the lead gives you, write each process id to a file in `review/` when you start it, and stop only those ids, by number. Never stop processes by name or pattern. Headless only: open no window on Ben's screen.
- Do the work yourself; do not hand parts to subagents.
- If you think something outside these boundaries has to change, say so in your report in a sentence and carry on with what you can do inside them.

## Your report, and when a round ends

Your final message of a round goes to the lead and ends your turn; nothing else you write is read until then. End a round only when its definition of done is met, or when something outside the boundaries above stops you and you have said exactly what. A progress summary, a plan for what you would do next, or an offer to continue is not an ending: if work on the round is still owed, do it.

Lead with the outcome in one sentence. Then: what you built or found, in a few plain sentences; the path of your round file or findings file; the faults you know are still there; and anything in this brief you disagreed with. Keep notes and files to what they need, with no summary sections repeating each other.
