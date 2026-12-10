# Draft C: the cut list

The single list of changes to draft C, merged by the lead from three inspectors' walks. Their full findings, with a screenshot behind every item, are in `_scratch/design/c-walk/1/findings.md` (first glance on a projector; ids F and K), `2/findings.md` (tasks end to end; ids S, P, R, C, A, B, H, G, N) and `3/findings.md` (red pen; ids G, H, F, A, P, R, C, K, D, L, Y, S, W, B). Ids below point there; a prefix says whose (1:F1, 2:P1a, 3:P1). Where the inspectors disagreed, this file is the ruling and says why.

Ben chose draft C and said "let's clean it up more" and "let's just cut it down"; of the denser drafts he said "information overload". He also asked whether search could be "more intuitive". So this is subtraction, plus a find box that forgives. Everything the app can do stays reachable; a capability may move behind a control and may not disappear. Scoring is untouched.

## 1. Project page: nothing between the title and the list

Today the first resume starts 383 px down a 720 px projector screen and three of five rows fit. Target: first row at about 250 px, five whole rows visible at 1280 by 720, no scrolling to see the top five.

- **The five-step strip goes** (1:F1, 2:P1a, 3:P1). In its place one quiet line: how many resumes are ranked, the degree setting, the score mix, and "How this list was made". The two settings open the menus they open today. "How this list was made" opens the five steps with this project's figures, in place, closed by default. Inspector 3 wanted the five step names kept in the line; ruled out because two of three inspectors found a newcomer cannot read them and the steps live on How it ranks. While a resume, a comparison or the three rankers is open, this line is the only trace of the strip.
- **A setting that is not the default shows "Reset" beside it**, and nothing extra otherwise (2:P4). Settings still carry between projects.
- **Year**: off its own row. A small switch on the meta line (institute · department · grant number · year), with the hand-graded year marked and, when the person holds a resume, their rank in each year inside the switch (1:F5, 2:P1d, 3:P3). No "Listed for" label.
- **"Add a resume to see where it would rank in this list." is deleted** (2:P1b, 3:P5). The rail's Add button is on every screen.
- **Hand-grade key and nDCG**: one line under the last row, "● relevant ◐ partly ○ not · graded by hand · nDCG@5 0.90" (1:F3). Nothing above the first row but the heading. Ungraded projects show nothing, as now.
- **"5 · 10 · 20"** becomes "Show 10 · 20" at the foot of the list (1:F9, 2:P6).
- **"Compare the three rankers"** becomes a quiet link at the end of the settings line (1:F11, 2:P1e). Not inside the mix menu as 3:P4 proposed: that costs a click on a view the class demo uses.
- **Movement notes** ("up from 2nd", "new to the top 5"): shown only while a setting differs from its default, cleared the moment the settings are back at their defaults, shortened ("was 2nd", "new") and set under the rank number so they never truncate the row (1:F10, 2:P5, 3:P12). Today they survive a return to the defaults, which is wrong.

## 2. One way to show a resume, a project, a setting

- **A resume row, everywhere** (project list, rankers, comparison, shortlist): rank, degree as the headline, the three matched terms as the quiet second line, grade dot (1:F2, 3:G5). The 8-digit id leaves rows and stays in the sheet heading and as the row's hover title. Inspector 2 wanted ids kept because people say them aloud in class; ruled out because the sheet heading still shows the id and the rank is what a presenter points at. Earlier review rounds required that rows with the same degree stay distinguishable: the terms line does that, so it is never dropped from a row.
- **Row score**: keep the two-colour bar, drop the decimal from rows; the score stays on the sheet (1:F7). The bookmark stays visible on every row (3:P6b ruled out: 2:C2 found keeping is already the least obvious step).
- **A project row, everywhere**: title, then "institute · department" (institute alone where the list is grouped by department or the department is unknown). No year, no "fiscal", no grant number unless the person's query matched the number. A rank, when there is one, in one place and one style, labelled once per list (3:G5, 1:F5, 1:F31, 3:F1, 3:A7).
- **Fiscal years are explained once**, inside the closed "How this was measured" on How it ranks. Every other sentence about listings and fiscal years is deleted, and no row carries a year. A person's rank for a two-year grant is the better year's, and opening the row opens that year (1:F5, 2:S11, 3:G4).
- **"Score mix"** is the one name (not "Blend"), written "25 / 75". The degree setting reads "No degree stated: included" or "left out" in both places it appears (1:F22, 3:G5).
- **"Gate" appears only on How it ranks.** Elsewhere: "Not ranked: names no computing work" in grey, never red, for stopped projects; "781 resumes ranked"; "states a computing degree" (1:F40, 1:F32, 2:S5, 3:G8). The app has no red except for something that is wrong.
- **Type**: four sizes and two weights across the app, the first screen's headline apart (3:G1; today 23 sizes, 7 weights). Corner radii settle on two. Ids and grant numbers in the main face with tabular figures, not a second family (3:G7). Blue and orange squares stay on the bars and where exact terms and meaning are first named; they leave the mix control and section headings (3:G6).
- **Empty states** are one line of grey text with at most one link, no card (3:G5).
- **No sentence under a page title** unless the sentence is the answer, as on the comparison (3:G5).

