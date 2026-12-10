# Clarity pass, 2026-12-09

A first-time reader walked the whole site and listed 33 places a newcomer could be confused, with the teammates' four reactions. This is what is done about each. "Changed" means in the code as of this pass, seen on screen in an off-screen browser at 1280, 1680 and phone width with resume text masked, and covered by `app/tests/drive.js` (152 checks pass) and `TEST-PLAN.md` section S; "left" gives the reason. The walk itself, with the words on screen for every item, is `_scratch/design/live-walk/5-clarity.md` on Ben's Mac.

## The teammates' four reactions

| Reaction | What is done |
|---|---|
| "What does the 2025/2026 here mean?" | Changed. The switch is labelled "NIH listing", each chip says in a tooltip that NIH lists a grant once per fiscal year and each listing is ranked on its own, and two supplements of one year are numbered. A grant with one listing reads "NIH listing 2025". |
| The abstract is gone while a resume is open. | Changed. An opened resume's panel starts with a closed "Project description" line that opens in place (the whole abstract, scrolling within itself when long) and stays open for the next resume. |
| "The leftmost menu could collapse." | Changed. A button at the top of the menu folds it to a strip of icons 56 wide, each named on hover; the choice is remembered. Below 900 wide the menu is already a bar across the top and does not fold. |
| "The Description and one full resume up at the same time." | Changed. "Side by side with the resume" on an opened resume (`#/p/<project>/r/<resume>/side`) gives the list's room to two columns, the whole description and the whole resume, that scroll on their own. The terms the resume shares with the project are marked in both, wherever the words occur; where none occurs in the abstract the page says so. Esc or "Why it ranked here" goes back. On a phone the two are stacked. |

## The 33 issues

| # | Issue | What is done |
|---|---|---|
| 1 | Project counts disagree (708, 729, 1,116 of 2,242). | Changed. "How it ranks" says "1,116 of 2,242 NIH listings pass" and that those are 708 of 1,437 grants; "All projects" is headed "708 ranked projects" with the 729 named under it. |
| 2 | The two caveats are buried. | Changed. The first screen and "How it ranks" say the resumes are a public set of job seekers' resumes, not Pitt students; a project's term list is headed "Terms NIH assigned to it". |
| 3 | More matched terms can score less. | Changed. The exact-terms line gives the resume's place on exact terms alone and says rare terms count for more. |
| 4 | The "Best" mix loses to "Meaning only" on ENACT. | Changed. Where another column beats the mix on one project, the comparison says so and gives the average over all listings. |
| 5 | A resume's rank in the project list differs from the project's page. | No change needed. Checked with the example resume: ENACT's row reads "56th" and opens the 2026 listing, where the page says 56th; the year switch shows both ("2025 64th", "2026 56th"). The walk reached the 2025 listing another way. |
| 6 | Leaving out "no degree stated" reorders the rest. | Changed. The menu says why: rarity and scaling are worked out on the resumes that remain. |
| 7 | "781 resumes ranked" of what; "Left out 351" reads backwards. | Changed. "781 of 2,483 resumes ranked"; the choices read "Included: 781 ranked" and "Left out: 351 ranked". |
| 8 | The score bars have no visible key; the slider's colours sit opposite its labels. | Changed. A key sits above every list; the slider's ends carry their colour, and the four mixes under it run in the slider's order. |
| 9 | The three words under each row have no label. | Changed. They read "shares …". |
| 10 | Scores have no scale; precision varies. | Changed. "Score 0.88 of 1"; the comparison gives every figure to three places. |
| 11 | Two words for one thing. | Partly. "Keep" is "Shortlist" everywhere; "Cosine" is "Similarity (cosine)"; the evaluation says which grades it means (an AI judge's, or the hand grades). Left: "project" against "project description", and an added project being headed by its first sentence (it needs a rename control; next round). |
| 12 | Ranks with no "of what" (the shortlist's bare "1", "Your rank 105th", the bands). | Partly. A shortlist row's second line starts "3rd of 781 resumes"; the band under an added resume's headline has its key in words. Left: the headline sentence, which the demo quotes. |
| 13 | "new" beside a row after a setting changes. | Changed. "was below 20th". |
| 14 | "Show 10 · 20" hides how many are showing. | Changed. "Showing 5 · Show 10 · 20". |
| 15 | "Closest passages" mixes its signals. | Changed. The note says the passages are the closest in meaning, that the score uses the whole resume, and what the highlights are; each figure is labelled "similarity". |
| 16 | The full-text strip's marks have no key. | Changed. A key under the strip; the section is headed "The resume". |
| 17 | "Show the numbers" uses terms defined elsewhere. | Changed. It ends with the sum ("25% × 0.71 + 75% × 0.93 = 0.88") and says why 778 is not 781 and why length matters. |
| 18 | "What would move it up" reads as keyword advice. | Changed. "Where one of these is true of your work, say so in those words." |
| 19 | Where an added resume goes is not stated. | Changed. The add page says it is held in this browser and in the site's memory until removed or the site restarts, and is not listed for other visitors. |
| 20 | "Recognised terms" from what. | Changed. "Terms it shares with some project". |
| 21 | A not-ranked project gives no route to the reason. | Changed. A link to the nine kinds of computing work, followed for that project. |
| 22 | "Kind of work" counts overlap. | Changed. The menu says a project can name several kinds. |
| 23 | "Institute / Title" has no label. | Changed. "Sort by". |
| 24 | "All projects" reopens the last filter. | Changed. The menu link always opens the ranked projects, unfiltered. |
| 25 | The same title twice in a resume's best matches. | Left. They are two grants; each row already carries its grant number. |
| 26 | The comparison drops a column's nDCG when your resume is in its top five. | Left for the next round; the demo opens the comparison before adding a resume. |
| 27 | "Try the mixes on ENACT" lands on the plain list. | Left. The mixes are tried on the list, with the slider. |
| 28 | Adding a resume shifts every count by one. | Left in the app (it is right); `DEMO.md` says so. |
| 29 | "Recent" shows leftovers. | Left. Present from a fresh private window, as `DEMO.md` says. |
| 30 | The comparison has no grade key; "Best" on what. | Changed. The key is repeated there; "Does it rank well?" says the grades are an AI judge's. |
| 31 | A term twice in one row ("random forest · forest"). | Left. Both are terms of the project that the resume contains; the matcher counts them apart. |
| 32 | The first screen becomes "Yours" once something is added. | Left. "Yours" is the more useful first screen for someone who has added something. |
| 33 | The first screen never says how many resumes there are. | Changed. "…where it ranks among 2,483 resumes for 708 NIH projects". |
