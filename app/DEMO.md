# Demo flow

A four-minute live demo, told as one story: Dr. Rivera has an NIH-funded study at Pitt that needs computing help, and wants to know who to call first (slide 13). It replaces the six beats that followed the rubric line by line; that version ran 4 minutes 40 seconds by its own timings and is in Git at `1e62324`.

Where the numbers come from. Every label and figure below was seen on the hosted site, `https://resumematcher.fly.dev`, on 2026-12-09 at the default settings with resume text masked (`?redact`): by an agent that walked the old six beats and this flow in Chrome (`_scratch/design/live-walk/3-demo.md`), and from the site's own answers for beat 4. The hosted site was redeployed twice later that day, last from commit `35b6d83` (the clarity pass: reworded labels, which this script quotes as they now read; beats 1, 3 and 5 were read off the hosted site again after that deploy); the deploy before it was from commit `3e96970` (the slider, the evaluation switch, a project followed through the steps); beats 5 and 6 were changed for it.

## Before you start

- **Sign in on the presenting machine less than 12 hours before the talk, and do not deploy or restart the site that day.** A sign-in lasts 12 hours. A restart signs everyone out, drops everything added, and makes the first ranking slow (about twelve seconds on this Mac; not measured on the host). If the sign-in page appears mid-talk, do not type the password on the projector: turn off mirroring first.
- **Present from a fresh private window**, so "Yours" and the shortlist are empty and the settings are the defaults (five rows, "No degree stated: included", "Score mix: 25% exact, 75% meaning").
- **Open the site with `?eval` in the address: `https://resumematcher.fly.dev/?eval`** (or `?redact&eval`). A visitor does not see the hand grades, nDCG@5, "Compare the three rankers" or "Does it rank well?" unless they ask, and this flow points at all four. `?eval` shows them for that window; without it, press "Show how it was checked" at the foot of "How it ranks" once.
- **Decide on `?redact` on purpose.** `https://resumematcher.fly.dev/?redact` shows resume text as x's with the matched terms still marked, and the point still lands. Without it, resume text that is not anonymous goes up on a projector.
- **Warm up, then leave things as they were.** Open ENACT, open the third row, run "Compare with 2nd", move the score mix and put it back, add the example resume and remove it.
- **Window.** Any window from 1280 by 720 up works. Use the browser's full screen and hide the bookmarks bar, or the nDCG line under the list sits at the bottom edge. On a 1920 by 1080 projector zoom the browser to 150%, which is the same layout, larger. Do not zoom on a 1280 by 720 projector: at 125% only four rows fit and the nDCG line is off the screen.
- The grade dots and nDCG figures appear only where `app/cache/grades.json` is present. It is on the hosted site and this Mac; it is not in the data bundle for the Windows laptop.
- This machine matters only if you present from it instead of the hosted site: the window that starts the app must print `Encoder against the stored vectors on this machine` at about 0.99 (see `SETUP.md`).

## The flow

