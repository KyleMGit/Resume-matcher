# Test plan: every page and feature, by hand in a browser

Written tests for a person (or an agent driving Chrome) to run against a running site. `drive.js` checks much of this in code on a local server; this plan exists so the same behaviour is confirmed on the hosted site, in a real browser, by reading the screen. Expected labels and numbers are for the default settings with nothing added (five rows, "No degree stated: included", "Score mix: 25% exact, 75% meaning") and the stored data of 2026-12-08.

How to run it: add `?redact` before the `#` of every address so resume text shows as x's. Mark each case Pass, Fail (what happened instead) or Not run (why). A case fails when the expected thing does not appear, when something else breaks on the way, or when the answer takes longer than the time given. Invented files for the upload cases are in `app/tests/fixtures/`; the PDF cases need an invented PDF and a file that only claims to be one (`drive.js` makes the second).

ENACT is `#/p/5U24TR004111-04`. HSV is `#/p/5R01AI030612-29`.

Counts are for a browser with nothing added: each resume added in the same browser raises both numbers in "781 of 2,483 resumes ranked" by one. Tabs of one browser share the settings, the shortlist and "Yours".

## A. Getting in (hosted site only)

| # | Do | Expect |
|---|---|---|
| A1 | Open the site address with no sign-in. | The sign-in page: "Resume Matcher", one line saying what it does, a field labelled "Password", "Sign in". No other page or file is served. Nothing calls the site a demo. |
| A2 | Enter a wrong password. | The same page with a plain message that the password was wrong. The field is empty again. |
| A3 | Enter the right password. | The first screen of the app. |
| A4 | Press "Sign out" at the foot of the rail. | The sign-in page. Going back to any app address returns to the sign-in page. |
| A5 | Once signed in, look at the foot of the rail. | The line "Resume text has contact details removed but is not anonymous. Do not copy or share it." and "Sign out". |

## B. First screen and the rail

| # | Do | Expect |
|---|---|---|
| B1 | Open `#/`. | Within 2 s: a screen that asks for a resume or a project ("Choose a resume", "Choose a project description", each with "or paste"), and a way to find a project. |
| B2 | Read the rail. | "Find a project", "All projects", "How it ranks", "Add a resume or project", a shortlist entry. "Recent" appears only after a project has been opened; "Yours" only after something is added. |
| B3 | Click each rail entry in turn. | Each opens its page, the address changes, and the rail marks where you are. |
| B4 | Use the browser's Back and Forward through four pages. | Each step shows the page that address names, with no blank or stale screen. |
| B5 | Reload on each of: `#/`, `#/projects`, ENACT, an opened resume, `#/how`, `#/shortlist`. | The same page comes back. |

## C. Finding a project

| # | Do | Expect |
|---|---|---|
| C1 | Press `/` anywhere outside a text box. | The find box opens with the cursor in it. Before typing it lists where you have been and the graded projects. |
| C2 | Type `enact`. | "5 projects": ENACT first under "Title and details", three under "Description" each with the sentence that matched, one under "Not ranked: names no computing work". Answer within 1 s. |
| C3 | Press Enter. | ENACT opens. |
| C4 | Type `substance use`. | Projects with that phrase come first. |
| C5 | Type `alzhiemers`. | "No project has “alzhiemers”; showing alzheimers." and a list. |
| C6 | Type `the`. | "Nothing to look for in those words." |
| C7 | Type a question, for example `who can help with sleep eeg in children`. | Filler words are dropped and a sleep EEG project is listed near the top. |
| C8 | Arrow down twice, Enter. | The third listed project opens. |
| C9 | Open the box, press Esc. | It closes and the page behind is unchanged. |

## D. All projects

