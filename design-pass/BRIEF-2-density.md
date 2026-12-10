# Resume Matcher design pass, part 2: less dense, and a search a person can just use

For Claude Fable 5.2 agents. The lead's message says which draft is yours.

## What happened, and what Ben said

Three Opus agents each built a full draft of this app's interface and reviewed one another over three rounds (`design-pass/BRIEF.md` is their brief; read it, because its boundaries, its screen table and its screenshot rule still bind you). Their reviews made the drafts correct and consistent. Then Ben, who owns the interface and whose taste decides, looked at drafts A and B and said:

- "A and B look extremely dense and difficult to view"
- "any chance that we can make them feel less dense"
- "if you are searching for a project shouldn't the search be a little more intuitive?"
- "redesign these pages to be more forgiving for the viewer. Information overload."

The agents who built these drafts spent hours inside them and stopped seeing how much is on each screen. You are here because you have not. Look at the draft the way a classmate will, on a projector, for a few seconds per screen, before you read any of its code.

## The task

Redesign your draft's pages so they are forgiving to look at, and make finding a project feel obvious. You own this draft's interface from here (the files under `app/static`, and what the draft added to `app/engine.py` and `app/server.py` for navigation), so its design is your call: restructure, merge or delete what you need to. The scoring code and the sign-in, session, host and origin checks are not yours and stay as they are.

**Less dense** means less on the screen at once, not the same content with more padding or larger type. For each screen decide the one thing it is for, give that the room, and put the rest one step away where a person who wants it will find it. Things Ben is likely reacting to, from the lead's own look at the screenshots: three panes of text side by side on the project page; a filter column of forty checkboxes with counts beside a five-column table; a number, count or label on nearly every line; rows carrying three or four facts each; small type throughout. Everything the app does stays reachable (the list is in `BRIEF.md`), but most of it does not need to be visible before someone asks.

**A search a person can just use** means someone who does not know NIH's vocabulary can type what is in their head (a disease, a method, a department, a few plain words about a topic, a grant number) and get sensible projects, with a plain reason each one matched. It should forgive word forms and small typing mistakes, offer something useful before anything is typed, and never dead-end on "no results" without a way forward. Searching by meaning is within reach if you want it: the engine already encodes text to compare with the stored project vectors (`Engine.add_match` shows how), and a search route that does this takes no part in ranking resumes. The hosted copy runs on one shared processor, so encode when the person pauses or presses Enter, not on every key.

Keep what the review rounds fixed: one grant is one row even when NIH lists it for two years, ranked resumes can be told apart, every count agrees once a person adds their own resume and the page says in words that theirs is now among those ranked, and adding a resume or project is reachable from every screen. The findings file for your draft (the lead gives its path) records all of it.

Your draft keeps its idea (A is the finder; B keeps the place you chose a project from within reach). If that idea is itself what makes it dense, change its form and say so in your report.

## Done

The stopping point is a redesigned draft that meets the definition of done in `BRIEF.md` for a build round: the full screen table captured into `review/shots/r4/` after your last change, each image opened and looked at by you, `app.check` and your updated `app/tests/drive.js` passing, the work committed on the draft's branch, and its server left running on its port. Write `review/round-4.md`: for each screen, what a person now sees first, what you removed or moved a step away, and what you think is still too much. A plan, or a list of what remains, is not the stopping point.

Before the first change, capture the current screens into `review/shots/r3-before/` so the lead can put before and after side by side.

## Working here

Nothing in this task needs anyone's go-ahead: editing files in your worktree, restarting the draft's server, running the checks, running headless Chrome and committing on the draft's branch are all yours to do. Pushing, merging, and touching anything outside your worktree are not part of the task. Install nothing. Do the work yourself rather than handing parts to subagents. The rest of the boundaries are in `BRIEF.md` (resume text is never read outside `?redact` screenshots; stop only processes whose id you recorded; headless only).

Your final message goes to the lead, who has seen none of your work. Lead with what the draft is like now in one sentence, then what you changed about density and about search, the path of the round file, and what you would still cut if it were up to you alone.