| # | Do | On screen | Say | Seconds |
|---|---|---|---|---|
| 1 The question | On the first screen click "ENACT: Translating Health Informatics Tools…" (or press `/`, type `enact`, Enter). | ENACT's page: NCATS, Internal Medicine, the grant number, "NIH listing 2025 graded by hand". "781 of 2,483 resumes ranked". Five ranked resumes, each with a grade dot; "nDCG@5 0.90" under them. | Dr. Rivera runs ENACT, an NIH study at Pitt that needs health-informatics help. Of 2,483 resumes, who should she call first? | 15 |
| 2 The list | Point at "781 of 2,483 resumes ranked". Click "How this list was made", leave it open about ten seconds, click it again. | Five lines: five kinds of work named; 781 of 2,483 resumes ranked; 778 share a term, and 85 of the project's 114 terms appear in some resume; the closest similarity is 0.69; the mix. | Her project is the query. We leave out resumes without a computing degree, score exact terms with BM25 and meaning with a ModernBERT embedding, and mix them a quarter to three quarters. | 30 |
| 3 Why the third person | Click the third row. Point at the score and its two parts. Click "Compare with 2nd". | "Resume 26585242, 3rd of 781", "graded relevant by hand". "Score 0.87": "Meaning", "11th closest of 781 to the project description.", +0.63; "Exact terms", "15 of the project's 114 terms: 2nd of 778 on these. A rare term counts for more than a common one.", +0.24. (The score reads "0.87 of 1"; a closed "Project description" line sits above it.) Then "Why 2nd ranks above 3rd": "The 2nd is ahead by 0.003. It leads on meaning by 0.096, which outweighs trailing on exact terms by 0.093." Side by side: the 2nd is 2nd on meaning and 55th on exact terms; the 3rd is 11th on meaning and 2nd on exact terms. | Every result explains itself. This one is nearly tied with second: stronger on Rivera's exact terms, weaker on overall meaning. | 40 |
| 4 Change the mix | Press Esc. Open "Score mix" and drag the slider slowly to the right, to the middle; pause; drag on to the right end. Then click "25% exact, 75% meaning". | The four measured mixes with their mean nDCG@5: 0.57, 0.69, 0.72 "best", 0.68. As the thumb moves the rows glide: by 30% exact the third resume is 1st ("was 3rd") and stays there to 60%; nDCG@5 reads 0.89 at 30%, 0.82 at 50%, 0.65 from 75% to the right end, where a "No degree stated" resume has risen to 4th. Back at the default: 0.90. | Lean harder on exact terms and that resume takes first place, but the list gets worse against the hand grades. Across all projects this quarter-to-three-quarters mix scored best. | 35 |
| 5 Add your own | "Add a resume or project", "Try an example", "Information science student", "Add this resume" (about two seconds; keep talking). Then "Add a resume or project" again, which now opens the project form: "Try an example", "Outcomes research with clinical data", add it (about a second). | "What gets read": a master's and bachelor's in computer science and information science; "Terms it shares with some project", 39. Then its own page, headed by where it places: "First in 1 project, top 5 in 10 and top 20 in 39, of 708 projects" on the hosted site (read there 2026-12-09, added in 2.4 seconds; this Mac says top 5 in 9 and top 20 in 33). For the project: "Will rank 782 resumes"; then its list with the student 1st, marked "Yours". | The same steps run the other way. A student sees where they would rank in 708 projects, and a lab can paste a posting and see who fits, in about a second. | 55 |
| 6 Does it work | Back on ENACT, "How this list was made", then "Follow this project through each step"; scroll through the five steps to "Does it rank well?". | Under each step a tinted box with what it did to ENACT: it names 5 of the nine kinds of work; 781 of 2,483 resumes go on; 114 terms, 85 found in some resume; the closest similarity 0.69; "25% × 0.71 + 75% × 0.93 = 0.88, the highest of 781" and the first five. Then mean nDCG@5: "Exact terms only" 0.57, "Meaning only" 0.68, "50% exact, 50% meaning" 0.69, "25% exact, 75% meaning" 0.72 "Best". | Over 1,116 project listings graded by an AI judge, the mix beats exact terms alone, 0.72 to 0.57. People agreed only moderately (alpha 0.45), so next we test on real student CVs and with more human grades. | 40 |

That is 215 seconds, which leaves 25 for a slow click.

The rubric is covered without being recited: the use case is the question (1), inputs to outputs is the list (2), steps and modules are "How this list was made" and the why panel (2, 3), evaluation is the mix and the chart (4, 6), next steps is the last sentence.

What to say carefully in beat 4: "the mix beats exact terms", not "the mix is best". On this one project meaning alone scores 0.91 against the mix's 0.90. Across all 1,116 listings the mix is ahead, as the menu shows. The figure under the list is for this project's top five against its hand grades; where a resume in the top five has no hand grade the line says so in place of a figure.

## Two-minute cut