## 3. A find box that forgives (Ben's question)

Grant numbers in any form and single distinctive words already work and must keep working (inspector 2's query table is the test set).

- **Filler words are ignored** ("the", "for", "one", "about", "projects"…). "the ENACT one" finds ENACT (2:S1).
- **Never an empty answer for a real query.** When no project has every word, list the projects with most of them under one quiet line saying so. "wearable sensors for sleep" should surface the wearable-sleep project (2:S1).
- **A misspelling falls back to the nearest spelling** found in the titles and terms, and says which word it used: "alzhiemers", "tubercolosis", "informtics", "ENATC" (2:S2).
- **Words match from the start of a word**; an apostrophe stays inside its word; one-letter pieces are ignored. "alzheimer's" no longer underlines every s, "sleep" no longer finds a transposon (2:S3).
- **Best first**: every word in the title, then hand-graded, then the rest, alphabetical only to break ties. Projects with no ranked resumes come last under one quiet heading (2:S4, 2:S5).
- **One count, and a way to the rest**: the count is of what is listed; with a query typed, the onward link is "See all N in All projects" and carries the query into that page's filter, which then orders best first without institute groups (2:S6, 2:S7).
- **Each result says why it matched** as now (underline, one-line excerpt for description matches) (3:F5).
- **Before typing**: recent projects when there are any, then the three hand-graded ones. Not the "Where your resume ranks best" group, which is a third copy of that list (3:F7). No "graded by hand" on each row under a heading that says it (3:F6).
- Delete "Press / anywhere to open this" (2:S8, 3:F2). One phrase for what can be searched, everywhere it is promised: "title, topic, department or grant number" (2:S9). Group headings: "Title and details", "Description" (2:S10).

## 4. First screen

Keep the headline and the one dark button exactly (1:K1, 3:H1), and the three hand-graded projects (1:K2).

- Lede to one sentence: "Add a resume to see where it ranks in 708 NIH projects at Pitt that involve computing, or add a project to see which resumes fit it." (3:H2, 1:F29f).
- "or paste text" becomes a small "or paste" under each of the two buttons, each opening its own half of the form; today it opens the resume form whichever was wanted (2:A3, 1:F29a).
- Helper line: ".docx or .txt, or drop a file anywhere on the page. You can remove it at any time." If this copy cannot read PDFs, add "PDF not yet." (3:H4, 1:F29b, 2:A4).
- "Or look around first" and its 34 words become one line: "Or open one of three projects whose top resumes were graded by hand:" (1:F29c, 2:B5).
- Delete "or press / to search them…" (1:F29d, 3:H8).
- The rail shows "Yours" only once something is added (1:F29e, 2:A13, 3:G2).

## 5. All projects

Today 14 controls and 11 counts come before the first project, which starts halfway down the projector screen.

- Delete the intro paragraph and "708 projects from 29 institutes"; the heading reads "All 708 projects", and "8 match" when filtered (1:F20, 2:B3, 3:A1, 3:A2).
- The eleven kind chips become one "Kind of work" menu with the counts inside; "Graded by hand" stays a visible chip (1:F20, 3:A3).
- Order control without its label (3:A4). Filter placeholder: "Filter these projects" (1:F35).
- The "Stopped at the gate 729" switch becomes a link at the end of the list: "729 more projects name no computing work and are not ranked" (1:F20, 2:B2, 3:A5). It opens that list.
- Keep the institute group headings, the crumb with Previous and Next, and the restored scroll on Back (2:B4, 3:A9).

## 6. A resume open in the list

Keep "Why it ranked here", the bar, the sticky line, and "What would move it up" on the person's own resume, shortened (1:K7–K9, 2:R1, 2:R6, 3:R7).

- Subtitle loses "chosen mostly on meaning" (1:F14, 3:R1).
- The "Eligible" row shows only for the exception ("No degree stated; included by the setting") (1:F13, 2:R2, 3:R2).
- The two part lines stay plain sentences, one fact each: "Meaning: 11th closest of 781 to the project description." "Exact terms: 15 of the project's 114 terms." The second rank ("2nd of 778 on these alone") moves behind "Show the numbers" (1:F16). Inspector 3's shorter "11th of 781" ruled out: inspector 1 found the plain sentence is what a newcomer can read.
- The three decimals (score and its two parts) become smaller and grey; the bar carries it (1:F15).
- Closest passages: show the closest one, "Show 2 more" for the rest; passage scores and the cosine footnote go behind "Show the numbers"; one short note, "The score reads the whole resume." (1:F12, 2:R4, 3:R5).
- Terms section: delete the reprinted description sentence and the repeated "15 of its 114 terms" count; keep the chips, "99 not found", the excerpt and the Matched terms / Full text switch; the position strip shows only in Full text. The chosen term's line reads "Once in this resume; rare, in 2 resumes overall" (1:F12, 1:F17, 2:R5, 3:R6).
- "Show the numbers": keep, minus the note that repeats the one under the passages, "Share of the mix", and the "filed under" line (2:R3, 3:R4).

## 7. Comparing

- Two resumes: keep the heading and the one-sentence answer exactly, and three-place scores here only (1:K5, 2:C1, 3:C1, 3:C4). Hint: "Click another resume to compare." Part lines: "+0.73 · 2nd of 781".
- Three rankers: no strip above it (1:F26); "nDCG@5 0.65" under each heading with the label said once in a one-sentence intro (1:F27, 3:K1, 3:K2); no ids (3:K3). Eight rows should then fit the projector.
- Mix menu: title "Score mix", a small column label "mean nDCG@5" over the four figures, "best" kept, footnote deleted (3:P11). Degree menu: footnote deleted (3:P10).

## 8. Adding, and what is yours

- **Choosing or dropping a file goes straight to the result** (2:A1). The form stays for pasting and for anything the person must know first (unreadable file, PDF, a resume the degree setting would leave out). A failed file is cleared when the person leaves the form (2:A4).
- Add form: "What gets read" appears once there is text (1:F37, 2:A2, 3:D1). It says what was found, in the person's words: "Degree: Master's and bachelor's in computer science and information science", "Recognised terms: 38"; for a project, "Will rank 782 resumes", kinds, "Recognised terms: 30". No "Length" (1:F38, 3:D2–D4). Buttons: "Add this resume", "Add this project" (1:F39, 3:D6). Note: "Emails, phone numbers and addresses are removed; names are not. You can remove it at any time." (1:F39, 2:A2, 3:D7). Examples behind one "Try an example" menu, the project ones named as projects (2:A6, 3:D8). File bar: name, Replace, Clear (3:D5). Keep the resume / project switch and the two-half drop screen (2:A7, 3:D10).
- **Placement page**: the answer is the page heading ("First in 4 projects, top 5 in 26 and top 20 in 101, of 708 projects"), with the file name in the smaller line above it (1:F30). Delete the explainer paragraph, "142 words", "each rank out of 782" (3:L2, 3:L5, 3:L7). Settings: the same quiet line as the project page, never above the answer. The tally bar stays as a picture with no numbers in its legend (3:L6). Rows: title, then "institute · shares clinical data, clinical, computer science"; one rank; no bar or score, which contradict the order because scores are scaled inside each project (1:F30b, 3:L8). "Shown in every project's list" only when more than one resume is held (1:F30c, 3:L1). Keep Rename and the closed "What was read from it".
- **Your resume in a project's list**: the pinned yellow row at its true rank is the statement. Delete the banner, except when the resume is not in the list at all; the rank per year lives in the year switch (2:P1f, 3:P17). Your own project's header: "Yours · invented-project.txt" (1:F42, 3:P19). "nDCG@5 0.65, yours not counted" (3:P18).
- **Yours page**: each entry is its name, one line (the degree, or for a project nothing), its one-sentence result as the link to the full list, and Remove. Delete the right-hand "Where it ranks best" column, the header's three add controls and the status badge (1:F36, 2:A9, 3:Y1–Y4). Inspector 3 noted the column is close to this draft's premise; ruled out anyway because the same list is one click away on the placement page and the page today reads as a ranking of projects.
- **Shortlist**: project title and institute, then rank, degree, terms, grade dot and Remove on each row, the row itself opening the resume. No intro sentence, year, id, bar or score. Keep "Copy as text". Empty: "Nothing kept yet. Press Keep on a resume to list it here." (1:F45, 1:F46, 2:C4, 3:S1–S4).
- **When the server no longer holds an item**: one band, which does not name a cause: "invented-project.txt is no longer on the server." with Add it again and Remove. The rail entry greys; the Yours row keeps its two buttons and loses the red line (2:A10, 3:B2, 3:B3). The cause is a known follow-up outside this pass: an item's id comes from its text, so two people adding the same example share one copy.

## 9. How it ranks

Keep the opening sentence, the five numbered questions, the closed Code disclosures, the chart and "Try the mixes on ENACT". Move the listings-and-grants paragraph into the closed "How this was measured" (where the one fiscal-year sentence also lives), and delete the figures beside steps 3 and 4 (1:F47, 1:F48, 3:W2, 3:W5). This page is where the strip's content now lives.

## Also

An uncaught script error at `app.js` line 1497 was reported twice around All projects (2:N2). Find it or say it could not be reproduced.

## Must stay exactly as it is

The first screen's headline and single dark button; yellow used only for "yours"; the placement sentence; "Why 2nd ranks above 3rd" and its answer; the degree menu's wording; the blue and orange pair as the only data colours; the sticky line on scroll; Remove with Undo and the plain "removed" pages; silence after a reload; no nDCG line on ungraded projects; the keyboard shortcuts, unadvertised; everything the earlier review rounds fixed (one row per grant, rows that can be told apart, counts that agree on every screen).

## Not taken

Opening the first resume by default (2:P3), institutes as closed headings (2:B1), offering a kind of work as a find result (2:S13), saying the mix on a kept resume (2:C4), a Keep button on the comparison (2:C2), one "Source files" link (3:W4), hiding the bookmark until hover (3:P6b). Each adds something or trades one click for another; none is a cut.
