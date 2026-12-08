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
const BASE = (process.env.RM_BASE || 'http://127.0.0.1:8803') + '/?redact';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const results = [], errors = [];
const ok = (name, pass, extra) => { results.push((pass ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? '  [' + extra + ']' : '')); };

(async () => {
  const scratch = path.join(ROOT, 'review', 'drive');
  fs.mkdirSync(scratch, { recursive: true });
  // An invented file that only claims to be a PDF, to see what the page says about it.
  fs.writeFileSync(path.join(scratch, 'not-really.pdf'), '%PDF-1.4\n% invented test file\n');
  const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--remote-debugging-port=' + PORT, '--user-data-dir=' + path.join(ROOT, 'review', 'chrome-profile-drive'), 'about:blank'], { stdio: 'ignore' });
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

  // All projects: one row per grant, the fiscal years of a grant NIH lists twice shown on its one row.
  await send('Page.navigate', { url: BASE + '#/projects' });
  await until('document.querySelectorAll(".brow").length > 100', 30000);
  await ev('localStorage.clear()'); await send('Page.reload'); await sleep(800);
  ok('projects load, one row per grant', await until('document.querySelectorAll("#b-list .brow").length === 708', 30000), await ev('document.querySelectorAll("#b-list .brow").length'));
  const count = () => ev('((document.querySelector(".bcount")||{}).textContent||"").split(" ")[0]');
  ok('count is 708 grants, grouped by institute', await count() === '708' && await ev('document.querySelectorAll(".bg").length') > 10, await text('.bcount'));
  ok('ENACT is one row with both fiscal years', await ev('(function(){var r=Array.from(document.querySelectorAll("#b-list .brow")).filter(function(a){return /ENACT: Translating/.test(a.textContent)}); return r.length === 1 && /2025/.test(r[0].textContent) && /2026/.test(r[0].textContent);})()'));
  // A two-phase award keeps its serial number when the activity code changes: one grant, each year with its code.
  ok('a two-phase award is one row, each year with its activity code', await ev('(function(){var r=Array.from(document.querySelectorAll("#b-list .brow")).filter(function(a){return /The Pediatric Precision Sleep Network/.test(a.textContent)}); return r.length === 1 && /2025 U01 · 2026 UF1/.test(r[0].textContent);})()'));
  ok('awards with different serial numbers stay two rows, each with its number', await ev('Array.from(document.querySelectorAll("#b-list .brow")).filter(function(a){return /Clinical and Translational Science Institute/.test(a.textContent) && /UL1TR001857|UM1TR005993/.test(a.textContent)}).length === 2'));
  await type('#b-q', 'alzheimer'); const found = await count();
  ok('filter narrows', found !== '708' && found !== '0' && found !== '', found);
  await type('#b-q', '');
  await click('[data-area="imaging"]'); ok('kind of work narrows to imaging', await count() === '30', await count());
  await click('[data-seg="scope"] [data-v="stopped"]'); ok('stopped list', await count() === '729', await count());
  await click('.brow'); await until('document.querySelector("#pane-brief")', 20000);
  ok('a stopped project says so', await ev('!!document.querySelector(".stopped") && /no resumes were ranked/.test(document.querySelector(".stopped").textContent) && document.querySelectorAll(".row").length === 0'));

  await go(P); ok('project: 5 real results', await until('document.querySelectorAll(".row").length === 5', 20000));
  ok('top result is the CSV top result', await ev('document.querySelector(".row").dataset.id') === '81042872');
  const order = () => ev('Array.from(document.querySelectorAll(".row")).map(e => e.dataset.id).join(",")');
  const base = await order();
  await click('[data-seg="top"] [data-v="10"]'); ok('show 10', await until('document.querySelectorAll(".row").length === 10'));
  ok('settings stay closed until asked for', await ev('document.getElementById("pop-w").hidden && document.getElementById("pop-mode").hidden'));
  await click('[data-pop="w"]'); ok('the Blend step opens the mix', await ev('!document.getElementById("pop-w").hidden && document.querySelectorAll("#pop-w [role=radio]").length === 4'));
  ok('the brief opens short', await ev('document.getElementById("more-rest").hidden')); await click('[data-more="more-rest"]');
  ok('Read the rest shows the description', await ev('!document.getElementById("more-rest").hidden && !document.querySelector("[data-more=more-rest]")'));
  await click('[data-pop="w"]'); await click('#pop-w [data-v="1"]'); await sleep(700);
  ok('exact-only reorders and dims meaning', (await order()) !== base && await ev('document.querySelectorAll(".st")[3].classList.contains("st--off")'));
  await click('[data-pop="mode"]'); await click('#pop-mode [data-v="strict"]');
  ok('strict pool is 351', await until('/^351/.test(document.querySelectorAll(".st .st__v")[1].textContent)'));
  await click('[data-pop="mode"]'); await click('#pop-mode [data-v="allow_unknown"]'); await sleep(250);
  await click('[data-pop="w"]'); await click('#pop-w [data-v="0.25"]'); await sleep(250); await click('[data-seg="top"] [data-v="5"]');
  ok('back to the default order', await until('Array.from(document.querySelectorAll(".row")).map(e => e.dataset.id).join(",") === ' + JSON.stringify(base)));

  await click('.row__a');
  ok('resume opens', await until('document.querySelector("#pane-sheet") && /81042872/.test(document.querySelector("#pane-sheet .score__src").textContent)', 20000));
  await sleep(400);
  ok('evidence has highlights', await ev('document.querySelectorAll("#s-doc mark").length') > 0, await ev('document.querySelectorAll("#s-doc [data-pick]").length') + ' terms');
  ok('resume text is masked in this test', await ev('(function(){var c=document.querySelector(".ev__text").cloneNode(true); c.querySelectorAll("mark").forEach(m=>m.remove()); return !/[a-wyz0-9]/i.test(c.textContent);})()'));
  await key('k'); await sleep(500);
  ok('K keeps', await ev('document.querySelector(".row[data-on] .keep").getAttribute("aria-pressed") === "true" && document.querySelector("#s-keep").textContent === "Kept" && document.getElementById("badge").textContent === "1" && !!JSON.parse(localStorage.getItem("rm.kept"))["4R01NS120922-02"]'));
  await key('ArrowDown'); ok('arrow down opens the next', await until('location.hash.endsWith("/r/28396528") && /28396528/.test((document.querySelector("#pane-sheet .score__src")||{}).textContent)', 20000));
  ok('the numbers behind the score are one click away', await ev('document.querySelector(".part__more").hidden')); await click('[data-nums]'); ok('Show the numbers opens them', await ev('!document.querySelector(".part__more").hidden'));
  ok('terms not found are listed on request', await ev('(function(){var m=document.getElementById("more-miss"); if(!m) return true; if(!m.hidden) return false; document.querySelector("[data-more=more-miss]").click(); return !m.hidden;})()'));
  ok('the sheet shows both parts of the score', await ev('!!document.querySelector(".part--e") && !!document.querySelector(".part--m") && /of 781/.test(document.querySelector(".part--m").textContent)'));
  const chips = await ev('document.querySelectorAll("#s-doc [data-pick]").length');
  if (chips > 1) { await click('#s-doc [data-pick="1"]'); ok('a term chip shows where that term is', await ev('!document.querySelector(".ev[data-ev=\\"1\\"]").hidden && document.querySelector(".ev[data-ev=\\"0\\"]").hidden && !!document.querySelector(".ev[data-ev=\\"1\\"] mark")')); }
  await click('.map__hit'); ok('a mark on the map opens the full text there', await until('!!document.querySelector(".fulltext mark.flash")'));
  ok('full text view', await ev('document.querySelector(".fulltext").textContent.length > 500'), 'education marked: ' + await ev('!!document.querySelector(".fulltext .edu")'));
  await key('Escape'); ok('Esc returns to the brief', await until('document.querySelector("#pane-brief") && !document.querySelector("#pane-sheet")'));

  // Keep the resume at rank 8 of 10, go back to 5 shown, then open it from the shortlist.
  await click('[data-seg="top"] [data-v="10"]'); await until('document.querySelectorAll(".row").length === 10');
  const eighth = await ev('document.querySelectorAll(".row")[7].dataset.id');
  await ev('document.querySelectorAll(".row .keep")[7].click()'); await click('[data-seg="top"] [data-v="5"]'); await until('document.querySelectorAll(".row").length === 5');
  await go('#/shortlist'); await until('document.querySelectorAll(".srow").length === 2');
  ok('the shortlist names the fiscal year of each kept rank', await ev('document.querySelectorAll(".ss").length === 1 && Array.from(document.querySelectorAll(".srow__yr")).map(function(y){return y.textContent}).join(",") === "2025,2025"'), await text('.ss h2'));
  await ev('document.querySelectorAll(".srow__a")[1].click()');
  ok('a kept resume outside the top 5 still opens, with its true rank', await until('document.querySelector("#pane-sheet") && /, 8th of 781$/.test(' + sheetHead + ') && document.querySelectorAll(".row").length === 6 && !!document.querySelector(".rl__gap")', 20000), eighth);
  await key('k');
  await go('#/shortlist'); ok('shortlist row', await until('document.querySelectorAll(".srow").length === 1'));
  await send('Page.reload'); ok('shortlist survives reload', await until('document.querySelectorAll(".srow").length === 1', 20000));
  await click('[data-drop]'); ok('remove empties it', await ev('/Nothing kept yet/.test(document.getElementById("page").textContent) && !document.getElementById("badge")'));
  // Resumes kept from both fiscal years of one grant: one heading, one project, each rank with its year.
  await go(P); await until('document.querySelectorAll(".row .keep").length === 5', 20000);
  await ev('document.querySelectorAll(".row .keep")[0].click()');
  const otherYear = await ev('Array.from(document.querySelectorAll(".years__y")).map(function(a){return a.getAttribute("href")}).filter(function(h){return h !== location.hash})[0]');
  await go(otherYear); await until('location.hash === ' + JSON.stringify(otherYear) + ' && document.querySelectorAll(".row .keep").length === 5', 20000);
  await ev('document.querySelectorAll(".row .keep")[0].click()');
  await go('#/shortlist'); await until('document.querySelectorAll(".srow").length === 2');
  ok('two years of one grant kept: one heading, each rank with its year', await ev('document.querySelectorAll(".ss").length === 1 && /kept from 1 project,/.test(document.querySelector(".sh__say").textContent) && Array.from(document.querySelectorAll(".srow__yr")).map(function(y){return y.textContent}).join(",") === "2025,2026"'), await text('.sh__say'));
  await click('[data-drop]'); await click('[data-drop]'); await until('/Nothing kept yet/.test(document.getElementById("page").textContent)');

  // A pasted project description (the examples are invented).
  await go('#/add/project'); await until('document.getElementById("a-go")');
  ok('button waits for text', await ev('document.getElementById("a-go").disabled'));
  await click('[data-eg="0"]'); ok('the text is read as it is written', await until('/Passes/.test(document.getElementById("a-read").textContent) && document.querySelectorAll("#a-read [title^=\\"Found in\\"]").length === 4', 20000));
  await click('#a-go');
  ok('pasted description ranks', await until('/#\\/p\\/m-[0-9a-f]{10}$/.test(location.hash) && document.querySelectorAll(".row").length === 5', 30000), await ev('location.hash'));
  const mid = await ev('location.hash.split("/")[2]');
  ok('it is listed as yours, in the rail and on the server', await ev('!!document.querySelector(".yi[href=\\"#/p/' + mid + '\\"]")') && await ev('fetch("/api/projects").then(function(r){return r.json()}).then(function(a){return a.filter(function(p){return p.yours}).length})') >= 1);
  await go('#/add/project'); await until('document.getElementById("a-go")'); await click('[data-eg="3"]'); await until('/Stopped/.test(document.getElementById("a-read").textContent)', 20000); await click('#a-go');
  ok('café text is stopped at the gate', await until('document.querySelector(".stopped") && /project gate stopped it/.test(document.querySelector(".stopped").textContent) && document.querySelectorAll(".row").length === 0', 30000));

  // A pasted resume (invented): read, placed in every project's list, opened inside one.
  await go('#/add/resume'); await until('document.getElementById("a-go")'); await click('[data-eg="0"]');
  ok('a pasted resume is read as it is written', await until('/Passes/.test(document.getElementById("a-read").textContent)', 20000));
  await click('#a-go');
  ok('it is placed in the project lists, one row per grant', await until('/#\\/r\\/r-[0-9a-f]{10}$/.test(location.hash) && document.querySelectorAll(".prow").length === 10', 60000), await text('.tally'));
  ok('the bands count each of the 708 grants once', await ev('Array.from(document.querySelectorAll(".bands__k b")).reduce(function(s,b){return s + Number(b.textContent.replace(/,/g,""))}, 0)') === 708);
  ok('the placement says it is one of 782 in each list, and each row says which terms it shares', await ev('/one of 782 resumes/.test(document.querySelector(".tally").textContent) && document.querySelectorAll(".prow__terms").length === 10'));
  // The tenth row down, where other resumes rank above it.
  await ev('document.querySelectorAll(".prow")[9].click()');
  ok('it opens inside a project list at its own rank', await until('document.querySelector("#pane-sheet.why--you") && document.querySelector(".row--you[data-on]") && /^Your resume, \\d+\\w\\w of 782$/.test(' + sheetHead + ')', 30000));
  ok('a pasted resume is told what would move it up', await ev('!!document.querySelector(".part--lack") && /What would move it up/.test(document.querySelector(".part--lack").textContent)'));
  await go('#/add/resume'); await until('document.getElementById("a-go")'); await click('[data-eg="2"]'); await until('/Stopped/.test(document.getElementById("a-read").textContent)', 20000); await click('#a-go');
  ok('a degree outside computing is stopped at the degree gate', await until('/not ranked for any project/.test((document.getElementById("pl-body")||{}).textContent||"")', 60000));

  // Bringing your own files: a Word resume chosen with the button, a text project dropped on the text box.
  await go('#/'); await ev('localStorage.clear()'); await send('Page.reload'); await until('document.querySelector(".bring")', 30000);
  ok('the first screen asks for a resume or a project', await ev('document.querySelectorAll("[data-choose]").length >= 2 && !!document.querySelector(".bring")'));
  ok('a fake PDF is refused in plain words', await choose('[data-choose="resume"]', path.join(scratch, 'not-really.pdf')) && await until('location.hash === "#/add/resume" && /PDF/.test(((document.querySelector(".filebar__err")||{}).textContent)||"")', 20000), await text('.filebar__err'));
  ok('a .docx resume is read on the server', await choose('[data-choose="resume"]', path.join(FIX, 'invented-resume.docx')) && await until('/invented-resume\\.docx/.test(document.getElementById("filebar").textContent) && document.getElementById("a-text").value.length > 300 && /Passes/.test(document.getElementById("a-read").textContent)', 30000));
  ok('nothing is added until asked', await ev('(JSON.parse(localStorage.getItem("rm.mine")||"[]")).length === 0 && !document.querySelector(".yi")'));
  await click('#a-go');
  ok('the uploaded resume is placed', await until('/#\\/r\\/r-[0-9a-f]{10}$/.test(location.hash) && document.querySelectorAll(".prow").length > 0 && !!document.querySelector(".tally")', 60000));
  const rid = await ev('location.hash.split("/")[2]');
  ok('it is listed as theirs in the rail', await until('/invented-resume\\.docx/.test((document.querySelector(".yi[href=\\"#/r/' + rid + '\\"]")||{}).textContent||"")', 30000));
  await click('[data-rename]'); await until('document.getElementById("pl-rename")');
  await ev('(function(){var i=document.getElementById("pl-rename"); i.value="Invented resume, renamed"; i.dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",bubbles:true}));})()');
  ok('it can be renamed', await until('/Invented resume, renamed/.test(document.getElementById("pl-name").textContent) && /Invented resume, renamed/.test(document.querySelector(".yi[href=\\"#/r/' + rid + '\\"]").textContent)'));
  await go(E); await until('document.querySelectorAll(".row").length >= 5 && document.querySelector(".you")', 20000);
  const you = await ev('(function(){var y=document.querySelector(".you"), r=document.querySelector(".row--you"); return y && r ? (y.textContent.match(/would be (\\d+)/)||[])[1] + "|" + r.querySelector(".row__rank").textContent : "";})()');
  ok('it is in every project list at its true rank, marked as theirs', !!you && you.split('|')[0] === you.split('|')[1], you);
  ok('every count on the page includes it: 782 of 2,484 pass, 782 compared, of 782', await ev('(function(){var v=document.querySelectorAll(".st .st__v"); return /^782\\s*of 2,484 pass/.test(v[1].textContent) && /^782/.test(v[3].textContent) && /of 782/.test(document.querySelector(".you").textContent) && /781 resumes on file/.test(document.querySelector(".you").textContent);})()'), await ev('document.querySelectorAll(".st .st__v")[1].textContent'));
  ok('both fiscal years are shown, each with its rank', await ev('document.querySelectorAll(".years__y").length === 2 && Array.from(document.querySelectorAll(".years__y")).every(function(y){return /yours \\d+/.test(y.textContent)})'), await text('.years'));
  // A change of mix moves the resume; the open year's tab must move with the list, without a reload.
  const tabAndList = '(function(){var t=document.querySelector(".years__y[aria-current] .years__you"), y=document.querySelector(".you"); var a=t && (t.textContent.match(/yours (\\d+)/)||[])[1], b=y && (y.textContent.match(/would be (\\d+)/)||[])[1]; return a && b ? a + "|" + b : "";})()';
  const tabBefore = await ev(tabAndList);
  await click('[data-pop="w"]'); await click('#pop-w [data-v="1"]');
  ok('after a change of mix the year tab gives the list\'s new rank', await until('(function(){var v=' + tabAndList + '; return v && v !== ' + JSON.stringify(tabBefore) + ' && v.split("|")[0] === v.split("|")[1];})()', 20000), tabBefore + ' then ' + await ev(tabAndList));
  await click('[data-pop="w"]'); await click('#pop-w [data-v="0.25"]');
  ok('and back again', await until('(function(){var v=' + tabAndList + '; return v === ' + JSON.stringify(tabBefore) + ';})()', 20000), await ev(tabAndList));
  await send('Page.reload'); await sleep(800);
  ok('it survives a reload', await until('!!document.querySelector(".row--you") && !!document.querySelector(".yi[href=\\"#/r/' + rid + '\\"]")', 30000));
  await key('/'); await until('document.getElementById("j-q")');
  ok('the finder offers where it ranks best', await until('/Where your resume ranks best/.test(document.getElementById("j-list").textContent)', 20000));
  await type('#j-q', 'enact'); await until('document.querySelectorAll(".jo").length > 0');
  ok('the finder finds ENACT', /ENACT/.test(await text('.jo[aria-selected="true"]')));
  await type('#j-q', 'phenotyping'); await until('document.querySelector(".jo__s")', 20000);
  ok('the finder also matches descriptions, with the passage', await ev('/In the description or NIH terms/.test(document.getElementById("j-list").textContent) && /phenotyping/i.test(document.querySelector(".jo__s").textContent)'));
  await key('Escape'); ok('Esc closes it', await ev('!document.getElementById("j-q")'));
  // A project file dropped on the text box of the project page is read as a project, not as a resume.
  await go('#/add/project'); await until('document.getElementById("a-text")');
  const projectText = fs.readFileSync(path.join(FIX, 'invented-project.txt'), 'utf8');
  await ev('(function(){var dt=new DataTransfer(); dt.items.add(new File([' + JSON.stringify(projectText) + '], "invented-project.txt", {type:"text/plain"})); window.dispatchEvent(new DragEvent("dragenter",{dataTransfer:dt,bubbles:true})); document.getElementById("a-text").dispatchEvent(new DragEvent("drop",{dataTransfer:dt,bubbles:true,cancelable:true}));})()');
  ok('a .txt project dropped on the text box is read as a project', await until('location.hash === "#/add/project" && /invented-project\\.txt/.test(document.getElementById("filebar").textContent) && /Passes/.test(document.getElementById("a-read").textContent) && /It will rank 782 resumes/.test(document.getElementById("a-read").textContent)', 30000), await text('#a-read'));
  await click('#a-go');
  ok('the uploaded project opens like any other, with its own list', await until('/#\\/p\\/m-[0-9a-f]{10}$/.test(location.hash) && document.querySelectorAll(".row").length >= 5 && !!document.querySelector(".ph .youtag")', 60000));
  const pid = await ev('location.hash.split("/")[2]');
  ok('it is in the rail as theirs', await ev('!!document.querySelector(".yi[href=\\"#/p/' + pid + '\\"]")'));
  await key('/'); await type('#j-q', 'readmission'); await until('document.querySelectorAll(".jo").length > 0');
  ok('the finder finds it, marked as theirs', await ev('!!Array.from(document.querySelectorAll(".jo")).find(function(o){return o.getAttribute("href")==="#/p/' + pid + '" && !!o.querySelector(".youtag")})'));
  await key('Escape');
  // As if the server had restarted: an item this browser added that the server does not hold.
  await ev('localStorage.setItem("rm.mine", JSON.stringify(JSON.parse(localStorage.getItem("rm.mine")).concat([{id:"r-00000000aa",kind:"resume",name:"older-resume.docx",text:"Invented text.",added:1}])))');
  await send('Page.reload'); await sleep(800);
  ok('the page says plainly when the server no longer holds something', await until('/server was restarted/.test((document.querySelector(".banner")||{}).textContent||"") && !!document.querySelector(".yi--lost")', 30000), await text('.banner'));
  await click('[data-forget]'); ok('and it can be dropped', await until('!document.querySelector(".banner") && !document.querySelector(".yi--lost")'));
  await go('#/'); await until('document.querySelector(".desk")', 20000);
  await click('[data-remove="' + rid + '"]');
  ok('a resume can be removed', await until('!document.querySelector(".yi[href=\\"#/r/' + rid + '\\"]")', 20000) && await ev('fetch("/api/mine?ids=' + rid + '").then(function(r){return r.json()}).then(function(a){return Array.isArray(a) && !a.some(function(x){return x.id === "' + rid + '"})})'));
  ok('removing offers an undo', await until('!document.getElementById("toast").hidden && !!document.querySelector("#toast [data-toast]")'));
  await click('#toast [data-toast]');
  ok('undo brings it back under the same name', await until('/is back/.test(document.getElementById("toast").textContent) && /Invented resume, renamed/.test((document.querySelector(".yi[href=\\"#/r/' + rid + '\\"]")||{}).textContent||"")', 30000));
  await click('[data-remove="' + rid + '"]'); await until('!document.querySelector(".yi[href=\\"#/r/' + rid + '\\"]")', 20000);
  await click('[data-remove="' + pid + '"]');
  ok('a project can be removed', await until('!document.querySelector(".yi[href=\\"#/p/' + pid + '\\"]")', 20000));

  // The graded project used in the demo. The hand grades need app/cache/grades.json, which travels with the data bundle.
  await ev('localStorage.clear()'); await send('Page.reload'); await sleep(800); await go(E); await until('document.querySelectorAll(".row").length === 5', 20000);
  ok('rows carry their heaviest terms', await ev('Array.from(document.querySelectorAll(".row__terms")).every(e => e.textContent.trim().length > 0)'));
  ok('terms to look for lead with the rarest', await ev('document.querySelector("#pane-brief .chip").textContent') === 'clinical decision making');
  ok('a graded project shows its grades and its nDCG@5', await ev('document.querySelectorAll(".row .gr").length === 5 && /0\\.90/.test(document.getElementById("grades").textContent)'), await text('#grades'));
  ok('with no resume added, the list asks for one', await ev('/Add a resume to see where it would rank/.test(document.querySelector(".you").textContent)'));
  await click('[data-pop="w"]'); ok('a step opens its own setting', await ev('!document.getElementById("pop-w").hidden'));
  await key('Escape'); ok('Esc closes the setting', await ev('document.getElementById("pop-w").hidden'));
  await click('[data-pop="w"]'); await click('#pop-w [data-v="1"]'); ok('a change of mix leaves a trail on the rows', await until('document.querySelectorAll(".row .was").length > 0'));
  await click('[data-pop="w"]'); await click('#pop-w [data-v="0.25"]'); await sleep(500);
  await size(1280, 720); await go(E + '/r/26585242');
  ok('the open resume is in view with its rank', await until('document.querySelector("#pane-sheet") && /, 3rd of 781$/.test(' + sheetHead + ') && document.querySelector("#pane-sheet").getBoundingClientRect().top < 400', 20000));
  ok('the closest passages are shown', await until('document.querySelectorAll(".near__row").length === 3', 30000));
  await size(1500, 1000);
  await click('#s-vs'); ok('two resumes open side by side', await until('document.querySelectorAll(".vs__col").length === 2 && /ranks above/.test(' + sheetHead + ')', 20000));
  await go(E + '/compare'); ok('the three rankers are compared, across the page', await until('document.querySelectorAll(".cmp__col").length === 3 && document.querySelectorAll("#cmp-lines path").length > 0 && getComputedStyle(document.querySelector(".listcol")).display === "none"', 20000));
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
  ok('no script errors', errors.length === 0, errors.join(' | ').slice(0, 400));
  console.log(results.join('\n'));
  ws.close(); chrome.kill();
  process.exit(results.some(r => r.startsWith('FAIL')) ? 1 : 0);
})().catch(e => { console.log(results.join('\n')); console.error('ABORT', e.message, errors.join(' | ')); process.exit(2); });
