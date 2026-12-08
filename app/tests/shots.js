// Screenshots of every screen of the real app, resume text masked (?redact), named as the design brief asks,
// then a few more (x-*.png and the lettered ones) that show single findings from the reviews.
// Usage: RM_BASE=http://127.0.0.1:8803 node app/tests/shots.js [folder]   (default review/shots/r4)
// Starts headless Chrome on port 9343 with its profile under review/, and stops it at the end.
// The sign-in page is captured from review/dev/login.html when that file exists (see review/round-2.md).
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const CHROME = process.env.RM_BROWSER || (process.platform === 'darwin' ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe');
const PORT = Number(process.env.RM_DEBUG_PORT || 9343);
const BASE = (process.env.RM_BASE || 'http://127.0.0.1:8803') + '/?redact';
const OUT = path.resolve(ROOT, process.argv[2] || 'review/shots/r4');
const FIX = path.join(__dirname, 'fixtures');
const ENACT = '5U24TR004111-04', ENACT26 = '5U24TR004111-05', BCG = '5R01AI183902-02', SLEEP = '4UF1MH136020-03', RES = '26585242';
const sleep = ms => new Promise(r => setTimeout(r, ms));

let chrome = null;   // stopped on every way out, an abort included
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const profile = path.join(ROOT, 'review', 'chrome-profile');
  fs.rmSync(profile, { recursive: true, force: true });
  chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--remote-debugging-port=' + PORT, '--user-data-dir=' + profile, 'about:blank'], { stdio: 'ignore' });
  fs.writeFileSync(path.join(ROOT, 'review', 'chrome.pid'), String(chrome.pid));
  let target;
  for (let i = 0; i < 60 && !target; i++) { await sleep(250); try { target = (await (await fetch('http://127.0.0.1:' + PORT + '/json')).json()).find(t => t.type === 'page'); } catch (e) {} }
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);
  let n = 0, chooser = null; const waiting = {}, errors = [];
  ws.onmessage = m => {
    const d = JSON.parse(m.data);
    if (d.id && waiting[d.id]) { waiting[d.id](d); delete waiting[d.id]; }
    else if (d.method === 'Runtime.exceptionThrown') errors.push(JSON.stringify(d.params.exceptionDetails).slice(0, 300));
    else if (d.method === 'Page.fileChooserOpened') chooser = d.params;
  };
  const send = (method, params) => new Promise(r => { const id = ++n; waiting[id] = r; ws.send(JSON.stringify({ id, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true, userGesture: true }); return r.result.result && r.result.result.value; };
  const until = async (expr, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev('!!(' + expr + ')')) return true; await sleep(80); } console.log('TIMEOUT', expr); return false; };
  const size = (w, h) => send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
  const words = () => ev('(function(){var w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),n=0,t;while(t=w.nextNode()){var p=t.parentElement;if(!p||!t.nodeValue.trim())continue;if(p.checkVisibility&&!p.checkVisibility())continue;var r=p.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight||r.right<0||r.left>innerWidth)continue;n+=t.nodeValue.trim().split(/\\s+/).length;}return n;})()');
  const shot = async (name, w, h) => {
    if (w) { await size(w, h); await sleep(350); }
    await sleep(450);
    const file = name + (/^x-/.test(name) ? '' : '-' + (w || 1440)) + '.png';
    const r = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(OUT, file), Buffer.from(r.result.data, 'base64'));
    console.log(file + '\t' + await words() + ' words');
  };
  const go = async hash => { await ev('location.hash = ' + JSON.stringify(hash)); await sleep(500); };
  const top = () => ev('document.getElementById("main").scrollTop = 0');
  const click = sel => ev('document.querySelector(' + JSON.stringify(sel) + ').click()');
  const key = k => ev('document.dispatchEvent(new KeyboardEvent("keydown", {key: ' + JSON.stringify(k) + ', bubbles: true}))');
  const typeIn = (id, text) => ev('(function(){var i=document.getElementById(' + JSON.stringify(id) + '); i.value=' + JSON.stringify(text) + '; i.dispatchEvent(new Event("input",{bubbles:true}));})()');
  const reload = async () => { await send('Page.reload'); await sleep(900); await until('document.getElementById("page") && !document.querySelector(".boot")'); };
  // Choose a fixture through the page's own "Choose a file" button and the browser's file chooser.
  const choose = async (sel, file) => {
    chooser = null; await click(sel);
    for (let i = 0; i < 50 && !chooser; i++) await sleep(60);
    if (!chooser) throw new Error('no file chooser for ' + sel);
    await send('DOM.setFileInputFiles', { files: [path.join(FIX, file)], backendNodeId: chooser.backendNodeId });
  };
  // One of the invented examples, from the "Try an example" menu of the add form.
  const example = name => ev('Array.from(document.querySelectorAll(".eg")).filter(b => b.textContent.indexOf(' + JSON.stringify(name) + ') >= 0)[0].click()');
  const mix = async v => { await click('[data-pop="w"]'); await sleep(200); await click('#pop-w [data-v="' + v + '"]'); };
  const placed = '/^#\\/r\\/r-/.test(location.hash) && (document.querySelector(".bands") || document.querySelector(".pl__say"))';
  const resumeText = fs.readFileSync(path.join(FIX, 'invented-resume.txt'), 'utf8');
  const projectText = fs.readFileSync(path.join(FIX, 'invented-project.txt'), 'utf8');

  await send('Runtime.enable'); await send('Page.enable'); await send('DOM.enable');
  await send('Page.setInterceptFileChooserDialog', { enabled: true });
  await size(1440, 900);
  await send('Page.navigate', { url: BASE + '#/' });
  await until('document.querySelector(".bring") || document.querySelector(".desk")');
  await ev('localStorage.clear()'); await reload();
  await until('document.querySelector(".bring")');
  await shot('01-home', 1440, 900);
  await shot('01-home', 1280, 720);
  await shot('x-home-first-visit', 820, 1100);

  await size(1440, 900); await sleep(200);
  await key('/'); await until('document.getElementById("j-q")');
  await typeIn('j-q', 'enac');
  await until('document.querySelectorAll(".jo").length > 1 && /enac/i.test(document.querySelector(".jo mark") ? document.querySelector(".jo mark").textContent : "")');
  await shot('02-find');
  await key('Enter');
  await until('location.hash.indexOf("' + ENACT + '") > 0 && document.querySelectorAll(".row").length === 5 && document.querySelector("#pane-brief")');
  await shot('03-project', 1440, 900);
  await shot('03-project', 1280, 720);
  await shot('03-project', 820, 1100);

  await size(1440, 900);
  await go('#/p/' + ENACT + '/r/' + RES);
  await until('document.querySelector("#pane-sheet") && document.querySelectorAll(".near__row").length === 3', 30000);
  await top();
  await shot('04-resume', 1440, 900);
  await shot('04-resume', 1280, 720);
  await size(1440, 900);
  await ev('document.getElementById("main").scrollTop = 900');
  await shot('x-sticky-name');

  // A changed mix: each row says where it was at the default, and Reset sits beside the setting.
  await go('#/p/' + ENACT); await until('document.querySelector("#pane-brief")'); await top();
  await mix(1);
  await until('document.querySelector(".row__was") && document.querySelector("[data-reset=w]")');
  await sleep(500);
  await shot('05-mix');
  await click('[data-reset="w"]'); await until('!document.querySelector(".row__was") && !document.querySelector("[data-reset]")');

  // The add form is where text is pasted; a chosen file goes straight to its result.
  await go('#/add/resume'); await until('document.getElementById("a-text")');
  await typeIn('a-text', resumeText);
  await until('document.getElementById("a-go")', 30000);
  await shot('06-add-resume');
  await typeIn('a-text', '');
  await go('#/'); await until('document.querySelector(".bring")');
  await choose('[data-choose="resume"]', 'invented-resume.docx');
  await until(placed, 60000);
  await shot('07-placed');
  const rid = await ev('location.hash.split("/")[2]');

  await go('#/p/' + ENACT + '/r/' + rid);
  await until('document.querySelector(".row--you[data-on]") && document.querySelector("#pane-sheet.why--you")', 30000);
  await top();
  await shot('08-in-list');
  await shot('x-in-list', 1280, 720);
  await size(1440, 900);

  await go('#/p/' + ENACT); await until('document.querySelector("#pane-brief") && document.querySelector(".row--you")'); await top();
  await click('[data-pop="mode"]'); await sleep(300);
  await shot('x-counts-menu');
  await key('Escape'); await sleep(150);
  await mix(1);
  await until('/yours not counted/.test(document.getElementById("lfoot").textContent)', 20000);
  await shot('x-ndcg-yours-top5');
  await click('[data-reset="w"]'); await sleep(700);

  await go('#/p/' + BCG); await until('document.querySelector(".row--you") && document.querySelector("#pane-brief")'); await top();
  await shot('x-three-digit-rank');

  await go('#/p/' + ENACT + '/r/' + RES); await until('document.querySelector("#s-vs")');
  await click('#s-vs'); await until('document.querySelector(".vs") && document.querySelector(".wh__hint")', 30000); await top();
  await shot('x-compare-pick');

  // A project description pasted into the form, read as it is written, then added.
  await go('#/add/project'); await until('document.getElementById("a-text")');
  await typeIn('a-text', projectText);
  await until('document.getElementById("a-go")', 30000);
  await shot('x-add-project-reading');
  await click('#a-go');
  await until('/^#\\/p\\/m-/.test(location.hash) && document.querySelectorAll(".row").length >= 5 && document.querySelector("#pane-brief")', 60000);
  await shot('09-add-project');
  const mid = await ev('location.hash.split("/")[2]');

  await go('#/'); await until('document.querySelector(".desk") && document.querySelector("a.mi__fit")', 30000);
  await shot('10-yours');

  await go('#/how'); await until('document.querySelectorAll(".hs").length === 5');
  await shot('11-how');

  await go('#/p/' + ENACT); await until('document.querySelectorAll(".row .keep").length >= 5');
  await ev('document.querySelectorAll(".row .keep")[0].click(); document.querySelectorAll(".row .keep")[2].click()');
  await go('#/shortlist'); await until('document.querySelectorAll(".srow").length === 2');
  await shot('12-shortlist');

  await go('#/p/' + ENACT + '/compare'); await until('document.querySelectorAll("#cmp-lines path").length > 0', 30000); await top();
  await shot('13-rankers');
  await size(820, 1100); await sleep(500); await ev('window.dispatchEvent(new Event("resize"))'); await sleep(300);
  await ev('(function(){var m=document.getElementById("main"); m.scrollTop = document.getElementById("pane-cmp").getBoundingClientRect().top + m.scrollTop - 150;})()');
  await shot('x-rankers-narrow');
  await size(1440, 900);

  // All projects: your project on top, one row per grant, your rank; then by your rank, which a reload keeps.
  await go('#/projects'); await until('document.querySelectorAll(".brow").length > 100 && document.querySelector(".brow--yours") && document.querySelector(".yr")', 30000);
  await shot('x-browse');
  await click('[data-seg="sort"] [data-v="rank"]'); await sleep(400);
  await reload(); await until('document.querySelector("[data-seg=sort] [data-v=rank][aria-checked=true]") && document.querySelectorAll(".brow .yr").length > 100', 30000);
  await shot('x-browse-rank-after-reload');
  await click('[data-pop="area"]'); await click('#pop-area [data-v="stopped"]'); await until('document.querySelector(".crumb") && document.querySelector("#b-list .brow")');
  await shot('x-browse-stopped');
  await click('[data-scope="computational"]'); await sleep(300);
  await click('[data-seg="sort"] [data-v="title"]'); await sleep(500);
  await shot('x-browse-by-title');
  await click('[data-seg="sort"] [data-v="institute"]'); await sleep(300);

  await key('/'); await until('document.getElementById("j-q")');
  await typeIn('j-q', 'readmission');
  await until('document.querySelector(".jo__s")', 20000);
  await shot('x-find-description');
  await key('Escape');

  // A second resume with no top-five place, shown in project lists in place of the first.
  await go('#/add/resume'); await until('document.getElementById("a-text")');
  await example('Self-taught');
  await until('document.getElementById("a-go")', 20000);
  await click('#a-go'); await until(placed, 60000);
  await go('#/'); await until('document.querySelectorAll(".mi").length >= 3 && document.querySelector(".mi--on a.mi__fit")', 30000);
  await shot('x-yours-no-top5');
  await go('#/p/' + ENACT); await until('document.getElementById("you-pick")', 30000); await top();
  await shot('x-switch-resume');

  // Rename on the placement page.
  await go('#/r/' + rid); await until('document.querySelector("[data-rename]")', 30000);
  await click('[data-rename]'); await until('document.getElementById("pl-rename")');
  await shot('x-rename');
  await ev('document.getElementById("pl-rename").dispatchEvent(new KeyboardEvent("keydown", {key: "Escape", bubbles: true}))');

  // Removing: the undo note, then the removed project's own address.
  await go('#/p/' + mid); await until('document.querySelector(".ph [data-remove]")', 30000);
  await click('.ph [data-remove]'); await until('document.querySelector(".toast:not([hidden])") && location.hash === "#/"', 20000);
  await shot('x-undo');
  await go('#/p/' + mid); await until('/removed/i.test(document.querySelector(".ph__title") ? document.querySelector(".ph__title").textContent : "")', 20000);
  await shot('x-removed-project');
  await until('document.getElementById("toast").hidden', 12000);

  // A project that names no computing work.
  await go('#/projects'); await until('document.querySelector("[data-pop=area]")');
  await click('[data-pop="area"]'); await click('#pop-area [data-v="stopped"]'); await until('document.querySelector(".crumb") && document.querySelector("#b-list .brow")');
  await ev('document.querySelector("#b-list .brow").click()');
  await until('document.querySelector(".sets--none")', 20000);
  await shot('x-stopped-project');

  // The add page at 820 wide: the button stays in view.
  await go('#/add/resume'); await until('document.getElementById("a-text")');
  await example('Information science'); await until('document.getElementById("a-go")', 20000);
  await shot('x-add-narrow', 820, 1100);
  await size(1440, 900);

  // The screens the reviewers captured by hand, from a fresh browser: one example resume held.
  await ev('localStorage.clear()'); await reload();
  await go('#/add/resume'); await until('document.getElementById("a-text") && !document.querySelector(".rgroup")');
  await example('Information science'); await until('document.getElementById("a-go")', 20000);
  await click('#a-go'); await until(placed, 60000);
  const student = await ev('location.hash.split("/")[2]');
  await size(820, 1100); await sleep(300);
  await go('#/p/' + ENACT + '/r/' + RES);
  await until('document.querySelector("#pane-sheet") && document.querySelectorAll(".near__row").length === 3', 30000);
  await shot('n2-open-resume', 820, 1100);
  await size(1440, 900);
  await go('#/p/' + SLEEP); await until('document.querySelector(".row--you") && document.querySelector("#pane-brief") && document.querySelector(".years__you")', 30000); await top();
  await shot('s1-same-serial-project');
  await go('#/projects'); await until('document.querySelectorAll(".brow").length > 100', 30000);
  await key('/'); await until('document.getElementById("j-q")');
  await typeIn('j-q', 'heart');
  await until('document.querySelectorAll(".jo").length > 5 && /heart/i.test(document.querySelector(".jo mark").textContent)', 20000);
  await shot('f1-find-heart');
  await key('Escape');
  // Kept from both years of one grant, and from another project.
  const keep = async (id, pick) => {
    await go('#/p/' + id); await until('location.hash.indexOf(' + JSON.stringify(id) + ') > 0 && document.querySelectorAll(".row .keep").length >= 5 && document.querySelector("#pane-brief")', 30000);
    await ev('(function(){var b=' + pick + '; if (b.getAttribute("aria-pressed") !== "true") b.click();})()');
  };
  await keep(ENACT, 'document.querySelectorAll(".row .keep")[0]');
  await keep(ENACT, 'document.querySelector(".row[data-id=\\"' + RES + '\\"] .keep")');
  await keep(ENACT26, 'document.querySelector(".row[data-id=\\"' + RES + '\\"] .keep")');
  const dna = await ev('fetch("/api/find?q=" + encodeURIComponent("DNA damage-induced inflammation brain")).then(r => r.json()).then(d => d.rows[0].id)');
  await keep(dna, 'document.querySelectorAll(".row .keep")[0]');
  await go('#/shortlist'); await until('document.querySelectorAll(".srow").length === 4');
  await shot('s1-shortlist-two-years');
  // A second resume and a project of your own.
  await go('#/add/resume'); await until('document.getElementById("a-text")');
  await example('Self-taught'); await until('document.getElementById("a-go")', 20000);
  await click('#a-go'); await until(placed, 60000);
  await go('#/add/project'); await until('document.getElementById("a-text")');
  await example('Outcomes research'); await until('document.getElementById("a-go")', 20000);
  await click('#a-go'); await until('/^#\\/p\\/m-/.test(location.hash) && document.querySelector("#pane-brief")', 60000);
  await go('#/'); await until('document.querySelectorAll(".mi").length >= 3 && document.querySelector(".mi--on a.mi__fit")', 30000);
  await shot('look-rail-yours-tiles');
  await go('#/projects'); await until('document.querySelectorAll(".brow").length > 100', 30000);
  await typeIn('b-q', 'sleep');
  await until('/match/.test(document.getElementById("b-n").textContent) && /sleep/i.test(document.querySelector(".brow mark") ? document.querySelector(".brow mark").textContent : "")', 20000);
  await top();
  await shot('s1-same-serial-all-projects');
  await typeIn('b-q', '');
  // The first resume shown in project lists again, at exact terms only: its rank in each year, in the switch.
  await go('#/'); await until('document.querySelector("[data-activate=\\"' + student + '\\"]")', 30000);
  await click('[data-activate="' + student + '"]');
  await go('#/p/' + ENACT); await until('document.querySelector(".row--you") && document.querySelector("#pane-brief") && document.querySelector(".years__you")', 30000); await top();
  await mix(1);
  await until('document.querySelector(".row__was") && /yours not counted/.test(document.getElementById("lfoot").textContent)', 20000);
  await sleep(500);
  await shot('n1-mix-tabs');
  await click('[data-reset="w"]'); await sleep(700);
  // Something this browser added that the server no longer holds.
  await ev('(function(){var m=JSON.parse(localStorage.getItem("rm.mine")||"[]"); m.unshift({id:"r-0000000000000000",kind:"resume",name:"older-resume.docx",text:' + JSON.stringify(resumeText + '\nAn earlier copy.') + ',added:Date.now()}); localStorage.setItem("rm.mine", JSON.stringify(m));})()');
  await reload(); await go('#/');
  await until('document.querySelector(".banner") && document.querySelector(".mi--lost") && document.querySelector(".mi--on a.mi__fit")', 30000);
  await shot('look-restart-notice-yours');

  // The hosted sign-in page, rendered to a file by the server's own template.
  const login = path.join(ROOT, 'review', 'dev', 'login.html');
  if (fs.existsSync(login)) { await send('Page.navigate', { url: 'file://' + login }); await sleep(900); await shot('14-sign-in'); }

  console.log(errors.length ? 'SCRIPT ERRORS: ' + errors.join(' | ') : 'no script errors');
  ws.close(); chrome.kill(); process.exit(errors.length ? 1 : 0);
})().catch(e => { console.error('ABORT', e.message); if (chrome) chrome.kill(); process.exit(2); });
