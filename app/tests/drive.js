// Drives the real app in headless Edge over the DevTools protocol. Resume text is masked (?redact).
const { spawn } = require('child_process');
const fs = require('fs');
const S = __dirname, EDGE = process.env.RM_BROWSER || (process.platform === 'darwin' ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe');
const BASE = (process.env.RM_BASE || 'http://127.0.0.1:8765') + '/?redact';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const results = [], errors = [];
const ok = (name, pass, extra) => { results.push((pass ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? '  [' + extra + ']' : '')); };

(async () => {
  const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--remote-debugging-port=9333', '--user-data-dir=' + S + '/edgeprof2', 'about:blank'], { stdio: 'ignore' });
  let target;
  for (let i = 0; i < 40 && !target; i++) { await sleep(250); try { target = (await (await fetch('http://127.0.0.1:9333/json')).json()).find(t => t.type === 'page'); } catch (e) {} }
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);
  let n = 0; const waiting = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && waiting[d.id]) { waiting[d.id](d); delete waiting[d.id]; } else if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.text + ' ' + JSON.stringify(d.params.exceptionDetails.exception && d.params.exceptionDetails.exception.description)); else if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errors.push('console: ' + d.params.args.map(a => a.value).join(' ')); };
  const send = (method, params) => new Promise(r => { const id = ++n; waiting[id] = r; ws.send(JSON.stringify({ id, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(expr.slice(0, 80) + ' -> ' + JSON.stringify(r.result.exceptionDetails.exception)); return r.result.result.value; };
  const until = async (expr, ms = 8000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev('!!(' + expr + ')')) return true; await sleep(60); } return false; };
  const shot = async name => { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(S + '/h-' + name + '.png', Buffer.from(r.result.data, 'base64')); };
  const size = (w, h) => send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
  const go = async hash => { await ev('location.hash = ' + JSON.stringify(hash)); await sleep(450); };
  const click = sel => ev('document.querySelector(' + JSON.stringify(sel) + ').click()');
  const key = k => ev('document.dispatchEvent(new KeyboardEvent("keydown", {key: ' + JSON.stringify(k) + ', bubbles: true}))');
  await send('Runtime.enable'); await send('Page.enable'); await size(1500, 1000);
  const P = '#/p/4R01NS120922-02';

  await send('Page.navigate', { url: BASE + '#/' });
  ok('projects load', await until('document.querySelectorAll(".ledger tbody tr").length === 50'));
  await ev('localStorage.clear()'); await send('Page.reload'); await sleep(800); await until('document.querySelectorAll(".ledger tbody tr").length === 50');
  const total = () => ev('(document.querySelector(".tfoot .mono")||{textContent:"of 0"}).textContent.split(" of ")[1]');
  ok('count is 1,116', await total() === '1,116');
  await click('[data-page="1"]'); ok('next page', (await ev('document.querySelector(".tfoot .mono").textContent')).startsWith('51'));
  await ev('(function(){var i=document.getElementById("search"); i.value="alzheimer"; i.dispatchEvent(new Event("input",{bubbles:true}));})()');
  const found = await total();
  ok('search narrows', found !== '1,116' && found !== '0', found);
  await ev('(function(){var i=document.getElementById("search"); i.value=""; i.dispatchEvent(new Event("input",{bubbles:true}));})()');
  await click('[data-area="imaging"]'); ok('area chip', await total() === '42');
  await click('[data-slant="scope"] [data-v="none"]'); ok('blocked list', await total() === '1,126');
  await click('.ledger tbody tr'); await until('document.querySelector("#pane-brief")');
  ok('blocked project says so', await ev('!!document.querySelector(".step[data-stop]") && /Nothing was ranked/.test(document.querySelector("#pane-brief").textContent) && document.querySelectorAll(".cand").length === 0'));
  await shot('blocked');

  await go(P); ok('workspace: 5 real results', await until('document.querySelectorAll(".cand").length === 5'));
  ok('top result is the CSV top result', await ev('document.querySelector(".cand").dataset.id') === '81042872');
  await shot('brief');
  const order = () => ev('Array.from(document.querySelectorAll(".cand")).map(e => e.dataset.id).join(",")');
  const base = await order();
  await click('[data-slant="top"] [data-v="10"]'); ok('show 10', await until('document.querySelectorAll(".cand").length === 10'));
  ok('settings stay closed until asked for', await ev('document.getElementById("adjust").hidden')); await click('[data-adjust]'); ok('Adjust opens the settings', await ev('!document.getElementById("adjust").hidden && document.querySelectorAll("#adjust .slant").length === 2'));
  ok('the brief opens short', await ev('document.getElementById("more-rest").hidden')); await click('[data-more="more-rest"]'); ok('Read the rest shows the description', await ev('!document.getElementById("more-rest").hidden && !document.querySelector("[data-more=more-rest]")'));
  await click('[data-slant="w"] [data-v="1"]'); await sleep(90); await shot('reorder-mid'); await sleep(600);
  ok('exact-only reorders and dims meaning', (await order()) !== base && await ev('document.querySelectorAll(".step")[3].hasAttribute("data-off")'), '');
  await click('[data-slant="mode"] [data-v="strict"]'); ok('strict pool is 351', await until('/^351/.test(document.querySelectorAll(".step__fig")[1].textContent)'));
  await click('[data-slant="mode"] [data-v="allow_unknown"]'); await click('[data-slant="w"] [data-v="0.25"]'); await sleep(200); await click('[data-slant="top"] [data-v="5"]');
  ok('back to the default order', await until('Array.from(document.querySelectorAll(".cand")).map(e => e.dataset.id).join(",") === ' + JSON.stringify(base)));

  await click('.cand__open'); await sleep(80); await shot('pane-mid');
  ok('resume opens', await until('document.querySelector("#pane-sheet") && /81042872/.test(document.querySelector("#pane-sheet .sheet__src").textContent)'));
  await sleep(400);
  ok('evidence has highlights', await ev('document.querySelectorAll("#s-doc mark").length') > 0, await ev('document.querySelectorAll(".ev").length') + ' terms');
  ok('resume text is masked in this test', await ev('(function(){var c=document.querySelector(".ev p").cloneNode(true); c.querySelectorAll("mark").forEach(m=>m.remove()); return !/[a-wyz0-9]/i.test(c.textContent);})()'));
  await shot('resume');
  await key('k'); await sleep(260); await shot('keep-mid'); await sleep(600);
  ok('K keeps', await ev('!!document.querySelector(".cand[data-on] .bm--on") && document.querySelector("#s-keep").textContent === "Kept" && document.getElementById("badge").textContent === "1" && !!JSON.parse(localStorage.getItem("rm.kept"))["4R01NS120922-02"]'));
  await key('ArrowDown'); ok('arrow down opens the next', await until('location.hash.endsWith("/r/28396528") && /28396528/.test((document.querySelector("#pane-sheet .sheet__src")||{}).textContent)'));
  ok('the numbers behind the score are one click away', await ev('document.querySelector(".half__more").hidden')); await click('[data-nums]'); ok('Show the numbers opens them', await ev('!document.querySelector(".half__more").hidden'));
  ok('three terms first, the rest on request', await ev('(function(){var m=document.getElementById("more-ev"); if(!m) return true; if(!m.hidden) return false; document.querySelector("[data-more=more-ev]").click(); return !m.hidden;})()'));
  ok('the sheet shows both parts of the score', await ev('!!document.querySelector(".half--e") && !!document.querySelector(".half--m") && /of 781/.test(document.querySelector(".half--m").textContent)'));
  await click('.map__hit'); ok('a mark on the map opens the full text there', await until('!!document.querySelector(".doc__text mark.flash")'));
  ok('full text view', await ev('!!document.querySelector(".doc__text") && document.querySelector(".doc__text").textContent.length > 500'), 'education marked: ' + await ev('!!document.querySelector(".edu")'));
  const jump = await ev('(function(){var c=document.querySelector("[data-jump]"); if(!c) return "none"; c.click(); return String(!!document.querySelector("mark.flash"));})()');
  ok('term chip jumps to its highlight', jump !== 'false', jump);
  await shot('fulltext');
  await key('Escape'); ok('Esc returns to the brief', await until('document.querySelector("#pane-brief") && !document.querySelector("#pane-sheet")'));

  // keep a resume at rank 8 of 10, go back to 5 shown, then open it from the shortlist
  await click('[data-slant="top"] [data-v="10"]'); await until('document.querySelectorAll(".cand").length === 10');
  const eighth = await ev('document.querySelectorAll(".cand")[7].dataset.id');
  await ev('document.querySelectorAll(".cand .keep")[7].click()'); await click('[data-slant="top"] [data-v="5"]'); await until('document.querySelectorAll(".cand").length === 5');
  await go('#/shortlist'); await until('document.querySelectorAll(".ledger tbody tr").length === 2');
  await ev('document.querySelectorAll(".ledger tbody tr")[1].click()');
  ok('a kept resume outside the top 5 still opens, with its true rank', await until('document.querySelector("#pane-sheet") && /Rank 8,/.test(document.querySelector("#pane-sheet .meta").textContent) && document.querySelectorAll(".cand").length === 6 && !!document.querySelector(".also")'), eighth);
  await shot('outside'); await key('k');
  await go('#/shortlist'); ok('shortlist row', await until('document.querySelectorAll(".ledger tbody tr").length === 1'));
  await shot('shortlist');
  await send('Page.reload'); ok('shortlist survives reload', await until('document.querySelectorAll(".ledger tbody tr").length === 1'));
  await click('[data-drop]'); ok('remove empties it', await ev('/Nothing kept yet/.test(document.getElementById("stage").textContent) && !document.getElementById("badge")'));

  await go('#/new'); await until('document.getElementById("n-go")');
  ok('button waits for text', await ev('document.getElementById("n-go").disabled'));
  await click('[data-eg="0"]'); ok('the text is read as it is written', await until('/Will be ranked/.test((document.querySelector(".verdict")||{}).textContent||"") && document.querySelectorAll("#n-read .kind").length === 4')); await shot('new'); await click('#n-go');
  ok('pasted description ranks', await until('/#\\/p\\/m-[0-9a-f]{10}$/.test(location.hash) && document.querySelectorAll(".cand").length === 5', 20000), await ev('location.hash'));
  await sleep(400);
  ok('it is listed among your descriptions', await ev('fetch("/api/projects").then(function(r){return r.json()}).then(function(a){return a.filter(function(p){return p.yours}).length})') >= 1);
  await shot('match');
  await go('#/new'); await until('document.getElementById("n-go")'); await click('[data-eg="3"]'); await click('#n-go');
  ok('café text is stopped at the gate', await until('document.querySelector("#pane-brief") && /Nothing was ranked/.test(document.querySelector("#pane-brief").textContent)', 20000));
  await shot('cafe');
  // A pasted resume (the examples are invented): read, placed in every project's list, opened inside one.
  await go('#/new/resume'); await until('document.getElementById("n-go")'); await click('[data-eg="0"]');
  ok('a pasted resume is read as it is written', await until('/Passes the degree gate/.test((document.querySelector(".verdict")||{}).textContent||"")'));
  await click('#n-go');
  ok('it is placed in the project lists', await until('/#\\/fit\\/r-[0-9a-f]{10}$/.test(location.hash) && document.querySelectorAll("#fbody .ledger tbody tr").length === 5', 30000), await ev('(document.querySelector(".fit__sum")||{}).textContent'));
  await shot('fit'); await click('#fbody .ledger tbody tr');
  ok('it opens inside a project list at its own rank', await until('document.querySelector("#pane-sheet") && document.querySelector(".cand[data-on] .pill") && /of 782/.test(document.querySelector(".why__head").textContent)', 20000));
  await go('#/new/resume'); await until('document.getElementById("n-go")'); await click('[data-eg="2"]'); await click('#n-go');
  ok('a degree outside computing is stopped at the degree gate', await until('/not ranked for any project/.test((document.getElementById("fbody")||{}).textContent||"")', 20000));
  await go('#/p/does-not-exist'); ok('missing project page', await until('/Project not found/.test(document.getElementById("stage").textContent)'));
  await go('#/how'); ok('how it ranks', await until('document.querySelectorAll(".hstep").length === 5 && document.querySelectorAll(".nbar").length === 5'));
  await go('#/'); await until('document.querySelectorAll(".ledger").length === 2'); await shot('projects');
  await size(820, 1100); await go(P); await until('document.querySelectorAll(".cand").length === 5'); await sleep(300); await shot('narrow');
  ok('no horizontal overflow when narrow', await ev('document.documentElement.scrollWidth <= window.innerWidth'), await ev('document.documentElement.scrollWidth'));
  ok('no script errors', errors.length === 0, errors.join(' | ').slice(0, 400));
  console.log(results.join('\n'));
  ws.close(); edge.kill();
  process.exit(results.some(r => r.startsWith('FAIL')) ? 1 : 0);
})().catch(e => { console.log(results.join('\n')); console.error('ABORT', e.message, errors.join(' | ')); process.exit(2); });