| # | Do | Expect |
|---|---|---|
| D1 | Open `#/projects`. | "708 ranked projects", with a line under it naming the 729 that are not ranked; grouped by institute, one row per grant. ENACT is one row with no year. |
| D2 | Type `cancer` in the filter. | The list narrows and the count follows. Clearing the filter restores 708. |
| D3 | Open "Kind of work". | Nine kinds of work, and a last entry for the projects that are not ranked (729). |
| D4 | Choose a kind, for example imaging. | The list narrows to that kind (30 for imaging) with a way back to all. |
| D5 | Choose the not-ranked entry. | "729 projects that name no computing work". Opening one shows a page that says it is not ranked and why. |
| D6 | Click any project row. | Its page opens with a ranked list. |

## E. A project and its list (ENACT)

| # | Do | Expect |
|---|---|---|
| E1 | Open ENACT. | Within 3 s (longer only for the first ranking after the server starts): the title, a line with NCATS, Internal Medicine and the grant number, and a year switch "2025 graded by hand" and "2026". |
| E2 | Read the settings line. | "781 of 2,483 resumes ranked", "No degree stated: included", "Score mix: 25% exact, 75% meaning". |
| E3 | Read the list. | Five ranked resumes, each with a degree heading, a two-colour bar, its heaviest terms and a grade dot. Under them "nDCG@5 0.90". The third is "Master's and bachelor's in information science". |
| E4 | Click "How this list was made", then again. | Five lines: the kinds of work named; 781 of 2,483 resumes ranked; 778 share a term and 85 of the project's 114 terms appear in some resume; the closest similarity 0.69; the mix. The second click closes it. |
| E5 | Open "What the ranker reads from this project". | "Terms NIH assigned to it" with 12 shown and "73 more"; the kinds of computing work it names. |
| E6 | Click "Read the rest" under the description. | The whole description. |
| E7 | Click "2026". | The same grant's other listing with its own list and no grade dots or nDCG. "2025" returns. |
| E8 | Use "Show 10" (and the other sizes) under the list. | That many rows; the choice holds on another project and after a reload. |
| E9 | Open HSV. | A ranked list with grade dots and "nDCG@5 0.77". |
| E10 | Open a project that is not graded (any other). | A ranked list with visible bars and no grade dots, no nDCG line. |

## F. Settings

| # | Do | Expect |
|---|---|---|
| F1 | On ENACT open "Score mix". | Four mixes, each with its mean nDCG@5: 0.57, 0.69, 0.72 "best", 0.68. |
| F2 | Choose "Exact terms only". | Within 2 s the rows reorder; each row says where it stood ("was 3rd", "was below 20th"); the settings line names the mix with a way back; nDCG@5 reads 0.65. |
| F3 | Choose "Meaning only". | Reordered again; nDCG@5 0.91. |
| F4 | "Reset". | The default order, nDCG@5 0.90, and the "was" notes are gone. |
| F5 | Open "No degree stated", choose "Left out". | "351 of 2,483 resumes ranked"; nDCG@5 0.89. "Reset" returns to 781. |
| F6 | Change the mix, open another project, reload. | The mix chosen is still in force and still named on the settings line. |
| F7 | Open a setting's menu, press Esc. | The menu closes; nothing changed. |

## G. An opened resume

| # | Do | Expect |
|---|---|---|
| G1 | On ENACT click the third row. | Within 2 s: "Resume 26585242, 3rd of 781", "graded relevant by hand", and "Why it ranked here" with "Score 0.87": "Meaning", "11th closest of 781 to the project description.", +0.63; "Exact terms", "15 of the project's 114 terms.", +0.24. "Closest passages" at 0.51, with 0.46 and 0.46 behind "Show 2 more", within 2 s. The resume text shows as x's, with the project's terms left readable. |
| G2 | Click "Show the numbers". | "2nd of 778 on these"; "Similarity (cosine)" 0.636 scaled to 0.84; BM25 50.03 scaled to 0.95; "Words in the resume (a long one is marked down)" 650; and the sum, "25% × 0.95 + 75% × 0.84 = 0.87". |
| G3 | Click the `data quality` chip. | "Twice in this resume; in 14 resumes overall", and its places are marked in the text. |
| G4 | Show the terms not found. | "99 not found" opens to the list. |
| G5 | Switch to the full text and click a mark on the map. | The text scrolls to that place. |
| G6 | Press arrow down, then arrow up. | The next resume in the list opens, then the one before. |
| G7 | Press `K`, or click "Shortlist". | "Shortlist" becomes "On shortlist"; the rail's shortlist count goes up by one. Again undoes it. |
| G8 | Press Esc. | Back to the list, at the same place. |
| G9 | Open the top resume of three other projects and show the numbers on each. | Closest passages appear within 2 s on every one. |
| G10 | Open `#/p/5U24TR004111-04/r/00000000`. | ENACT's list, with a note at the foot of the screen: "No resume with the number 00000000 is ranked for this project." |

