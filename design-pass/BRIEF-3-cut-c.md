# Resume Matcher design pass, part 3: cut draft C down

For three Claude Fable 5.2 agents who walk the interface and say what to cut. The lead's message gives each of you a different goal and way of looking.

## Where this stands

Three drafts of this app's interface were built and reviewed (`design-pass/BRIEF.md` has the background, the boundaries and the screenshot rule, which still bind you). Ben, who owns the interface and whose taste decides, found drafts A and B "extremely dense and difficult to view" and called them "information overload". He has now chosen draft C and said:

- "work with C and let's clean it up more"
- "Let's just cut it down"
- "present me with before and after improvements that your Fable agents can spot after walking the UI"
- "I want 3 different agents with different approaches and different UI/UX goals to crawl and visually inspect"

So this pass is subtraction. Draft C is the least dense of the three and it is still more than Ben wants. Your job is to find what can go.

## Your task

Walk draft C the way your goal says, in a real browser, and report every place it shows, asks or says more than a person needs at that moment. You inspect; you do not edit. One implementer will apply the agreed cuts afterwards, and you will then walk the result and confirm or reject each of your own items.

Draft C runs at `http://127.0.0.1:8803`. Judge it from what the browser shows: drive headless Chrome over the DevTools protocol (`app/tests/shots.js` in `/Users/benfaib/Class/Information Retrieval/Project/Resume-matcher/_scratch/wt/c` shows the technique, including how to choose a file and drag one in), always with `?redact` on the address, and open every screenshot you rely on with the Read tool. You may also measure the page from inside it (count elements, type sizes, colours, words). Do not work from C's source code or from its builder's screenshots: the point is what a person meets.

Cover the whole app at 1440 by 900 and 1280 by 720 (the class projector), and the project page at 820 wide: the first screen with nothing added; finding a project (the find box, the list of all projects); a project page (use ENACT, `5U24TR004111-04`); a resume open inside it (resume `26585242`); changing the degree gate and the score mix; comparing two resumes and the three rankers; adding a resume and a project (invented files are in `app/tests/fixtures/` of the worktree above); what the person sees after adding, in a project's list and under Yours; the shortlist; How it ranks; and what happens after a reload.

Write each item with: an id, the screen, the path of your screenshot, what is there now, what you would do (remove it, move it one step away, merge it with something, reword it, or make it smaller or quieter), why a person is better off, and how sure you are. Report everything you see, including small or uncertain items; the lead ranks them afterwards, so do not filter. Where something should stay exactly as it is and a tidy-minded editor might cut it, say that too. Everything the app can do must remain reachable, so a capability may move behind a control but may not disappear; say where it would go.

## Done

The stopping point is your findings file, complete for every screen above, with a screenshot of your own behind every item, plus a short list at its top of the ten cuts you would make first. A partial walk with a note of what remains is not the stopping point.

Nothing here needs anyone's go-ahead: running headless Chrome, adding the invented resume and project to C's server through its own interface, and writing files in the folder the lead gives you. Remove what you add to C's server when you finish. Change nothing in any worktree, start or stop no server, and stop only the Chrome whose process id you recorded. Headless only: open no window on Ben's screen. Resume text is scrubbed, not anonymous: look at stored resumes only in `?redact` screenshots and never print a stored resume's text from an API response. Do the work yourself rather than handing parts to subagents.

Your final message goes to the lead, who has seen none of your walk. Lead with the single biggest cut, then your ten, then the path of the file, then anything you think the other two inspectors' goals will pull against.
