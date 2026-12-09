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

## The new build, on this Mac (`63a9611`)

Not deployed: a deploy signs everyone out, so it waits for Ben.

- **`app/tests/drive.js`: 137 of 137.** New since the hosted build: the slider (re-ranks while the menu is open; a mix between the measured four is named with "Reset"; back to the default; an opened resume follows a quick drag; the settings stay on one line at 1280), eight pages at 390 wide without sideways scrolling, an opened resume's name on one line at 390, the mix menu at the foot of a phone screen with the list above it, a removed project's shortlist, a second tab's change taken up, the tab's title.
- **`python -B -m app.check`: clean.** The rankings are still the reference model's.
- **A1 to A4 on a password-protected copy of the new build**, off-screen, with a password made for the test and thrown away: without a sign-in every address and file leads to the sign-in page; a wrong password says "That password is not right." and empties the field; the right one opens the app; "Sign out" returns to the sign-in page and the app's addresses lead back to it. The slider worked under the content policy and the typeface loaded.
- **Chrome, by an agent, against `TEST-PLAN.md` section Q and a second pass of B to N:** see the next section.

## The new build in Chrome

(Filled in when the run ends.)

## Not tested

- The new build on the hosted machine, and a real phone or a finger on the slider (phone widths were checked in a desktop browser made to act as one).
- The first ranking after the hosted site restarts.
- Firefox and Safari; Ben's Windows laptop.