## H. Comparing

| # | Do | Expect |
|---|---|---|
| H1 | With the third resume open, click "Compare with 2nd". | "Why 2nd ranks above 3rd": the two side by side, each with its score parts and terms. |
| H2 | On ENACT click "Compare the three rankers". | "Three rankers, one project": "Exact terms only" 0.65, the score mix 0.90, "Meaning only" 0.91; the top eight of each, with lines joining the same resume; whole degree headings; the view scrolls when the window is short. |
| H3 | Click a resume in the comparison. | It opens at its rank in this project. |
| H4 | Esc or Back from either comparison. | Back where you were. |

## I. Shortlist

| # | Do | Expect |
|---|---|---|
| I1 | Keep resumes from two projects, open the shortlist. | One heading per project, each kept resume with its rank under the settings now in force. |
| I2 | Change the score mix and return to the shortlist. | The ranks shown are the new ones. |
| I3 | Keep a resume from below the top five (show 10 first). | It is listed with its true rank and opens. |
| I4 | Reload. | The shortlist is still there. |
| I5 | Remove each. | The list empties and says so; the rail count returns to zero. |

## J. Adding a resume

| # | Do | Expect |
|---|---|---|
| J1 | "Add a resume or project", "Try an example", "Information science student". | The text fills the box and "What gets read" shows the degree (a master's and bachelor's in computer science and information science) and "Recognised terms", 39. |
| J2 | "Add this resume". | Within 10 s its own page: "First in 1 project, top 5 in 9 and top 20 in 33, of 708 projects" on this Mac (the hosted machine encodes added text itself and can differ by a few; not yet read off the hosted site since the layout fix), a drawing with its key in words of its rank in every project, and "Where it ranks best". It appears under "Yours" in the rail. |
| J3 | Open the first row of "Where it ranks best". | The project opens with "Your resume, 1st of 782", and the list counts it: "782 of 2,484 resumes ranked". |
| J4 | With it open inside a project, show the numbers. | Closest passages appear (some seconds the first time, since they are worked out on request), and other pages still answer meanwhile. "What would move it up" is shown. |
| J5 | Rename it. | The new name shows in the rail, on its page and under "Yours". |
| J6 | Reload. | It is still there, with its name. |
| J7 | "Try an example", "Marketing graduate". | "Degree outside computing", "It can still be added, but it is not ranked at either setting." Adding it gives a page that says it is not ranked for any project. |
| J8 | Choose `invented-resume.docx` with "Choose a resume". | It goes straight to its result page. |
| J9 | Choose an invented PDF resume. | It goes straight to its result page, read from the PDF, with the same places as the .docx. |
| J10 | Choose a file that only claims to be a PDF. | "That PDF could not be read. Paste the text instead." Nothing is added. |
| J11 | Drop or choose `invented-resume.txt`. | It goes straight to its result page. |
| J12 | Open the add page with the box empty. | There is no add button until there is text; nothing can be sent. |
| J13 | Remove an added resume, then "Undo". | It leaves "Yours" and the lists; undo brings it back under the same name. |

## K. Adding a project description

