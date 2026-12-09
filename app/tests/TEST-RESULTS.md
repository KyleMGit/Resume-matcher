# Test results, 2026-12-09

What was run against `TEST-PLAN.md` and the code tests on the night of 2026-12-08 to 09, what failed, and what was done about each failure. The agents' full notes, with timings for every case, are in `_scratch/design/live-walk/` on Ben's Mac (not in Git).

## The hosted site, as deployed from `eeaabf0`

Run in Chrome, signed in by Ben, with resume text masked, by an agent working through sections A5 to P while two other agents used the same site.

- **90 cases run: 85 passed (15 with a note), 4 failed, 1 partly run.** Not run: A1 to A4 (signing out would have ended the shared session), N4 (needs a restart), O2 and O3 (the window could not be resized), Q (not deployed).
- **No script errors and nothing refused by the content policy** in 456 requests. Every request answered 200 except the refusals the cases ask for.
- **Speed with three agents on the one processor** (median, slowest): a ranking 42 ms, 376 ms; closest passages 34 ms; an opened resume 41 ms; the find box 34 to 54 ms; adding a resume 1.3 s, 1.9 s; adding a project 0.76 s, 1.24 s. Measured separately with nobody else on it: thirty rankings asked for at the same instant all answered within 1.7 s.

| Case | What failed | What was done |
|---|---|---|
| C7 | `who can help with sleep eeg in children` kept "help" as a search word and listed one unrelated project. | "help" is now a word of asking (`finder.py`); the same question lists the sleep EEG projects. |
| N5 | A three-word resume was added and headed "Its best place is 725th, of 708 projects". | The heading now reads "Outside the top 20 in all 708 projects; its best place is 725th". It is still added; the reading beforehand says it states no degree and no terms. |
| G10 | A resume number that is not in the list sent the visitor to the list without a word. The plan expected a message that was never built. | A note now says no resume with that number is ranked for the project. |
| J2 | The example student reads "top 20 in 81" on the hosted site, where the plan and the demo script said 86. | Not a fault: added text is encoded by the machine that serves it. The plan and `DEMO.md` now give the hosted figure. |

Found outside the plan and fixed: a removed project left its kept resumes on the shortlist; two tabs of one browser overwrote each other's "Yours", shortlist and settings; "How it ranks" scrolled sideways at phone width; a comparison could say one 0.03 outweighs another 0.03; the tab's title was the same on every page; "Resume not found" claimed the resume was "no longer on the server" and gave no way back. Found and left for a decision: see `OPEN-ITEMS.md`, section 7 (the same resume ranking differently by layout alone is the one that matters).

## The new build, on this Mac

Not deployed: a deploy signs everyone out, so it waits for Ben.

- **`app/tests/drive.js`: 138 of 138.** New since the hosted build: the slider (re-ranks while the menu is open; a mix between the measured four is named with "Reset"; back to the default; an opened resume follows a quick drag; the settings stay on one line at 1280), eight pages at 390 wide without sideways scrolling, an opened resume's name on one line at 390, the mix menu at the foot of a phone screen with the list above it, a removed project's shortlist and its old address, a second tab's change taken up, the tab's title.
- **`python -B -m app.check`: clean.** The rankings are still the reference model's.
- **A1 to A4 on a password-protected copy of the new build**, off-screen, with a password made for the test and thrown away: without a sign-in every address and file leads to the sign-in page; a wrong password says "That password is not right." and empties the field; the right one opens the app; "Sign out" returns to the sign-in page and the app's addresses lead back to it. The slider worked under the content policy and the typeface loaded.
- **Chrome, by an agent, against `TEST-PLAN.md` section Q and a second pass of B to N:** see the next section.

## The new build in Chrome

Run by an agent with real clicks and drags against section Q and a second pass of B to N, in a window 1280 by 657, while the code was still being changed under it. The slider re-ranked 0.1 to 0.4 s after each move (0.1 s per arrow key), the menu stayed open, a second tab took up the first's changes without a reload, and a removed project took its kept resume with it and "Undo" brought both back.

| Case | What failed | What was done |
|---|---|---|
| Q6, Q3 | After a fast drag let go inside the menu, the list was at the new mix but the opened resume's rank and score, "Compare with", "Reset" and the year switch stayed at the old one until a reload. The release's redraw was being overtaken by a ranking still on its way from the drag. | The release now waits for that ranking (`settleMix`). Checked with a real mouse drag off-screen, both directions, and by a new check in `drive.js`. |
| K6, N3 | A removed example reopened in full at its old address, with a "Remove" button that did nothing: the server keeps a text while another browser holds the same one, and everyone is offered the same examples. | The browser that removed it now shows "Project removed" or "Resume removed" without asking the server. New check in `drive.js`. |
| C7 | As on the hosted site: the server under test was started before the fix. | Passes on the restarted server: the question lists the same 29 projects as "sleep eeg in children", sleep EEG first. |
| Q4, Q5 | At 1280 wide the settings line wrapped when "Reset" appeared, moving the list 23 px under the pointer. | The line is tighter below 1360 wide and holds one row. New check in `drive.js`. |
| Q12 | "Leads on exact terms by 0.05 … trailing on meaning by 0.04" beside parts that differ by 0.05 and 0.05. | The gaps are given to three places, like the lead they add up to. |
| J5, Q13 | A renamed resume kept its old name in the tab's title and in the "Where … ranks best" link back, until a reload. | Both are renamed at once. |