1. Click ENACT on the first screen (10 s): who should Dr. Rivera call first?
2. Third row, then "Compare with 2nd" (35 s): the 0.003 sentence.
3. Score mix, slider to the middle and back (25 s): "and the mix we chose scores best, 0.72 against 0.57".
4. Add the information science student (35 s): read the headline.
5. One sentence over the "Does it rank well?" chart, or said without going there (15 s).

## When something goes wrong

- **The first ranking hangs.** Keep talking through the question; do not click again.
- **The find box misbehaves.** Use the ENACT link on the first screen or under "Recent" in the rail.
- **A red band says something "is no longer on the server".** The server restarted. Click "Add it again".
- **The add form shows the wrong examples.** Click "A resume" or "A project description" at the top of the form.
- **A number differs from the one rehearsed.** Read what is on screen, rounded. The student's sentence of places can differ by a few between this Mac and the hosted site: text added during the talk is encoded by the machine that serves it, and two machines differ in the last decimals.
- **The class adds resumes while you talk.** On the hosted machine one added resume takes about 3 seconds, and they are taken one at a time: ten added in the same second all finished in 22 to 25 seconds, 25 took 56, and lists that normally answer in 0.1 to 0.2 seconds took 1 to 1.5 (slowest 3.6) while that went on. Nothing failed (`tests/TEST-RESULTS.md`). If classmates have the password, add your own example before inviting them to try.
- **Every count is one higher than in this script.** A resume added in this browser is counted: "781 of 2,483" becomes "782 of 2,484" on every project until it is removed. That is right, and it is why the flow opens ENACT before adding anything.
- **The settings are not the defaults.** Use the "Reset" links on the settings line.
- **The room cannot read it.** Point and read the number aloud. The grade dots, the nDCG line and the bars in each row are small from the back of a room.

## Left out of the talk, and good for questions

- **"No degree stated: Left out".** 781 becomes 351 and nDCG@5 0.89. It also reorders the top five, because meaning is scaled within the smaller set, which invites a question the talk has no time for. Say the figure aloud.
- **The description beside the whole resume.** On an opened resume, "Side by side with the resume": the abstract and the full resume in two columns, the shared terms marked in both. Esc goes back. The button beside "Resume Matcher" folds the menu to a strip of icons for more room.
- **"Compare the three rankers".** "Exact terms only" 0.65, the score mix 0.90, "Meaning only" 0.91, the top eight of each with lines joining the same resume.
- **The gates.** "Try an example", "Marketing graduate" (on the resume form): "Degree outside computing", "It can still be added, but it is not ranked at either setting."
- **Where would I land here?** With a resume added, every project's list pins it under the top five at its true rank.
- **Few relevant resumes.** `#/p/5R01AI030612-29` (HSV gene expression) has one resume graded 3 in the pool. The mix ranks it 1st (nDCG@5 0.77); exact terms alone rank it 3rd (0.30).
- **Generic terms.** NIH terms such as "data", "role" and "lead" count as matches. BM25 weighs them low, and it is how the repository scores. An opened resume says how common each term is: on beat 3's resume the `data` chip reads "10 times in this resume; common, in 1,179 resumes overall".
- **Normalisation.** Cosine is scaled between the least and most similar resume for the project; BM25 is scaled from zero. The slide says score / max for both. "Show the numbers" gives both: cosine 0.636 "Scaled within this project" to 0.84, BM25 50.03 to 0.95.
- **708 or 1,116?** "How it ranks" counts NIH's yearly listings (1,116 of 2,242 pass the project gate); every other page counts a grant once (708, with 729 not ranked). Say that before someone asks.

## Where the grades come from

The hand grades (the dots in beats 1 to 4) are from `human_top30_all_methods_blinded_completed.xlsx`, matched back to resume ids by their text. Ben confirmed on 2026-12-07 that these are the agreed grades. They cover the top 30 from every method for three projects (175 resumes), graded 3, 1 or 0 without knowing which method ranked them: three AI graders, a blind judge where they split, and a person's grade as the final word on 18 of the splits.