| # | Do | Expect |
|---|---|---|
| K1 | "Add a resume or project", project, "Try an example", the first one. | The text fills the box with what was read from it: the kinds of work and the terms recognised. |
| K2 | Add it. | Within 10 s its own project page with a ranked list, marked as yours; it is in the rail under "Yours" and the find box finds it, marked as yours. |
| K3 | Open a resume in its list and show the numbers. | The score parts and closest passages, as for any project. |
| K4 | Try the example that names no computing work. | Its page says it is not ranked and why. |
| K5 | Choose or drop `invented-project.txt`. | It goes straight to its list. |
| K6 | Remove an added project. | It leaves "Yours"; its old address says it was removed, with a way back. |

## L. Yours

| # | Do | Expect |
|---|---|---|
| L1 | With one resume and one project added, open "Yours" in the rail. | Both listed, the resume with its "First in … projects" sentence. |
| L2 | Open ENACT with a resume added. | The year switch and counts include it; its row is marked as yours at its true rank. |
| L3 | Remove everything you added. | "Yours" leaves the rail; counts return to 781 of 2,483. |

## M. How it ranks

| # | Do | Expect |
|---|---|---|
| M1 | Open `#/how`. | Five steps, all open: project gate ("1,116 of 2,242 projects pass"), degree gate, exact terms, meaning, the mix. |
| M2 | Click "Code" on a step. | The files under `src/` that do that step. |
| M3 | Scroll to "Does it rank well?". | Mean nDCG@5: "Exact terms only" 0.57, "Meaning only" 0.68, "50% exact, 50% meaning" 0.69, "25% exact, 75% meaning" 0.72 "Best". |
| M4 | Open "How this was measured, and what it does not show". | 63,312 pairs graded by an AI judge, and "the 1,116 computational listings are 708 grants". |

## N. Things that go wrong

| # | Do | Expect |
|---|---|---|
| N1 | Open `#/p/NOT-A-PROJECT`. | "There is no project with the number NOT-A-PROJECT." and "Back to the start". |
| N2 | Open `#/nonsense`. | The first screen (with anything added, that is the "Yours" page); never a blank page. |
| N3 | Open the address of something you removed. | It says you removed it, with a way back. |
| N4 | (Local only) Restart the server with a resume added and return to the tab. | A red band: "<name> is no longer on the server.", "Add it again", "Remove". |
| N5 | Paste three words into the add box and add. | It is added (the reading beforehand says "Degree: None stated", "Terms it shares with some project 0"). Its page is headed "Outside the top 20 in all 708 projects; its best place is …", never a rank "of 708 projects". |

## O. Layout

| # | Do | Expect |
|---|---|---|
| O1 | At 1440 by 900 and 1280 by 720, open every page in B to M. | Nothing is cut off, overlaps or scrolls sideways. On ENACT at 1280 by 720 five whole rows show without scrolling. |
| O2 | At 820 wide, open `#/`, ENACT, an opened resume, the comparison, `#/projects`, `#/add/resume`, `#/how`. | No sideways scrolling; an opened resume's heading and buttons sit below the project bar. |
| O3 | At 390 wide (a phone). | See Q8 and Q9. |

## P. The hosted site's health

| # | Do | Expect |
|---|---|---|
| P1 | Watch the browser console through the whole run. | No script errors, and no resource refused by the content policy (fonts, styles, images). |
| P2 | Watch the network panel. | No request fails or returns a server error, apart from the refusals these cases ask for: 400 for the file that only claims to be a PDF, 404 for a project or resume that does not exist or was removed. Rankings answer within 1 s once the project has been opened before, passages within 1 s. |
| P3 | Read every screen once more for the words demo, class, course, prototype. | None in the interface (the "Try an example" items are invented and say so). |

## Q. Added on 2026-12-09

The score mix as a slider, the phone layout, and the faults the first run on the hosted site found.