Left as they are, each noted in `OPEN-ITEMS.md` or here: "Undo" lasts 9 seconds; an added project is headed by its first sentence and cannot be renamed; on an added resume's own page the mix menu closes on release and nothing moves during the drag; a note from one page can stay over the next for its few seconds; a kept resume is kept for one year's listing, not the grant's other year; at "Exact terms only" rows wrap to three lines and five no longer fit at 1280 by 720. K5 (a project from a file) could not be run by either agent, whose tool cannot press "Choose a file"; `drive.js` covers the file drop.

## The clarity pass and the two layout features

Built after a first-time reader's walk and the teammates' reactions; what was done about each item is `app/CLARITY.md`.

- **`app/tests/drive.js`: 152 of 152.** Eight checks were changed because they quoted wording that changed on purpose ("708 ranked projects", "351 of 2,483 resumes ranked", "On shortlist", "Similarity (cosine)", "was below 20th"). Seven are new: the year switch's label and the bars' key; the closed project description on an opened resume; side by side (two columns that scroll apart while the page does not, terms marked in both, the list hidden); Esc back to the resume; the menu folded to 56 wide with named icons; folded after a reload and back; "All projects" clearing an earlier filter.
- **`python -B -m app.check`: clean.**
- **Seen on screen**, off-screen at 1280 by 720, 1680 by 945 and 390 wide, resume text masked: the opened resume with the description closed and open; side by side at both desktop sizes, with the menu wide and folded, and stacked at 390; the folded menu on a project and on "All projects"; the example resume's page with the band's key; the not-ranked project's link followed through the steps; the shortlist row.
- **Found and fixed while looking:** the shortlist's place wrapped onto its own line; a grant with one listing showed a bare year; the test's second window was 800 wide, where the menu does not fold, so the new checks set 1280 by 720.

## The hosted site after the clarity pass (Fly version 11, commit `35b6d83`)

In Chrome, signed in by Ben, resume text masked, window 1728 by 851.

- **The new build is what is served.** ENACT shows "NIH listing", "781 of 2,483 resumes ranked", the bars' key, rows that begin "shares", nDCG@5 0.90, and the same five resumes as on this Mac. The third resume reads "Score 0.87 of 1" with the sum "25% × 0.95 + 75% × 0.84 = 0.87"; its project description opens in place; side by side shows two columns that scroll apart (32 marks in the description, 35 in the resume) while the page does not scroll; the menu folds to 56 wide and comes back; Esc returns to the resume; the comparison says "On this one project meaning alone scores higher; averaged over every listing the mix does, 0.72 to 0.68."
- **The example student** was added in 2.4 seconds and is headed "First in 1 project, top 5 in 10 and top 20 in 39, of 708 projects" (this Mac: 9 and 33). Removed afterwards.
- **A room adding at once.** Invented resumes, each from its own holder, added in the same instant while four loops asked for rankings; all removed afterwards and the counts returned to 2,483 and 781, with no errors.

| Added at once | All done in | Median wait | Longest wait | Rankings meanwhile: median, 9 in 10, slowest |
|---|---|---|---|---|
| 10 | 22.5 s | 14.2 s | 22.5 s | 1.15 s, 1.69 s, 2.61 s |
| 25 | 56.1 s | 29.9 s | 56.1 s | 1.22 s, 1.74 s, 2.29 s |

  With nothing else going on a ranking takes 0.07 to 0.2 seconds. The machine encodes one added resume at a time, about 2.2 seconds each, so the last of 25 waits about a minute; nobody's list stalls, but lists are about a second slower while the queue drains. A wait near 60 seconds is close to where a hosting proxy may give up on a request, so more than about 25 adding in the same instant is untested and may fail for the last few.

- **A second pass the same day agreed.** All ten cases of plan section S, R5 and the demo's beat 5 pass on the hosted site (the example project is added in 1.2 seconds with the student 1st, marked "Yours"; "Exact terms only" re-ranks in 0.5 seconds). Ten added at once again: all in after 25.3 seconds, rankings meanwhile a median 1.55 seconds and at worst 3.6, no failures; one resume added alone takes 3.0 seconds.

## Not tested

- The clarity pass and the two layout features by a person or agent other than the builder.
- The new build on the hosted machine, and a real phone (phone widths, and a finger dragging the slider, were checked in a desktop browser made to act as one).
- The fixes in the second table were checked by the code tests and off-screen, not by a second agent run in Chrome.
- The first ranking after the hosted site restarts.
- Firefox and Safari; Ben's Windows laptop.
