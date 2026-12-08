// Screenshots of every screen of the real app, resume text masked (?redact), named as the design brief asks.
// Usage: RM_BASE=http://127.0.0.1:8803 node app/tests/shots.js [folder]   (default review/shots/r1)
// Starts headless Chrome on port 9343 with its profile under review/, and stops it at the end.
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const CHROME = process.env.RM_BROWSER || (process.platform === 'darwin' ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe');
const PORT = Number(process.env.RM_DEBUG_PORT || 9343);
const BASE = (process.env.RM_BASE || 'http://127.0.0.1:8803') + '/?redact';
const OUT = path.resolve(ROOT, process.argv[2] || 'review/shots/r1');
const FIX = path.join(__dirname, 'fixtures');
const ENACT = '5U24TR004111-04', RES = '26585242';
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--remote-debugging-port=' + PORT, '--user-data-dir=' + path.join(ROOT, 'review', 'chrome-profile'), 'about:blank'], { stdio: 'ignore' });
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
  const words = () => ev('(function(){var w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),n=0,t;while(t=w.nextNode()){var p=t.parentElement;if(!p||!t.nodeValue.trim())continue;if(p.checkVisibility&&!p.checkVisibility())continue;var r=p.getBoundingClientRect();if(r.width<1||r.height<1||r.bottom<0||r.top>innerHeight||r.right<0||r.left>innerWidth)continue;n+=t.nodeValue.trim().split(/\\s+/).length;}return n;})()');
  const shot = async (name, w, h) => {
    if (w) { await size(w, h); await sleep(350); }
    await sleep(450);
    const file = name + '-' + (w || 1440) + '.png';
    const r = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(OUT, file), Buffer.from(r.result.data, 'base64'));
    console.log(file + '\t' + await words() + ' words');
  };
  const go = async hash => { await ev('location.hash = ' + JSON.stringify(hash)); await sleep(500); };
  const click = sel => ev('document.querySelector(' + JSON.stringify(sel) + ').click()');
  const key = k => ev('document.dispatchEvent(new KeyboardEvent("keydown", {key: ' + JSON.stringify(k) + ', bubbles: true}))');
  // Choose a fixture through the page's own "Choose a file" button and the browser's file chooser.
  const choose = async (sel, file) => {
    chooser = null; await click(sel);
    for (let i = 0; i < 50 && !chooser; i++) await sleep(60);
    if (!chooser) throw new Error('no file chooser for ' + sel);
    await send('DOM.setFileInputFiles', { files: [path.join(FIX, file)], backendNodeId: chooser.backendNodeId });
  };

  await send('Runtime.enable'); await send('Page.enable'); await send('DOM.enable');
  await send('Page.setInterceptFileChooserDialog', { enabled: true });
  await size(1440, 900);
  await send('Page.navigate', { url: BASE + '#/' });
  await until('document.querySelector(".bring") || document.querySelector(".desk")');
  await ev('localStorage.clear()'); await send('Page.reload'); await sleep(700);
  await until('document.querySelector(".bring")');
  await shot('01-home', 1440, 900);
  await shot('01-home', 1280, 720);

  await size(1440, 900); await sleep(200);
  await key('/'); await until('document.getElementById("j-q")');
  await ev('(function(){var i=document.getElementById("j-q"); i.value="enac"; i.dispatchEvent(new Event("input",{bubbles:true}));})()');
  await until('document.querySelectorAll(".jo").length > 0');
  await shot('02-find');
  await key('Enter');
  await until('location.hash.indexOf("' + ENACT + '") > 0 && document.querySelectorAll(".row").length === 5 && document.querySelector("#pane-brief")');
  await shot('03-project', 1440, 900);
  await shot('03-project', 1280, 720);
  await shot('03-project', 820, 1100);

  await size(1440, 900);
  await go('#/p/' + ENACT + '/r/' + RES);
  await until('document.querySelector("#pane-sheet") && document.querySelectorAll(".near__row").length === 3', 30000);
  await shot('04-resume', 1440, 900);
  await shot('04-resume', 1280, 720);

  await size(1440, 900);
  await go('#/p/' + ENACT); await until('document.querySelector("#pane-brief")');
  await click('[data-pop="w"]'); await sleep(200); await click('#pop-w [data-v="1"]');
  await until('document.querySelectorAll(".was").length > 0 && document.querySelector(".st--off")');
  await sleep(500);
  await shot('05-mix');
  await click('[data-pop="w"]'); await sleep(150); await click('#pop-w [data-v="0.25"]'); await sleep(600);

  await go('#/'); await until('document.querySelector(".bring")');
  await choose('[data-choose="resume"]', 'invented-resume.docx');
  await until('location.hash === "#/add/resume" && document.querySelector("#a-read .ok") && /invented-resume\\.docx/.test(document.getElementById("filebar").textContent)', 30000);
  await shot('06-add-resume');
  await click('#a-go');
  await until('/^#\\/r\\/r-/.test(location.hash) && document.querySelector(".tally")', 60000);
  await shot('07-placed');
  const rid = await ev('location.hash.split("/")[2]');

  await go('#/p/' + ENACT + '/r/' + rid);
  await until('document.querySelector(".row--you[data-on]") && document.querySelector("#pane-sheet.why--you")', 30000);
  await shot('08-in-list');

  await go('#/add/project'); await until('document.getElementById("a-text")');
  await choose('[data-choose="project"]', 'invented-project.txt');
  await until('document.querySelector("#a-read .ok") && /invented-project/.test(document.getElementById("filebar").textContent)', 30000);
  await click('#a-go');
  await until('/^#\\/p\\/m-/.test(location.hash) && document.querySelectorAll(".row").length >= 5 && document.querySelector("#pane-brief")', 60000);
  await shot('09-add-project');

  await go('#/'); await until('document.querySelector(".desk") && document.querySelector(".mi__best")', 30000);
  await shot('10-yours');

  await go('#/how'); await until('document.querySelectorAll(".hs").length === 5');
  await shot('11-how');

  await go('#/p/' + ENACT); await until('document.querySelectorAll(".row .keep").length >= 5');
  await ev('document.querySelectorAll(".row .keep")[0].click(); document.querySelectorAll(".row .keep")[2].click()');
  await go('#/shortlist'); await until('document.querySelectorAll(".srow").length === 2');
  await shot('12-shortlist');

  await go('#/p/' + ENACT + '/compare'); await until('document.querySelectorAll("#cmp-lines path").length > 0', 30000);
  await shot('13-rankers');

  console.log(errors.length ? 'SCRIPT ERRORS: ' + errors.join(' | ') : 'no script errors');
  ws.close(); chrome.kill(); process.exit(errors.length ? 1 : 0);
})().catch(e => { console.error('ABORT', e.message); process.exit(2); });