| # | Do | Expect |
|---|---|---|
| Q1 | On ENACT open "Score mix". | A slider above the four mixes, its thumb a quarter of the way along, blue to its left and orange to its right, "Meaning only" and "Exact terms only" at its ends. On a wide screen the menu stands beside the list and covers none of it. |
| Q2 | Drag the thumb slowly to the right end and hold. | While it moves the rows glide to their new places, each saying where it stood ("was 3rd", "was below 20th"); the settings line names the mix under the thumb; the line under the list follows (nDCG@5 0.65 at the right end). Each step answers within 1 s. The menu stays open. |
| Q3 | Release the thumb, then drag to about 40%. | The menu is still open with the slider in hand. The settings line reads "Score mix: 40% exact, 60% meaning" with "Reset"; none of the four mixes is marked; "How this list was made" and an opened resume's rank agree with the list. Where a resume in the top five has no hand grade the line under the list says so in place of a figure. |
| Q4 | With the slider focused press the left and right arrow keys. | Each press moves the mix by 5% and re-ranks. |
| Q5 | Click one of the four mixes, or press Esc. | The mix is chosen (or left as it is) and the menu closes. "Reset" returns to 25% exact, 75% meaning. |
| Q6 | Open a resume in the list, then drag the slider quickly and let go inside the menu. | The list re-ranks while it moves; on release the opened resume's rank and score parts, its "Compare with" button, "Reset" and the year switch are all at the new mix. |
| Q7 | On an added resume's own page, move the slider and release. | Nothing moves while it is dragged; on release the menu closes and its places in every project are worked out again at that mix (well under a second). |
| Q8 | At 390 wide open `#/`, ENACT, an opened resume, the comparison, `#/projects`, `#/add/resume`, `#/how`, `#/shortlist`, the find box. | No sideways scrolling anywhere. The rail is a strip across the top. An opened resume's name is on one line with its buttons under it. |
| Q9 | At 390 wide open "Score mix" on ENACT and drag the slider. | The menu is at the foot of the screen, the first rows of the list are in view above it and re-rank as the thumb moves. |
| Q10 | Add a project, keep one of its resumes, remove the project, open the shortlist. | The kept resume is gone with the project and the rail's count is right. "Undo", pressed within its 9 seconds, brings back both. |
| Q11 | Open the site in two tabs. In one add a resume and keep a resume; in the other, without reloading, keep a different resume. Reload both. | Both tabs list the added resume under "Yours" and both kept resumes on the shortlist. A change of "Show 10" or of the mix in one tab is in force in the other. |
| Q12 | Compare two resumes whose scores are within 0.01. | The lead and both gaps are given to three decimals, and the gaps add up to the lead (ENACT's 2nd over its 3rd: ahead by 0.003, leads on meaning by 0.096, trails on exact terms by 0.093). |
| Q15 | Add an example project, remove it, then open its old address. | "Project removed", "You removed this project description.", "Back to the start", even while another browser holds the same example. The same for a removed resume. |
| Q13 | Read the browser tab's title on a project, "How it ranks", the shortlist and an added resume. | Each names its page, then "Resume Matcher". |
| Q14 | Open `#/r/r-doesnotexist`. | "Resume not found", a line saying it may have been removed or the address may be wrong, and "Back to the start". |

## R. The evaluation behind a switch; a project followed through the steps; file types

Sections B to Q were written with the evaluation showing. Run them from an address with `?eval` before the `#` (`…/?redact&eval#/…`), or after R3. Run R1 and R2 from an address without it, in a browser where the switch has not been pressed.

| # | Do | Expect |
|---|---|---|
| R1 | Open ENACT, open the third resume, open "Score mix", open the find box, `#/projects`, the first screen. | No hand-grade circles, no "graded by hand", no nDCG@5 anywhere; no "Compare the three rankers"; the four mixes carry no figures; "All projects" has no "Graded by hand" filter; the find box offers "Projects to try"; the first screen says "Or open a project:". |
| R2 | Open `#/how`. | The five steps without "Code"; no "Does it rank well?"; at the foot "The rankings were checked against relevance grades." and "Show how it was checked". |
| R3 | Press "Show how it was checked", then open ENACT. | "Does it rank well?" and "Code" on each step appear; ENACT shows its grades, "2025 graded by hand", nDCG@5 0.90 and "Compare the three rankers". It stays on after a reload. |
| R4 | On `#/how` press "Hide them". | Back to R1 and R2. With `?eval` in the address there is no "Hide them". |
| R5 | On `#/how` choose ENACT under "Follow one project through the steps". | The address becomes `#/how/5U24TR004111-04`. Under each step a tinted box: it passes, naming 5 of the nine kinds with the words they were found in; 781 of 2,483 resumes go on; 114 terms, 85 in some resume, 778 resumes with at least one, and the first resume's BM25 score; the closest similarity 0.69 and the first resume's; "25% × 0.71 + 75% × 0.93 = 0.88, the highest of 781", the first five with their bars, and "Open this project's list". With the evaluation showing, "these five score nDCG@5 0.90". |
| R6 | On ENACT open "How this list was made" and click "Follow this project through each step". | The same page as R5. |
| R7 | Change the mix on ENACT to 50/50, then open R5's address. | Step 5's sum uses 50% and 50%, and the five are ENACT's five at that mix. |
| R8 | Follow a project from "All projects", "Not ranked". Open `#/how/NOT-A-PROJECT`. | Step 1 says "Stopped here" and the other four "Not reached."; the unknown one says "That project is not here." |
| R9 | Add the same invented resume as .txt, .docx and .pdf, and pasted on one line. | All four give the same sentence of places. |

## S. The clarity pass (2026-12-09)

What a first-time reader had to guess, and the teammates' four reactions. `app/CLARITY.md` lists every item.

| # | Do | Expect |
|---|---|---|
| S1 | Open ENACT. Read the line under the title and the line above the list. | The year switch is labelled "NIH listing" (hover: a grant is listed once per fiscal year and each listing is ranked on its own). Above the rows: "Each bar is the score, 0 to 1", with blue "exact terms" and orange "meaning". Each row's terms begin "shares". |
| S2 | Open a resume. | Under its heading a closed "Project description" line; clicking it shows the whole abstract in place (it scrolls within itself when long) and it stays open for the next resume. "Score 0.87 of 1". |
| S3 | Click "Side by side with the resume". | The list gives way to two columns, the project description and the whole resume, each scrolling on its own while the page does not. The terms the resume shares are marked in both. "Why it ranked here" or Esc returns to the resume's panel. On a phone the two are stacked. |
| S4 | Click the button beside "Resume Matcher" in the menu. Reload. Click it again. | The menu folds to a strip of icons, each named on hover, and the page takes the width. It is still folded after the reload. The button brings it back. Below 900 wide there is no button: the menu is a bar across the top. |
| S5 | "No degree stated" menu; the score-mix menu. | The first explains why leaving them out reorders the rest and reads "Included: 781 ranked", "Left out: 351 ranked". The second has a colour at each end of the slider and lists the four mixes in the slider's order. |
| S6 | With the evaluation on, open "Compare the three rankers" on ENACT. | Under the heading: the grade key, and "On this one project meaning alone scores higher; averaged over every listing the mix does, 0.72 to 0.68." |
| S7 | On `#/projects` choose "not ranked", then click "All projects" in the menu. | Back to "708 ranked projects" with nothing filtered. The page says "Sort by" before "Institute / Title", and "Kind of work" says a project can name several. |
| S8 | Open a project that is not ranked. | "Not ranked: the description names no computing work." with a link, "See the nine kinds of computing work", that follows that project through the steps. |
| S9 | Read the first screen, the add page and "How it ranks". | The first screen says 2,483 resumes and 708 NIH projects and that the resumes are a public set of job seekers' resumes, not Pitt students; so does "How it ranks", whose first step reads "1,116 of 2,242 NIH listings pass… 708 of 1,437 grants". The add page says where an added resume is held. |
| S10 | Shortlist a resume and open the shortlist. | The row's second line starts with its place, "3rd of 781 resumes". Empty, the page reads "Nothing on the shortlist yet." |
