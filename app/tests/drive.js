// Drives the real app in headless Chrome over the DevTools protocol. Resume text is masked (?redact).
// Usage: RM_BASE=http://127.0.0.1:8803 node app/tests/drive.js
// Starts its own headless Chrome on port 9343 (RM_DEBUG_PORT), profile under review/, and stops it at the end.
// It adds invented resumes and projects to the server, which holds them until it restarts.
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..'), FIX = path.join(__dirname, 'fixtures');
const CHROME = process.env.RM_BROWSER || (process.platform === 'darwin' ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe');
const PORT = Number(process.env.RM_DEBUG_PORT || 9343);
// ?eval shows the evaluation's marks (hand grades, nDCG@5), which most checks read; PLAIN is the site as a visitor first sees it.
const PLAIN = (process.env.RM_BASE || 'http://127.0.0.1:8803') + '/?redact';
const BASE = PLAIN + '&eval';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const results = [], errors = [];
const ok = (name, pass, extra) => { results.push((pass ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? '  [' + extra + ']' : '')); };

let chrome = null;   // stopped on every way out, an abort included
(async () => {
  const scratch = path.join(ROOT, 'review', 'drive');
  fs.mkdirSync(scratch, { recursive: true });
  // An invented file that only claims to be a PDF, to see what the page says about it.
  fs.writeFileSync(path.join(scratch, 'not-really.pdf'), '%PDF-1.4\n% invented test file\n');
  chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--remote-debugging-port=' + PORT, '--user-data-dir=' + path.join(ROOT, 'review', 'chrome-profile-drive'), 'about:blank'], { stdio: 'ignore' });
  fs.writeFileSync(path.join(ROOT, 'review', 'chrome-drive.pid'), String(chrome.pid));
  let target;
  for (let i = 0; i < 60 && !target; i++) { await sleep(250); try { target = (await (await fetch('http://127.0.0.1:' + PORT + '/json')).json()).find(t => t.type === 'page'); } catch (e) {} }
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);
  let n = 0, chooser = null; const waiting = {};
  ws.onmessage = m => {
    const d = JSON.parse(m.data);
    if (d.id && waiting[d.id]) { waiting[d.id](d); delete waiting[d.id]; }
    else if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.text + ' ' + JSON.stringify(d.params.exceptionDetails.exception && d.params.exceptionDetails.exception.description));
    else if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errors.push('console: ' + d.params.args.map(a => a.value).join(' '));
    else if (d.method === 'Page.fileChooserOpened') chooser = d.params;
  };
  const send = (method, params) => new Promise(r => { const id = ++n; waiting[id] = r; ws.send(JSON.stringify({ id, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.result.exceptionDetails) throw new Error(expr.slice(0, 80) + ' -> ' + JSON.stringify(r.result.exceptionDetails.exception)); return r.result.result.value; };
  const until = async (expr, ms = 8000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev('!!(' + expr + ')')) return true; await sleep(60); } return false; };
  const size = (w, h) => send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
  const go = async hash => { await ev('location.hash = ' + JSON.stringify(hash)); await sleep(450); };
  const click = sel => ev('document.querySelector(' + JSON.stringify(sel) + ').click()');
  const key = k => ev('document.dispatchEvent(new KeyboardEvent("keydown", {key: ' + JSON.stringify(k) + ', bubbles: true}))');
  const type = (sel, text) => ev('(function(){var i=document.querySelector(' + JSON.stringify(sel) + '); i.value=' + JSON.stringify(text) + '; i.dispatchEvent(new Event("input",{bubbles:true}));})()');
  const text = sel => ev('(document.querySelector(' + JSON.stringify(sel) + ')||{textContent:""}).textContent');
  const sheetHead = 'document.querySelector("#pane-sheet h2").textContent';
  // Chooses a file through the page's own button and the browser's file chooser.
  const choose = async (sel, file) => {
    chooser = null; await click(sel);
    for (let i = 0; i < 60 && !chooser; i++) await sleep(50);
    if (!chooser) return false;
    await send('DOM.setFileInputFiles', { files: [file], backendNodeId: chooser.backendNodeId });
    return true;
  };
  await send('Runtime.enable'); await send('Page.enable'); await send('DOM.enable');
  await send('Page.setInterceptFileChooserDialog', { enabled: true });
  await size(1500, 1000);
  const P = '#/p/4R01NS120922-02', E = '#/p/5U24TR004111-04';
  // A clean start keeps one holder token for this browser, so what an aborted run left on the server is still
  // this browser's to remove on the next run.
  const FRESH = 'localStorage.clear(); localStorage.setItem("rm.holder", JSON.stringify("drive-main-holder-01"))';
  // A second person: another browser context in the same Chrome, with local storage of its own as a second profile has.
  const second = async url => {
    const version = await (await fetch('http://127.0.0.1:' + PORT + '/json/version')).json();
    const bws = new WebSocket(version.webSocketDebuggerUrl);
    await new Promise(r => bws.onopen = r);
    let bn = 0; const bwait = {};
    bws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && bwait[d.id]) { bwait[d.id](d); delete bwait[d.id]; } };
    const bsend = (method, params, sessionId) => new Promise(r => { const id = ++bn; bwait[id] = r; bws.send(JSON.stringify({ id, method, params, sessionId })); });
    const context = (await bsend('Target.createBrowserContext', {})).result.browserContextId;
    const page = (await bsend('Target.createTarget', { url: url, browserContextId: context })).result.targetId;
    const session = (await bsend('Target.attachToTarget', { targetId: page, flatten: true })).result.sessionId;
    const ev2 = async expr => { const r = await bsend('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true, userGesture: true }, session); return r.result && r.result.result ? r.result.result.value : undefined; };
    const until2 = async (expr, ms = 8000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev2('!!(' + expr + ')')) return true; await sleep(60); } return false; };
    return { ev: ev2, until: until2, reload: () => bsend('Page.reload', {}, session), size: (w, h) => bsend('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false }, session), close: async () => { await bsend('Target.disposeBrowserContext', { browserContextId: context }); bws.close(); } };
  };

  // All projects: one row per grant, whatever years NIH lists it for; no row carries a year.
  await send('Page.navigate', { url: BASE + '#/projects' });
  await until('document.querySelectorAll(".brow").length > 100', 30000);
  await ev(FRESH); await send('Page.reload'); await sleep(800);
  ok('projects load, one row per grant', await until('document.querySelectorAll("#b-list .brow").length === 708', 30000), await ev('document.querySelectorAll("#b-list .brow").length'));
  const count = () => ev('((document.getElementById("b-n")||{}).textContent||"").split(" ")[0]');
  ok('the heading counts 708 grants, grouped by institute', await ev('/^708 ranked projects/.test(document.querySelector("#page h1").textContent) && document.querySelectorAll(".bg").length > 10'), await text('#page h1'));
  ok('ENACT is one row, and it carries no year', await ev('(function(){var r=Array.from(document.querySelectorAll("#b-list .brow")).filter(function(a){return /ENACT: Translating/.test(a.textContent)}); return r.length === 1 && !/2025|2026/.test(r[0].textContent);})()'));
  // A two-phase award keeps its serial number when the activity code changes: one grant, one row.
  ok('a two-phase award is one row', await ev('Array.from(document.querySelectorAll("#b-list .brow")).filter(function(a){return /The Pediatric Precision Sleep Network/.test(a.textContent)}).length === 1'));
  ok('awards with different serial numbers stay two rows, each with its number', await ev('Array.from(document.querySelectorAll("#b-list .brow")).filter(function(a){return /Clinical and Translational Science Institute/.test(a.textContent) && /UL1TR001857|UM1TR005993/.test(a.textContent)}).length === 2'));
  await type('#b-q', 'alzheimer'); await until('/match/.test(document.getElementById("b-n").textContent)'); const found = await count();
  ok('filter narrows', found !== '708' && found !== '0' && found !== '', found);
  await type('#b-q', '');
  await click('[data-pop="area"]'); await click('#pop-area [data-v="imaging"]'); await sleep(200); ok('kind of work narrows to imaging', await count() === '30', await count());
  // The projects that are not ranked: the last entry of the Kind of work menu (and the find box), not a link under the last row.
  ok('the 729 that are not ranked are named under the heading, and no link to them follows the last row', await ev('/729 more name no computing work/.test(document.querySelector(".b-also").textContent) && !!document.querySelector(".b-also [data-scope=stopped]") && !document.querySelector("#b-list [data-scope=stopped]")'));
  await click('[data-pop="area"]'); await click('#pop-area [data-v="stopped"]');
  ok('the Kind of work menu ends with the projects that are not ranked', await until('/^729 projects that name no computing work/.test(document.querySelector("#page h1").textContent) && document.querySelectorAll("#b-list .brow").length === 729') && await ev('/Not ranked/.test(document.querySelector("#pop-area [data-v=stopped]").textContent) && document.querySelector("#pop-area button:last-child").dataset.v === "stopped"'));
  await click('[data-scope="computational"]'); await until('/^All 708 projects/.test(document.querySelector("#page h1").textContent)');
  await click('[data-pop="area"]'); await click('#pop-area [data-v="stopped"]'); ok('the projects that are not ranked have their own list', await until('/^729 projects that name no computing work/.test(document.querySelector("#page h1").textContent) && document.querySelectorAll("#b-list .brow").length === 729'), await text('#page h1'));
  await click('.brow'); await until('document.querySelector(".sets--none")', 20000);
  ok('a project that is not ranked says so', await ev('/Not ranked: the description names no computing work/.test(document.querySelector(".sets--none").textContent) && document.querySelectorAll(".row").length === 0'));

  await go(P); ok('project: 5 real results', await until('document.querySelectorAll(".row").length === 5', 20000));
  ok('top result is the CSV top result', await ev('document.querySelector(".row").dataset.id') === '81042872');
  const order = () => ev('Array.from(document.querySelectorAll(".row")).map(e => e.dataset.id).join(",")');
  const base = await order();
  await click('[data-show="top"][data-n="10"]'); ok('show 10', await until('document.querySelectorAll(".row").length === 10'));
  ok('settings stay closed until asked for', await ev('document.getElementById("pop-w").hidden && document.getElementById("pop-mode").hidden'));
  await click('[data-pop="w"]'); ok('the score mix opens from the settings line', await ev('!document.getElementById("pop-w").hidden && document.querySelectorAll("#pop-w [role=radio]").length === 4'));
  ok('the brief opens short', await ev('document.getElementById("more-rest").hidden')); await click('[data-more="more-rest"]');
  ok('Read the rest shows the description', await ev('!document.getElementById("more-rest").hidden && !document.querySelector("[data-more=more-rest]")'));
  await click('[data-pop="w"]'); await click('#pop-w [data-v="1"]'); await sleep(700);
  ok('exact-only reorders, and the setting says so with a way back', (await order()) !== base && await ev('/exact terms only/.test(document.querySelector("[data-pop=w]").textContent) && !!document.querySelector("[data-reset=w]")'));
  await click('[data-pop="mode"]'); await click('#pop-mode [data-v="strict"]');
  ok('strict pool is 351', await until('/^351 of 2,483 resumes ranked/.test(document.querySelector(".sets__n").textContent)'));
  await click('[data-pop="mode"]'); await click('#pop-mode [data-v="allow_unknown"]'); await sleep(250);
  await click('[data-pop="w"]'); await click('#pop-w [data-v="0.25"]'); await sleep(250); await click('[data-show="top"][data-n="5"]');
  ok('back to the default order', await until('Array.from(document.querySelectorAll(".row")).map(e => e.dataset.id).join(",") === ' + JSON.stringify(base)));

  await click('.row__a');
  ok('resume opens', await until('document.querySelector("#pane-sheet") && /^Resume 81042872, 1st of 781$/.test(' + sheetHead + ')', 20000));
  await sleep(400);
  ok('evidence has highlights', await ev('document.querySelectorAll("#s-doc mark").length') > 0, await ev('document.querySelectorAll("#s-doc [data-pick]").length') + ' terms');
  ok('resume text is masked in this test', await ev('(function(){var c=document.querySelector(".ev__text").cloneNode(true); c.querySelectorAll("mark").forEach(m=>m.remove()); return !/[a-wyz0-9]/i.test(c.textContent);})()'));
  await key('k'); await sleep(500);
  ok('K keeps', await ev('document.querySelector(".row[data-on] .keep").getAttribute("aria-pressed") === "true" && document.querySelector("#s-keep").textContent === "On shortlist" && document.getElementById("badge").textContent === "1" && !!JSON.parse(localStorage.getItem("rm.kept"))["4R01NS120922-02"]'));
  await key('ArrowDown'); ok('arrow down opens the next', await until('location.hash.endsWith("/r/28396528") && /28396528/.test((document.querySelector("#pane-sheet h2")||{}).textContent)', 20000));
  ok('the numbers behind the score are one click away', await ev('document.querySelector("#pane-sheet .facts.nums").hidden')); await click('[data-nums]'); ok('Show the numbers opens them', await ev('!document.querySelector("#pane-sheet .facts.nums").hidden && /Similarity \\(cosine\\)/.test(document.querySelector("#pane-sheet .facts.nums").textContent) && /^\\d+% × 0\\.\\d\\d \\+ \\d+% × 0\\.\\d\\d = 0\\.\\d\\d\\./.test(document.querySelector("#pane-sheet .score__sum").textContent)'));
  ok('terms not found are listed on request', await ev('(function(){var m=document.getElementById("more-miss"); if(!m) return true; if(!m.hidden) return false; document.querySelector("[data-more=more-miss]").click(); return !m.hidden;})()'));
  ok('the sheet shows both parts of the score', await ev('!!document.querySelector(".part--e") && !!document.querySelector(".part--m") && /of 781/.test(document.querySelector(".part--m").textContent)'));
  const chips = await ev('document.querySelectorAll("#s-doc [data-pick]").length');
  if (chips > 1) { await click('#s-doc [data-pick="1"]'); ok('a term chip shows where that term is', await ev('!document.querySelector(".ev[data-ev=\\"1\\"]").hidden && document.querySelector(".ev[data-ev=\\"0\\"]").hidden && !!document.querySelector(".ev[data-ev=\\"1\\"] mark")')); }
  await click('[data-seg="tab"] [data-v="full"]'); await until('document.querySelector(".map__hit")');
  await click('.map__hit'); ok('on the full text, a mark on the map goes to that place', await until('!!document.querySelector(".fulltext mark.flash")'));
  ok('full text view', await ev('document.querySelector(".fulltext").textContent.length > 500'), 'education marked: ' + await ev('!!document.querySelector(".fulltext .edu")'));
  await key('Escape'); ok('Esc returns to the brief', await until('document.querySelector("#pane-brief") && !document.querySelector("#pane-sheet")'));

  // Keep the resume at rank 8 of 10, go back to 5 shown, then open it from the shortlist.
  await click('[data-show="top"][data-n="10"]'); await until('document.querySelectorAll(".row").length === 10');
  const eighth = await ev('document.querySelectorAll(".row")[7].dataset.id');
  await ev('document.querySelectorAll(".row .keep")[7].click()'); await click('[data-show="top"][data-n="5"]'); await until('document.querySelectorAll(".row").length === 5');
  await go('#/shortlist'); await until('document.querySelectorAll(".srow").length === 2');
  ok('the shortlist has one heading, and ranks kept from one year carry no year', await ev('document.querySelectorAll(".ss").length === 1 && !document.querySelector(".srow .row__rank small")'), await text('.ss h2'));
  await ev('document.querySelectorAll(".srow__a")[1].click()');
  ok('a kept resume outside the top 5 still opens, with its true rank', await until('document.querySelector("#pane-sheet") && /, 8th of 781$/.test(' + sheetHead + ') && document.querySelectorAll(".row").length === 6 && !!document.querySelector(".rl__gap")', 20000), eighth);
  await key('k');
  await go('#/shortlist'); ok('shortlist row', await until('document.querySelectorAll(".srow").length === 1'));
  await send('Page.reload'); ok('shortlist survives reload', await until('document.querySelectorAll(".srow").length === 1', 20000));
  await click('[data-drop]'); ok('remove empties it', await ev('/Nothing on the shortlist yet/.test(document.getElementById("page").textContent) && !document.getElementById("badge")'));
  // Resumes kept from both years of one grant: one heading, and here each rank says its year, or the two could not be told apart.
  await go(P); await until('document.querySelectorAll(".row .keep").length === 5', 20000);
  await ev('document.querySelectorAll(".row .keep")[0].click()');
  const otherYear = await ev('Array.from(document.querySelectorAll(".years__y")).map(function(a){return a.getAttribute("href")}).filter(function(h){return h !== location.hash})[0]');
  await go(otherYear); await until('location.hash === ' + JSON.stringify(otherYear) + ' && document.querySelectorAll(".row .keep").length === 5', 20000);
  await ev('document.querySelectorAll(".row .keep")[0].click()');
  await go('#/shortlist'); await until('document.querySelectorAll(".srow").length === 2');
  ok('two years of one grant kept: one heading, each rank with its year', await ev('document.querySelectorAll(".ss").length === 1 && Array.from(document.querySelectorAll(".srow .row__rank small")).map(function(y){return y.textContent}).join(",") === "2025,2026"'), await ev('Array.from(document.querySelectorAll(".srow .row__rank")).map(function(y){return y.textContent}).join(" | ")'));
  await click('[data-drop]'); await click('[data-drop]'); await until('/Nothing kept yet/.test(document.getElementById("page").textContent)');

  // A pasted project description (the examples are invented).
  await go('#/add/project'); await until('document.getElementById("a-text")');
  ok('the button waits for text', await ev('!document.getElementById("a-go")'));
  await click('.eg[data-eg="0"]'); ok('the text is read as it is written', await until('/Will rank/.test(document.getElementById("a-read").textContent) && document.querySelectorAll("#a-read [title^=\\"Found in\\"]").length === 4 && !!document.getElementById("a-go")', 20000));
  await click('#a-go');
  ok('pasted description ranks', await until('/#\\/p\\/m-[0-9a-f]{10}$/.test(location.hash) && document.querySelectorAll(".row").length === 5', 30000), await ev('location.hash'));
  const mid = await ev('location.hash.split("/")[2]');
  ok('it is listed as yours, in the rail and on the server', await ev('!!document.querySelector(".yi[href=\\"#/p/' + mid + '\\"]")') && await ev('fetch("/api/projects").then(function(r){return r.json()}).then(function(a){return a.filter(function(p){return p.yours}).length})') >= 1);
  await go('#/add/project'); await until('document.getElementById("a-text")'); await click('.eg[data-eg="3"]'); await until('document.querySelector("#a-read .add__say") && document.getElementById("a-go")', 20000); await click('#a-go');
  ok('café text is not ranked, and its page says why', await until('document.querySelector(".sets--none") && /names no computing work/.test(document.querySelector(".sets--none").textContent) && document.querySelectorAll(".row").length === 0', 30000));

  // A pasted resume (invented): read, placed in every project's list, opened inside one.
  await go('#/add/resume'); await until('document.getElementById("a-text")'); await click('.eg[data-eg="0"]');
  ok('a pasted resume is read as it is written', await until('/Degree/.test(document.getElementById("a-read").textContent) && !!document.getElementById("a-go")', 20000));
  await click('#a-go');
  ok('it is placed in the project lists, one row per grant', await until('/#\\/r\\/r-[0-9a-f]{10}$/.test(location.hash) && document.querySelectorAll(".prow").length === 10', 60000), await text('#plh h1'));
  ok('the bands count each of the 708 grants once', await ev('(document.querySelector(".bands__bar").getAttribute("aria-label").match(/: \\d+/g)||[]).reduce(function(s,b){return s + Number(b.slice(2))}, 0)') === 708);
  ok('the heading counts its places out of 708 projects, and each row says which terms it shares', await ev('/, of 708 projects$/.test(document.querySelector("#plh h1").textContent) && Array.from(document.querySelectorAll(".prow small")).filter(function(s){return /shares /.test(s.textContent)}).length === 10'));
  // The tenth row down, where other resumes rank above it.
  await ev('document.querySelectorAll(".prow")[9].click()');
  ok('it opens inside a project list at its own rank', await until('document.querySelector("#pane-sheet.why--you") && document.querySelector(".row--you[data-on]") && /^Your resume, \\d+\\w\\w of 782$/.test(' + sheetHead + ')', 30000));
  ok('a pasted resume is told what would move it up', await ev('!!document.querySelector(".part--lack") && /What would move it up/.test(document.querySelector(".part--lack").textContent)'));
  await go('#/add/resume'); await until('document.getElementById("a-text")'); await click('.eg[data-eg="2"]'); await until('document.querySelector("#a-read .add__say") && document.getElementById("a-go")', 20000); await click('#a-go');
  ok('a degree outside computing is not ranked for any project', await until('/Not ranked for any project/.test((document.getElementById("plh")||{}).textContent||"")', 60000));

  // Bringing your own files: a Word resume chosen with the button goes straight to its result, and so does a text project dropped on the text box.
  await go('#/'); await ev(FRESH); await send('Page.reload'); await until('document.querySelector(".bring")', 30000);
  ok('the first screen asks for a resume or a project', await ev('document.querySelectorAll("[data-choose]").length >= 2 && !!document.querySelector(".bring")'));
  ok('a fake PDF is refused in plain words', await choose('[data-choose="resume"]', path.join(scratch, 'not-really.pdf')) && await until('location.hash === "#/add/resume" && /PDF/.test(((document.querySelector(".filebar__err")||{}).textContent)||"")', 20000), await text('.filebar__err'));
  ok('a chosen .docx resume goes straight to its result', await choose('[data-choose="resume"]', path.join(FIX, 'invented-resume.docx')) && await until('/#\\/r\\/r-[0-9a-f]{10}$/.test(location.hash) && document.querySelectorAll(".prow").length > 0 && /invented-resume\\.docx/.test(document.getElementById("pl-name").textContent)', 60000), await ev('location.hash'));
  const rid = await ev('location.hash.split("/")[2]');
  ok('it is listed as theirs in the rail', await until('/invented-resume\\.docx/.test((document.querySelector(".yi[href=\\"#/r/' + rid + '\\"]")||{}).textContent||"")', 30000));
  await click('[data-rename]'); await until('document.getElementById("pl-rename")');
  await ev('(function(){var i=document.getElementById("pl-rename"); i.value="Invented resume, renamed"; i.dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",bubbles:true}));})()');
  ok('it can be renamed', await until('/Invented resume, renamed/.test(document.getElementById("pl-name").textContent) && /Invented resume, renamed/.test(document.querySelector(".yi[href=\\"#/r/' + rid + '\\"]").textContent)'));
  await go(E); await until('document.querySelectorAll(".row").length >= 5 && document.querySelector(".row--you") && document.querySelector(".years__y[aria-current] .years__you")', 20000);
  const you = await ev('(function(){var t=document.querySelector(".years__y[aria-current] .years__you"), r=document.querySelector(".row--you .row__rank b"); return t && r ? (t.textContent.match(/(\\d+)/)||[])[1] + "|" + r.textContent : "";})()');
  ok('it is in every project list at its true rank, marked as theirs', !!you && you.split('|')[0] === you.split('|')[1], you);
  await click('[data-made]');
  ok('every count on the page includes it: 782 ranked, of 2,484, and no banner repeats the row', await ev('/^782 of 2,484 resumes ranked/.test(document.querySelector(".sets__n").textContent) && !document.getElementById("made").hidden && /782 of 2,484 are ranked/.test(document.getElementById("made").textContent) && !document.querySelector(".you")'), await text('.sets__n'));
  await click('[data-made]');
  ok('both years are in the switch, each with its rank', await ev('document.querySelectorAll(".years__y").length === 2 && Array.from(document.querySelectorAll(".years__y")).every(function(y){return /^\\d+(st|nd|rd|th)$/.test((y.querySelector(".years__you")||{}).textContent||"")})'), await text('.years'));
  // A change of mix moves the resume; the open year's tab must move with the list, without a reload.
  const tabAndList = '(function(){var t=document.querySelector(".years__y[aria-current] .years__you"), y=document.querySelector(".row--you .row__rank b"); var a=t && (t.textContent.match(/(\\d+)/)||[])[1], b=y && y.textContent; return a && b ? a + "|" + b : "";})()';
  const tabBefore = await ev(tabAndList);
  await click('[data-pop="w"]'); await click('#pop-w [data-v="1"]');
  ok('after a change of mix the year tab gives the list\'s new rank', await until('(function(){var v=' + tabAndList + '; return v && v !== ' + JSON.stringify(tabBefore) + ' && v.split("|")[0] === v.split("|")[1];})()', 20000), tabBefore + ' then ' + await ev(tabAndList));
  await click('[data-pop="w"]'); await click('#pop-w [data-v="0.25"]');
  ok('and back again', await until('(function(){var v=' + tabAndList + '; return v === ' + JSON.stringify(tabBefore) + ';})()', 20000), await ev(tabAndList));
  await send('Page.reload'); await sleep(800);
  ok('it survives a reload', await until('!!document.querySelector(".row--you") && !!document.querySelector(".yi[href=\\"#/r/' + rid + '\\"]")', 30000));
  await key('/'); await until('document.getElementById("j-q")');
  ok('before anything is typed the finder lists where you have been and the graded projects', await until('/Recent/.test(document.getElementById("j-list").textContent) && /Graded by hand/.test(document.getElementById("j-list").textContent)', 20000));
  await type('#j-q', 'enact'); await until('document.querySelector(".jo mark")');
  ok('the finder finds ENACT', /ENACT/.test(await text('.jo[aria-selected="true"]')));
  await type('#j-q', 'phenotyping'); await until('/phenotyping/i.test((document.querySelector(".jo__s")||{}).textContent||"")', 20000);
  ok('the finder also matches descriptions, with the passage', await ev('/Description/.test(document.getElementById("j-list").textContent) && /phenotyping/i.test(document.querySelector(".jo__s").textContent)'));
  await key('Escape'); ok('Esc closes it', await ev('!document.getElementById("j-q")'));
  // A project file dropped on the text box of the project page is read as a project, not as a resume, and goes straight to its list.
  await go('#/add/project'); await until('document.getElementById("a-text")');
  const projectText = fs.readFileSync(path.join(FIX, 'invented-project.txt'), 'utf8');
  await ev('(function(){var dt=new DataTransfer(); dt.items.add(new File([' + JSON.stringify(projectText) + '], "invented-project.txt", {type:"text/plain"})); window.dispatchEvent(new DragEvent("dragenter",{dataTransfer:dt,bubbles:true})); document.getElementById("a-text").dispatchEvent(new DragEvent("drop",{dataTransfer:dt,bubbles:true,cancelable:true}));})()');
  ok('a .txt project dropped on the text box goes straight to its list', await until('/#\\/p\\/m-[0-9a-f]{10}$/.test(location.hash) && /invented-project\\.txt/.test((document.querySelector(".ph__meta")||{}).textContent||"")', 60000), await ev('location.hash'));
  ok('the uploaded project opens like any other, with its own list', await until('/#\\/p\\/m-[0-9a-f]{10}$/.test(location.hash) && document.querySelectorAll(".row").length >= 5 && !!document.querySelector(".ph .youtag")', 60000));
  const pid = await ev('location.hash.split("/")[2]');
  ok('it is in the rail as theirs', await ev('!!document.querySelector(".yi[href=\\"#/p/' + pid + '\\"]")'));
  await key('/'); await until('document.getElementById("j-q")'); await type('#j-q', 'readmission'); await until('document.querySelector(".jo mark")', 20000);
  ok('the finder finds it, marked as theirs', await ev('!!Array.from(document.querySelectorAll(".jo")).find(function(o){return o.getAttribute("href")==="#/p/' + pid + '" && !!o.querySelector(".youtag")})'));
  await key('Escape');
  // An item this browser added that the server does not hold.
  await ev('localStorage.setItem("rm.mine", JSON.stringify(JSON.parse(localStorage.getItem("rm.mine")).concat([{id:"r-00000000aa",kind:"resume",name:"older-resume.docx",text:"Invented text.",added:1}])))');
  await send('Page.reload'); await sleep(800);
  ok('the page says plainly when the server no longer holds something', await until('/no longer on the server/.test((document.querySelector(".banner")||{}).textContent||"") && !!document.querySelector(".yi--lost")', 30000), await text('.banner'));
  await click('[data-forget]'); ok('and it can be dropped', await until('!document.querySelector(".banner") && !document.querySelector(".yi--lost")'));
  await go('#/'); await until('document.querySelector(".desk")', 20000);
  await click('[data-remove="' + rid + '"]');
  // Gone from this browser. Whether the server lets the text go depends on who else holds it, which is checked below.
  ok('a resume can be removed', await until('!document.querySelector(".yi[href=\\"#/r/' + rid + '\\"]")', 20000) && await ev('!JSON.parse(localStorage.getItem("rm.mine")).some(function(m){return m.id === "' + rid + '"})'));
  ok('removing offers an undo', await until('!document.getElementById("toast").hidden && !!document.querySelector("#toast [data-toast]")'));
  await click('#toast [data-toast]');
  ok('undo brings it back under the same name', await until('/is back/.test(document.getElementById("toast").textContent) && /Invented resume, renamed/.test((document.querySelector(".yi[href=\\"#/r/' + rid + '\\"]")||{}).textContent||"")', 30000));
  await click('[data-remove="' + rid + '"]'); await until('!document.querySelector(".yi[href=\\"#/r/' + rid + '\\"]")', 20000);
  await click('[data-remove="' + pid + '"]');
  ok('a project can be removed', await until('!document.querySelector(".yi[href=\\"#/p/' + pid + '\\"]")', 20000));

  // Two people add the same text (an item's id comes from its text, so they share one copy on the server).
  // One removing it must leave the other's: still under Yours and inside a project, with no lost-item band.
  // The text is this run's own (a made-up word at its end, in letters so it is not taken for a phone number),
  // so nobody else holds it and the server's side can be checked.
  const sameText = fs.readFileSync(path.join(FIX, 'invented-resume.txt'), 'utf8') + '\nReference ' + Date.now().toString(36).replace(/\d/g, d => 'ghijklmnop'[d]);
  const addEg = '(function(){var i=document.getElementById("a-text"); i.value=' + JSON.stringify(sameText) + '; i.dispatchEvent(new Event("input",{bubbles:true}));})()', placedAt = '/^#\\/r\\/r-[0-9a-f]{10}$/.test(location.hash)';
  await go('#/add/resume'); await until('document.getElementById("a-text")'); await ev(addEg); await until('document.getElementById("a-go")', 20000); await click('#a-go'); await until(placedAt, 60000);
  const shared = await ev('location.hash.split("/")[2]');
  const two = await second(BASE + '#/add/resume');
  await two.until('document.getElementById("a-text")', 30000); await two.ev(addEg); await two.until('document.getElementById("a-go")', 20000); await two.ev('document.getElementById("a-go").click()'); await two.until(placedAt, 60000);
  const tokens = [await ev('JSON.parse(localStorage.getItem("rm.holder"))'), await two.ev('JSON.parse(localStorage.getItem("rm.holder"))')];
  ok('two browsers that add the same text share its id, each under a token of its own', await two.ev('location.hash.split("/")[2]') === shared && /^[0-9a-f]{32}$/.test(tokens[1] || '') && tokens[0] !== tokens[1], shared);
  await go('#/'); await until('document.querySelector(".desk")', 20000); await click('[data-remove="' + shared + '"]'); await until('!document.querySelector(".yi[href=\\"#/r/' + shared + '\\"]")', 20000);
  await two.reload(); await sleep(800); await two.ev('location.hash = "#/"');
  ok('one of them removing it leaves the other\'s under Yours, with no band', await two.until('document.querySelector(".desk .mi__fit") && document.querySelector(".yi[href=\\"#/r/' + shared + '\\"]") && !document.querySelector(".banner") && !document.querySelector(".mi--lost, .yi--lost")', 30000));
  await two.ev('location.hash = ' + JSON.stringify(E));
  ok('and still ranked inside a project', await two.until('document.querySelector("#rl .row--you") && !document.querySelector(".banner")', 30000));
  await two.ev('location.hash = "#/"'); await two.until('document.querySelector(".desk [data-remove]")', 20000); await two.ev('document.querySelector(".desk [data-remove=\\"' + shared + '\\"]").click()');
  ok('when the last of them removes it the server lets it go', await two.until('!document.querySelector(".yi")', 20000) && await ev('fetch("/api/mine?ids=' + shared + '").then(function(r){return r.json()}).then(function(a){return Array.isArray(a) && a.length === 0})'));
  await two.close();
  // The server loses what an open page added (as a restart does): the page says so when it is come back to, with no reload.
  await go('#/add/resume'); await until('document.getElementById("a-text")'); await ev(addEg); await until('document.getElementById("a-go")', 20000); await click('#a-go'); await until(placedAt, 60000);
  await go(E); await until('document.querySelector("#rl .row--you")', 20000);
  await ev('fetch("/api/resume-remove", {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({id: "' + shared + '", holder: JSON.parse(localStorage.getItem("rm.holder"))})}).then(function(r){return r.ok})');
  await ev('window.dispatchEvent(new Event("focus"))');
  ok('an open page notices that the server lost its resume when the tab is come back to', await until('/no longer on the server/.test((document.querySelector(".banner")||{}).textContent||"") && !!document.querySelector(".yi--lost") && !document.querySelector("#rl .row--you")', 20000));
  await click('[data-forget]'); await until('!document.querySelector(".banner")');

  // The graded project used in the demo. The hand grades need app/cache/grades.json, which travels with the data bundle.
  await ev(FRESH); await send('Page.reload'); await sleep(800); await go(E); await until('document.querySelectorAll(".row").length === 5', 20000);
  ok('rows carry their heaviest terms', await ev('Array.from(document.querySelectorAll(".row__terms")).every(e => e.textContent.trim().length > 0)'));
  ok('terms to look for lead with the rarest', await ev('document.querySelector("#pane-brief .chip").textContent') === 'clinical decision making');
  ok('the description pane says a resume can be opened, and keeps what the ranker reads closed', await ev('/Click a resume/.test((document.querySelector("#pane-brief .brief__say")||{}).textContent||"") && document.querySelector("#pane-brief details.reads") && !document.querySelector("#pane-brief details.reads").open'));
  ok('a graded project shows its grades and its nDCG@5', await ev('document.querySelectorAll(".row .gr").length === 5 && /0\\.90/.test(document.getElementById("ndcg").textContent)'), await text('#ndcg'));
  ok('with no resume added, nothing stands above the list', await ev('!document.querySelector(".you") && !document.querySelector(".years__you") && document.querySelector("#listcol .row") === document.querySelector(".row")'));
  await click('[data-pop="w"]'); ok('the mix opens from the settings line', await ev('!document.getElementById("pop-w").hidden'));
  await key('Escape'); ok('Esc closes the setting', await ev('document.getElementById("pop-w").hidden'));
  const rankWidth = 'Math.round(document.querySelector("#rl .row__rank").getBoundingClientRect().width)', widthBefore = await ev(rankWidth);
  await click('[data-pop="w"]'); await click('#pop-w [data-v="1"]'); ok('a change of mix says on each row where it was', await until('document.querySelectorAll(".row .row__was").length > 0 && /^(was \\d+\\w\\w|was below 20th)$/.test(document.querySelector(".row .row__was").textContent)'), await text('.row .row__was'));
  ok('the notes leave the rank column the width it was', await ev(rankWidth) === widthBefore, widthBefore);
  // Kept at one mix, then the mix put back: the shortlist shows the rank the resume has now, the one its row opens at.
  const keptRid = await ev('document.querySelector("#rl .row").dataset.id');
  await click('#rl .row .keep'); await click('[data-reset="w"]'); await until('!document.querySelector("[data-reset]")', 20000);
  await go('#/shortlist'); await until('document.querySelector(".srow") && !/…/.test(document.querySelector(".srow .row__rank b").textContent)', 20000);
  const rankNow = await ev('fetch("/api/rank?id=5U24TR004111-04&top=5&mode=allow_unknown&w=0.25&include=' + keptRid + '").then(function(r){return r.json()}).then(function(r){var x=r.results.concat(r.also||[]).filter(function(x){return x.id==="' + keptRid + '"})[0]; return x ? String(x.rank) : ""})');
  ok('the shortlist shows a kept resume at its rank under the settings in force now', rankNow !== '' && rankNow !== '1' && await text('.srow .row__rank b') === rankNow, await text('.srow .row__rank b') + ' / ' + rankNow);
  await click('[data-drop]'); await go(E); await until('document.querySelectorAll("#rl .row").length === 5', 20000);
  await click('[data-pop="w"]'); await click('#pop-w [data-v="1"]'); await until('document.querySelector(".row .row__was")');
  await click('[data-reset="w"]'); ok('Reset puts the mix back, and the notes clear at the defaults', await until('!document.querySelector(".row .row__was") && !document.querySelector("[data-reset]") && /25% exact, 75% meaning/.test(document.querySelector("[data-pop=w]").textContent)', 20000));
  // The mix as a slider: the list re-ranks while it moves, and the menu stays open until it is left.
  const slideTo = n => ev('(function(){var r=document.getElementById("mix-range"); r.focus(); r.value=' + n + '; r.dispatchEvent(new Event("input",{bubbles:true}));})()');
  const firstRow = () => ev('(document.querySelector("#rl .row")||{dataset:{}}).dataset.id || ""');
  const atDefault = await firstRow();
  await click('[data-pop="w"]'); await slideTo(100);
  ok('sliding the mix to exact terms re-ranks the list while the menu is open', await until('document.querySelector(".row .row__was") && !document.getElementById("pop-w").hidden && /exact terms only/.test(document.querySelector("[data-pop=w]").textContent)', 20000) && await firstRow() !== atDefault, await text('#ndcg'));
  await slideTo(40); await ev('document.getElementById("mix-range").dispatchEvent(new Event("change",{bubbles:true}))');
  ok('a mix between the measured four is named on the settings line, with Reset, and the slider keeps the menu open', await until('/40% exact, 60% meaning/.test(document.querySelector("[data-pop=w]").textContent) && document.querySelector("[data-reset=w]") && !document.getElementById("pop-w").hidden && document.activeElement.id === "mix-range" && !document.querySelector("#pop-w [aria-checked=true]")', 20000));
  await slideTo(25); await ev('document.getElementById("mix-range").dispatchEvent(new Event("change",{bubbles:true}))');
  ok('sliding back to the default puts the first list back and drops Reset', await until('!document.querySelector(".row .row__was") && !document.querySelector("[data-reset]") && /25% exact, 75% meaning/.test((document.querySelector("#pop-w [aria-checked=true]")||{}).textContent||"")', 20000) && await firstRow() === atDefault);
  await key('Escape');
  // A quick drag with a resume open: two moves and the release arrive together, as a fast hand sends them. The
  // opened resume's panel must end on the rank its row has, not the one from before the drag.
  await go(E + '/r/26585242'); await until('/3rd of/.test((document.querySelector("#pane-sheet h2")||{}).textContent||"")', 20000);
  await click('[data-pop="w"]');
  await ev('(function(){var r=document.getElementById("mix-range"); r.focus(); r.value=55; r.dispatchEvent(new Event("input",{bubbles:true})); r.value=100; r.dispatchEvent(new Event("input",{bubbles:true})); r.dispatchEvent(new Event("change",{bubbles:true}));})()');
  ok('after a quick drag the opened resume shows its new rank and score', await until('/2nd of/.test((document.querySelector("#pane-sheet h2")||{}).textContent||"") && (document.querySelector("#rl .row[data-on] .row__rank b")||{}).textContent === "2" && !document.getElementById("pop-w").hidden && !!document.querySelector("[data-reset]")', 20000), await text('#pane-sheet h2'));
  await size(1280, 720); await sleep(400);
  ok('at 1280 wide the settings stay on one line when Reset appears', await ev('(function(){var k=[].slice.call(document.getElementById("sets").children).map(function(c){return c.getBoundingClientRect().top;}); return Math.max.apply(null,k) - Math.min.apply(null,k) < 12;})()'));
  await size(1500, 1000);
  await click('#pop-w [data-v="0.25"]'); await until('!document.querySelector("[data-reset]")', 20000); await go(E); await sleep(400);
  // A project without hand grades: its rows keep their bars (the bar's column once existed only beside a grade dot).
  await go('#/p/5U24TR004111-05'); await until('document.querySelectorAll("#rl .row").length === 5', 20000);
  const barWidths = 'Array.from(document.querySelectorAll("#rl .row__score .bar")).map(function(b){return Math.round(b.getBoundingClientRect().width)})';
  ok('an ungraded project\'s rows have a visible bar', await ev('!document.querySelector("#rl .gr") && ' + barWidths + '.length === 5 && ' + barWidths + '.every(function(w){return w >= 40})'), await ev(barWidths + '.join(",")'));
  await go(E); await until('document.querySelectorAll("#rl .row").length === 5 && document.querySelectorAll("#rl .gr").length === 5', 20000);
  await size(1280, 720); await sleep(400);
  ok('on a 1280 by 720 screen the list starts within 250 px and five whole rows show', await ev('(function(){var r=Array.from(document.querySelectorAll("#rl .row")).map(function(x){return x.getBoundingClientRect()}); return r.length === 5 && r[0].top <= 250 && r[4].bottom <= innerHeight;})()'), await ev('Math.round(document.querySelector("#rl .row").getBoundingClientRect().top) + " to " + Math.round(document.querySelectorAll("#rl .row")[4].getBoundingClientRect().bottom)'));
  await go(E + '/r/26585242');
  ok('the open resume is in view with its rank', await until('document.querySelector("#pane-sheet") && /, 3rd of 781$/.test(' + sheetHead + ') && document.querySelector("#pane-sheet").getBoundingClientRect().top < 400', 20000));
  ok('the closest passages are shown', await until('document.querySelectorAll(".near__row").length === 3', 30000));
  await size(1500, 1000);
  await click('#s-vs'); ok('two resumes open side by side', await until('document.querySelectorAll(".vs__col").length === 2 && /ranks above/.test(' + sheetHead + ')', 20000));
  await go(E + '/compare'); ok('the three rankers are compared, across the page', await until('document.querySelectorAll(".cmp__col").length === 3 && document.querySelectorAll("#cmp-lines path").length > 0 && getComputedStyle(document.querySelector(".listcol")).display === "none"', 20000));
  // Every degree headline shows whole at 1280 by 720, wrapping as it needs; the page may scroll.
  await size(1280, 720); await sleep(400);
  const cutHeads = '(function(){var b=Array.from(document.querySelectorAll(".cmp__who b")); return b.length + "|" + b.filter(function(e){return e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1 || getComputedStyle(e).textOverflow === "ellipsis"}).length + "|" + b.filter(function(e){return e.getBoundingClientRect().height > 30}).length})()';
  ok('no degree headline in the three rankers is cut at 1280 by 720', /^24\|0\|[1-9]/.test(await ev(cutHeads)), await ev(cutHeads) + ' (headlines | cut | on more than one line)');
  await size(1500, 1000);
  // The find box: filler words dropped, the closest matches when no project has every word, a spelling fallback, best first.
  await key('/'); await until('document.getElementById("j-q")');
  const jl = 'document.getElementById("j-list").textContent';
  await type('#j-q', 'the ENACT one');
  ok('the find box drops filler words', await until('!/Recent/.test(' + jl + ') && /^ENACT: Translating/.test((document.querySelector(".jo .jo__t")||{}).textContent||"") && !/No project/.test(' + jl + ')', 10000), await text('.jo .jo__t'));
  await type('#j-q', 'which projects use deep learning on MRI');
  ok('words of asking are not searched for', await until('Array.from(document.querySelectorAll("#j-list mark")).some(function(x){return /^mri$/i.test(x.textContent)})', 10000) && await ev('!Array.from(document.querySelectorAll("#j-list mark")).some(function(x){return /^(which|projects?|use[sd]?|using|on)$/i.test(x.textContent)})'), await text('.jo .jo__t'));
  // "use" straight after a searched word is part of the phrase, and projects with the phrase come before those with the words apart.
  await type('#j-q', 'substance use');
  const phrase = '(function(){var r=Array.from(document.querySelectorAll("#j-list .jo")).map(function(e){return e.textContent}); return r.length + "|" + r.slice(0, 10).filter(function(t){return /substance\\W+use/i.test(t)}).length + "|" + r.slice(0, 20).filter(function(t){return /liquid substance|gray substance/i.test(t)}).length})()';
  ok('"substance use" is searched as a phrase, and the projects that have it come first', await until('Array.from(document.querySelectorAll("#j-list mark")).some(function(x){return /^use$/i.test(x.textContent)})', 10000) && /^30\|10\|0$/.test(await ev(phrase)), await ev(phrase) + ' (listed | of the first ten with the phrase | "liquid substance" rows in the first twenty)');
  await type('#j-q', 'the');
  ok('a lone "the" is nothing to look for', await until('/Nothing to look for/.test(' + jl + ') && !document.querySelector(".jo")', 10000), await ev(jl));
  await type('#j-q', 'wearable sensors for sleep');
  // Of the projects with all but one of the words, the first has the rarest word, and its title has another.
  const nearFirst = '(function(){var els=Array.from(document.querySelectorAll("#j-list .fsay, #j-list .jo")), at=els.findIndex(function(e){return /all but one/.test(e.textContent)}); return at >= 0 && els[at + 1] ? els[at + 1].textContent : "";})()';
  ok('among near matches the rarer words come first', await until('/With all but one of the words/.test(' + jl + ')', 10000) && /wearable/i.test(await ev(nearFirst)) && /^Developing Accessible Sleep EEG/.test(await ev(nearFirst)), (await ev(nearFirst)).slice(0, 60));
  ok('when no project has every word it lists the closest', await until('/With all but one of the words/.test(' + jl + ') && document.querySelectorAll(".jo").length > 2', 10000), await ev('document.querySelectorAll(".jo").length') + ' rows');
  await type('#j-q', 'alzhiemers');
  ok('a misspelling falls back to the nearest word, and says so', await until('/No project has “alzhiemers”; showing alzheimers/.test(' + jl + ') && /alzheimer/i.test((document.querySelector(".jo mark")||{}).textContent||"")', 10000), await text('#j-list .fsay'));
  await type('#j-q', 'readmission'); await until('/readmission/i.test((document.querySelector(".jo mark")||{}).textContent||"")', 10000);
  const firsts = await ev('(function(){var out=[], els=document.querySelectorAll("#j-list .jg, #j-list .fsay, #j-list .jo"); for (var i=0;i<els.length;i++){ var e=els[i]; if (!e.classList.contains("jo")) { if (/^Not ranked/.test(e.textContent)) break; continue; } out.push(e.querySelector(".jo__t mark") ? "t" : "d"); } return out.join("");})()');
  ok('matches are listed best first: in the title, then in the description', /^t+d+$/.test(firsts), firsts);
  await key('Escape');
  await go('#/p/does-not-exist'); ok('missing project page', await until('/Project not found/.test(document.getElementById("page").textContent)', 20000));
  await go('#/how'); ok('how it ranks', await until('document.querySelectorAll(".hs").length === 5 && document.querySelectorAll(".nbar:not(.nbar--axis)").length === 4'));
  await size(820, 1100);
  // At 820 the list sits above the resume: opening one scrolls it to below the project bar, heading and buttons in view.
  await go(E); await until('document.querySelectorAll(".row__a").length === 5', 20000); await sleep(300);
  await ev('document.querySelectorAll(".row__a")[2].click()');
  await until('document.querySelector("#pane-sheet h2") && document.getElementById("s-keep")', 20000); await sleep(800);
  const underBar = '(function(){var b=document.getElementById("pbar").getBoundingClientRect(), h=document.querySelector("#pane-sheet h2").getBoundingClientRect(), k=document.getElementById("s-keep").getBoundingClientRect(); return !document.getElementById("pbar").hidden && h.top >= b.bottom && k.top >= b.bottom && k.bottom < innerHeight;})()';
  ok('at 820 an opened resume\'s heading and buttons are below the project bar', await ev(underBar), await ev('Math.round(document.getElementById("pbar").getBoundingClientRect().bottom) + " / " + Math.round(document.querySelector("#pane-sheet h2").getBoundingClientRect().top)'));
  for (const h of ['#/', P, E + '/r/26585242', E + '/compare', '#/projects', '#/add/resume', '#/how']) {
    await go(h); await sleep(900);
    ok('no horizontal overflow at 820 wide on ' + h, await ev('document.documentElement.scrollWidth <= window.innerWidth && document.getElementById("main").scrollWidth <= document.getElementById("main").clientWidth + 1'), await ev('document.documentElement.scrollWidth + "/" + document.getElementById("main").scrollWidth'));
  }
  // Found on the hosted site, 2026-12-09. A removed project takes its shortlist with it; a second tab's changes
  // are taken up, so this tab's next save does not undo them; and the tab's title names the page.
  await size(1280, 720);
  await go('#/add/project'); await until('document.getElementById("a-text")'); await click('.eg[data-eg="1"]'); await until('!!document.getElementById("a-go")', 20000); await click('#a-go');
  await until('/#\\/p\\/m-[0-9a-f]{10}$/.test(location.hash) && document.querySelectorAll("#rl .row").length >= 5', 30000);
  const madeId = (await ev('location.hash')).slice(4);
  await click('#rl .row .keep'); await until('!!(JSON.parse(localStorage.getItem("rm.kept")||"{}")["' + madeId + '"])');
  // Another browser added the same example, so the server goes on holding it after this one removes it.
  await ev('fetch("/api/mine?ids=' + madeId + '&holder=drivesecondbrowser").then(function(r){return r.status;})');
  await click('.ph__acts [data-remove]'); await until('location.hash === "#/" || location.hash === ""', 20000);
  ok('a removed project takes its kept resumes off the shortlist', await until('!(JSON.parse(localStorage.getItem("rm.kept")||"{}")["' + madeId + '"])', 8000));
  await go('#/p/' + madeId);
  ok('a removed project stays removed at its old address, though another browser still holds it', await until('/Project removed/.test((document.querySelector(".ph__title")||{}).textContent||"")', 10000), await text('.ph__main'));
  await ev('fetch("/api/match-remove",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:"' + madeId + '",holder:"drivesecondbrowser"})}).then(function(r){return r.status;})');
  await go(E); await until('document.querySelectorAll("#rl .row").length >= 5', 20000);
  ok('the tab is titled with the page it shows', /^ENACT.* · Resume Matcher$/.test(await ev('document.title')), await ev('document.title'));
  await click('#rl .row .keep'); await until('Object.keys(JSON.parse(localStorage.getItem("rm.kept")||"{}")).length === 1');
  // What another tab would do: empty the shortlist in the browser's store, which tells this tab so.
  await ev('(function(){localStorage.setItem("rm.kept","{}"); window.dispatchEvent(new StorageEvent("storage",{key:"rm.kept"}));})()');
  await go('#/how'); await go(E + '/r/26585242'); await until('document.querySelector("#pane-sheet h2")', 20000); await key('K'); await sleep(300);
  ok('a change made in another tab is taken up, and the next save here keeps it', await ev('(function(){var k=JSON.parse(localStorage.getItem("rm.kept")||"{}"), ids=[]; Object.keys(k).forEach(function(p){ids=ids.concat(Object.keys(k[p].items));}); return ids.length === 1 && ids[0] === "26585242";})()'), await ev('localStorage.getItem("rm.kept").slice(0,120)'));
  await key('K'); await sleep(300);
  // A phone, 390 wide: nothing scrolls sideways, an opened resume's name has the full width, and the score mix
  // opens at the foot of the screen with the top of the list in view above it.
  await size(390, 844);
  for (const h of ['#/', E, E + '/r/26585242', E + '/compare', '#/projects', '#/add/resume', '#/how', '#/shortlist']) {
    await go(h); await sleep(900);
    ok('no horizontal overflow at 390 wide on ' + h, await ev('document.documentElement.scrollWidth <= window.innerWidth && document.getElementById("main").scrollWidth <= document.getElementById("main").clientWidth + 1'), await ev('document.documentElement.scrollWidth + "/" + document.getElementById("main").scrollWidth'));
  }
  await go(E + '/r/26585242'); await until('document.querySelector("#pane-sheet h2")', 20000);
  ok('at 390 an opened resume\'s name is on one line, with its buttons under it', await ev('(function(){var h=document.querySelector("#pane-sheet h2").getBoundingClientRect(), a=document.querySelector(".wh__acts").getBoundingClientRect(); return h.height < 40 && a.top >= h.bottom;})()'), await ev('Math.round(document.querySelector("#pane-sheet h2").getBoundingClientRect().height) + " high"'));
  await go(E); await until('document.querySelectorAll("#rl .row").length >= 5', 20000);
  await click('[data-pop="w"]'); await sleep(400);
  ok('at 390 the score mix opens at the foot of the screen and the first row is in view above it', await ev('(function(){var p=document.getElementById("pop-w").getBoundingClientRect(), r=document.querySelector("#rl .row").getBoundingClientRect(); return !document.getElementById("pop-w").hidden && p.bottom <= innerHeight && p.bottom > innerHeight - 40 && r.top >= 0 && r.bottom <= p.top;})()'));
  await key('Escape');
  // The evaluation is shown only when asked for, and a project can be followed through the five steps.
  const plain = await second(PLAIN + E);
  await plain.until('document.querySelectorAll("#rl .row").length >= 5', 30000);
  ok('without the evaluation a list shows no hand grades, no nDCG and no comparison of rankers', await plain.ev('!document.querySelector(".gr") && !document.getElementById("ndcg") && !/three rankers/.test(document.getElementById("sets").textContent) && !/by hand/.test(document.body.innerText)'));
  await plain.ev('location.hash = "#/how/5U24TR004111-04"');
  ok('a project followed through "How it ranks": each step says what it did to it', await plain.until('document.querySelectorAll(".hs__on").length === 5 && /25% × 0\\.\\d\\d \\+ 75% × 0\\.\\d\\d = 0\\.\\d\\d/.test(document.querySelectorAll(".hs__on")[4].textContent) && document.querySelectorAll(".trl li").length === 5', 20000), await plain.ev('(document.querySelectorAll(".hs__on")[4]||{textContent:""}).textContent.slice(0, 80)'));
  ok('and without the evaluation the page shows no code and no nDCG', await plain.ev('!document.querySelector(".hs__code") && !document.getElementById("eval") && !/nDCG/.test(document.body.innerText)'));
  await plain.ev('document.querySelector("[data-ev]").click()');
  ok('"Show how it was checked" brings the evaluation to the page', await plain.until('document.getElementById("eval") && document.querySelectorAll(".hs__code").length === 5 && /nDCG@5 0\\.90/.test(document.querySelectorAll(".hs__on")[4].textContent)'));
  await plain.ev('location.hash = ' + JSON.stringify(E));
  ok('and to the lists', await plain.until('document.querySelectorAll("#rl .gr").length >= 5 && /nDCG@5 0\\.90/.test((document.getElementById("ndcg")||{}).textContent||"")', 20000));
  await plain.ev('location.hash = "#/how"');
  ok('with no project chosen the steps stand alone, and choosing one follows it', await plain.until('document.getElementById("how-pick") && !document.querySelector(".hs__on")') && (await plain.ev('(function(){var s=document.getElementById("how-pick"); s.value="5U24TR004111-04"; s.dispatchEvent(new Event("change",{bubbles:true})); return true;})()')) && await plain.until('location.hash === "#/how/5U24TR004111-04" && document.querySelectorAll(".hs__on").length === 5', 20000));
  await plain.ev('location.hash = "#/how/4R01NS120922-02X"');
  ok('a project that is not there is said to be missing', await plain.until('/not here/.test((document.querySelector(".hpick__say")||{}).textContent||"")', 10000));
  // The clarity pass (CLARITY.md): the year switch says what it is, the description stays within reach of an opened
  // resume, the description and the whole resume can be read side by side, and the menu folds away.
  await plain.size(1280, 720);
  await plain.ev('location.hash = ' + JSON.stringify(E));
  ok('the year switch is labelled, and the bars have a key in words', await plain.until('(document.querySelector(".years__lab")||{}).textContent === "NIH listing" && /exact terms/.test((document.getElementById("lkey")||{}).textContent||"") && !document.getElementById("lkey").hidden', 20000));
  await plain.ev('document.querySelector("#rl .row .row__a").click()');
  ok('an opened resume starts with the project description, closed, and it opens in place', await plain.until('document.getElementById("pdesc") && !document.getElementById("pdesc").open') && await plain.ev('(function(){var d=document.getElementById("pdesc"); d.querySelector("summary").click(); return d.open && /translational/.test(d.textContent) && d.querySelector(".pdesc__body").getBoundingClientRect().height > 40;})()'));
  await plain.ev('document.querySelector(".pdrow__side").click()');
  ok('side by side shows the whole description and the whole resume in two columns that scroll apart, with the terms marked in both', await plain.until('document.querySelectorAll("#sbs .sbs__col").length === 2 && document.querySelectorAll("#sbs .sbs__col")[1].querySelectorAll("mark").length > 0', 10000) &&
    await plain.ev('(function(){var c=document.querySelectorAll("#sbs .sbs__col"), m=document.getElementById("main"); c[1].scrollTop=300; return /\\/side$/.test(location.hash) && getComputedStyle(document.querySelector(".listcol")).display==="none" && c[0].scrollHeight>c[0].clientHeight && c[1].scrollTop===300 && c[0].scrollTop===0 && m.scrollHeight<=m.clientHeight+1 && c[0].querySelectorAll("mark").length>0 && c[0].getBoundingClientRect().right<=c[1].getBoundingClientRect().left+1;})()'));
  await plain.ev('document.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true}))');
  ok('Esc goes back to why the resume ranked there', await plain.until('/\\/r\\/[^/]+$/.test(location.hash) && document.getElementById("band") && getComputedStyle(document.querySelector(".listcol")).display!=="none"', 10000));
  await plain.ev('document.querySelector("[data-fold]").click()');
  ok('the menu folds to a strip of named icons', await plain.ev('document.getElementById("rail").offsetWidth === 56 && document.querySelector("#rail .rl-link[href=\\"#/projects\\"]").title === "All projects" && getComputedStyle(document.querySelector("#rail .rl-t")).display === "none" && document.documentElement.scrollWidth <= innerWidth'));
  await plain.reload();
  ok('folded is remembered, and the button brings the menu back', await plain.until('document.querySelector("[data-fold]") && document.getElementById("rail").offsetWidth === 56', 20000) && await plain.ev('(function(){document.querySelector("[data-fold]").click(); return document.getElementById("rail").offsetWidth > 200 &&!document.querySelector("#rail .rl-link").title;})()'));
  await plain.ev('location.hash = "#/projects"'); await plain.until('document.querySelector("[data-scope=stopped]")');
  await plain.ev('document.querySelector("[data-scope=stopped]").click()');
  ok('“All projects” in the menu clears what was picked on the page before', await plain.until('/name no computing work/.test(document.querySelector("#page h1").textContent)') && (await plain.ev('document.querySelector("#rail .rl-link[href=\\"#/projects\\"]").click()'), await plain.until('/^708 ranked projects/.test(document.querySelector("#page h1").textContent)')), await plain.ev('document.querySelector("#page h1").textContent'));
  await plain.close();
  ok('no script errors', errors.length === 0, errors.join(' | ').slice(0, 400));
  console.log(results.join('\n'));
  ws.close(); chrome.kill();
  process.exit(results.some(r => r.startsWith('FAIL')) ? 1 : 0);
})().catch(e => { console.log(results.join('\n')); console.error('ABORT', e.message, errors.join(' | ')); if (chrome) chrome.kill(); process.exit(2); });
