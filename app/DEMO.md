# Demo flow

A four-minute live demo for slide 13 ("Dr. Rivera has an NIH-funded study at Pitt that needs computing help. Who is the first call?"). Every number below was on screen on 2026-12-07 at the default settings, in three scripted walks that gave the same result each time.

## Before you start

- **Use a machine whose encoder matches the stored vectors.** The window that starts the app prints `Encoder against the stored vectors on this machine`. It must read about 0.99. It does on Ben's Windows laptop and on this Mac through `.venv-x86` (see `SETUP.md`). On an Apple-silicon Python it reads about 0.8, beat 6 then shows wrong ranks, and the New match page says so.
- Restart the app so it holds no pasted text. Use a private browser window so the shortlist is empty and the settings are the defaults (Show 5, Include, 25 / 75).
- Window at least 1440 wide. Keep `#/p/5U24TR004111-04` open in a second tab in case the search misbehaves.
- **Presenter mode.** Open the app with `?demo` on the address (`http://127.0.0.1:8765/?demo`). The sidebar goes, a bar along the bottom names the beat and the rubric line, and the right arrow (or Page Down on a clicker) plays the beats below as 17 steps by pressing the page's own controls; the left arrow goes back. You can still click anything yourself between steps. Checked through all 17 steps on 2026-12-07.
- The grades and nDCG figures in beats 3 and 4 appear only where `app/cache/grades.json` is present (it is on this Mac and travels in an image deployed from this Mac; it is not yet in the data bundle, so the Windows laptop lacks it).

## The beats

| # | Rubric line | Do | On screen | Say |
|---|---|---|---|---|
| 1 | Use case | Projects page. Switch to "Stopped at the gate" and back. Type `enact` in the search and open the first of the two rows. | 1,116 computational projects; 1,126 stopped. | Pitt has 2,242 NIH projects. Half name computing work. A researcher starts from their own project. |
| 2 | Inputs to outputs | Read the page top to bottom, then the strip left to right. | ENACT, NCATS, Internal Medicine. "Looking for": five kinds of work. Terms to look for: 10 shown, 75 more. Strip: 5 kinds of work, 781 resumes pass, 778 share a term, 0.69 closest, 25% / 75%. Five ranked resumes, all with a computing degree. | The input is the abstract and NIH's own terms. The gates cut 2,483 resumes to 781, two scores are worked out and blended, and the output is this list. |
| 3 | Inputs to outputs | Open rank 3, "Master's in information science". Click the `data quality` chip. Press Keep. | "Why it ranked 3rd of 781": eligible; meaning, 11th closest of 781, +0.63; exact terms, 15 of the project's 114, led by data analyses, data quality and informatics, 2nd of 778 on these alone, +0.24. Under the title: graded relevant by hand. "Closest passages": the three passages of the resume most like the project (0.51, 0.46, 0.46). "Compare with 2nd" puts the two resumes side by side. | Every result says why: it passed the degree gate, how close it is in meaning, and which of the project's terms it contains, with the passage. |
| 4 | Steps and processes | Adjust. Score mix to "Exact", then "Meaning", then back to "25 / 75". Then "Leave out", then "Include". | On Exact the Meaning step dims, the rows glide to a new order and a "No degree stated" resume rises to 4th. On Leave out, 781 becomes 351. Each row carries its hand grade, and the line above the list gives nDCG@5 for the five on screen: 0.90 at 25 / 75, 0.65 on Exact, 0.91 on Meaning. Rows say where they stood before the change ("was 3rd", "new to the top 5"). "Compare the three rankers" shows all three lists at once with lines joining the same resume. | Each step can be changed and the list re-ranks. On this project the hand grades of the top five were 3 3 1 0 1 on exact terms alone and 3 3 3 1 3 on the blend. Say "the blend beats exact terms", not "the blend is best": on this one project meaning alone scores 0.91 against the blend's 0.90. Across all 1,116 projects the blend is ahead (beat 5). |
| 5 | Main modules, evaluation | How it ranks. Open step 3. Scroll to "Does it rank well?" and open "How this was measured". | Each step names its file. Mean nDCG@5: exact 0.57, meaning 0.68, 50 / 50 0.69, 25 / 75 0.72. | Five modules, one per step. The blend scored best across 1,116 projects, with the limits listed here: an AI judge, and people agreeing only moderately (alpha 0.45; 0.34 with the judge). |
| 6 | Use case, next steps | New match, "A resume to place", "Information science student" (an invented resume). Find projects. Open the second row. Then go back and try "Marketing graduate". | Reading: passes the degree gate, master's read in its education section, 39 known project terms. Result in about a quarter of a second: top five for 32 of 1,116 projects, first for 2, with one drawing of its rank in every list. Second row, the electronic health records project: 1st of 782, 8 of its 94 terms, led by clinical data, longitudinal and cohort. Marketing: stopped at the degree gate, nothing ranked. | The next step is real student CVs. The same five steps run the other way: paste a CV, and it is placed in every project's list. |

Rough timing: 20, 40, 40, 50, 45 and 50 seconds. For a two-minute version do beats 2, 3, the score mix from 4, and the student from 6.

## If asked

- **Few relevant resumes.** `#/p/5R01AI030612-29` (HSV gene expression) has one resume graded 3 in the pool. The blend ranks it 1st; exact terms alone rank it 3rd.
- **Generic terms.** NIH terms such as "data", "role" and "lead" count as matches. BM25 weighs them low, and it is how the repository scores.
- **Normalisation.** Cosine is scaled between the least and most similar resume for the project; BM25 is scaled from zero. The slide says score / max for both.

## Where the grades come from

The hand grades in beat 4 are from `human_top30_all_methods_blinded_completed.xlsx`, matched back to resume ids by their text. Ben confirmed on 2026-12-07 that these are the agreed grades. They cover the top 30 from every method for three projects (175 resumes), graded 3, 1 or 0 without knowing which method ranked them: three AI graders, a blind judge where they split, and a person's grade as the final word on 18 of the splits.
