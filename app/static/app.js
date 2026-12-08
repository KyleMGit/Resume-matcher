/* Resume Matcher: the page talks only to the local server in app/server.py.
   Every number on screen comes from that server; nothing is made up here. */
(function () {
  'use strict';
  var AREAS = { machine_learning: 'Machine learning', statistics: 'Statistics', informatics_data: 'Informatics and data', nlp_ehr: 'Language and health records', imaging: 'Imaging', omics_pipeline: 'Omics', modeling_simulation: 'Modeling and simulation', software_engineering: 'Software engineering', signal_timeseries: 'Signals and time series' };
  // Icons are from Lucide (ISC licence).
  var G = {
    machine_learning: '<rect x="16" y="16" width="6" height="6" rx="1"/><rect x="2" y="16" width="6" height="6" rx="1"/><rect x="9" y="2" width="6" height="6" rx="1"/><path d="M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3"/><path d="M12 12V8"/>',
    statistics: '<path d="M18 7V5a1 1 0 0 0-1-1H6.5a.5.5 0 0 0-.4.8l4.5 6a2 2 0 0 1 0 2.4l-4.5 6a.5.5 0 0 0 .4.8H17a1 1 0 0 0 1-1v-2"/>',
    informatics_data: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/>',
    nlp_ehr: '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
    imaging: '<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><circle cx="12" cy="12" r="1"/><path d="M18.944 12.33a1 1 0 0 0 0-.66 7.5 7.5 0 0 0-13.888 0 1 1 0 0 0 0 .66 7.5 7.5 0 0 0 13.888 0"/>',
    omics_pipeline: '<path d="m10 16 1.5 1.5"/><path d="m14 8-1.5-1.5"/><path d="M15 2c-1.798 1.998-2.518 3.995-2.807 5.993"/><path d="m16.5 10.5 1 1"/><path d="m17 6-2.891-2.891"/><path d="M2 15c6.667-6 13.333 0 20-6"/><path d="m20 9 .891.891"/><path d="M3.109 14.109 4 15"/><path d="m6.5 12.5 1 1"/><path d="m7 18 2.891 2.891"/><path d="M9 22c1.798-1.998 2.518-3.995 2.807-5.993"/>',
    modeling_simulation: '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M7 16c.5-2 1.5-7 4-7 2 0 2 3 4 3 2.5 0 4.5-5 5-7"/>',
    software_engineering: '<path d="m18 16 4-4-4-4"/><path d="m6 8-4 4 4 4"/><path d="m14.5 4-5 16"/>',
    signal_timeseries: '<path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
    sliders: '<path d="M10 5H3"/><path d="M12 19H3"/><path d="M14 3v4"/><path d="M16 17v4"/><path d="M21 12h-9"/><path d="M21 19h-5"/><path d="M21 5h-7"/><path d="M8 10v4"/><path d="M8 12H3"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    list: '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/><path d="M14 4h7"/><path d="M14 9h7"/><path d="M14 15h7"/><path d="M14 20h7"/>',
    kept: '<path d="M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z"/>',
    bars: '<path d="M5 21v-6"/><path d="M12 21V3"/><path d="M19 21V9"/>',
    back: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    search: '<path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/>',
    copy: '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    doc: '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/>'
  };
  // Each use is a real description the system reads; the last one shows the gate saying no.
  var EXAMPLES = [
    ['Fill a role', 'A job posting for a clinical data analyst', 'We are hiring a clinical data analyst for our outcomes research group. You will build statistical models and regression analyses on electronic health records, maintain our SQL database and data management pipeline, and write reproducible Python code. Experience with machine learning methods such as random forest is a plus. A degree in statistics, biostatistics or informatics is expected.'],
    ['Staff a grant aim', 'A postdoc for single-cell and proteomics analysis', 'The lab seeks a postdoctoral fellow to analyse single-cell RNA-seq and proteomics data from tumour samples. The role involves building bioinformatics analysis pipelines, differential expression analysis and statistical models of cohort data, working closely with wet-lab scientists. Familiarity with deep learning for image analysis of histology slides is welcome.'],
    ['Build a project team', 'An engineer for MRI segmentation models', 'We need an engineer to develop deep learning models for MRI image segmentation. You will own the training data pipeline, write production software in Python, run simulation studies to stress-test models, and work with time-series data from the scanners.'],
    ['Try work outside computing', 'A café shift lead, which the gate stops', 'Lead the morning shift at a busy neighbourhood café. You will open the shop, manage a team of four baristas, handle cash, order stock and keep customers happy.'],
    ['Find a collaborator', 'Someone for a longitudinal cohort study', 'We are looking for a collaborator on a longitudinal cohort study. The work needs survival analysis and mixed-effects regression, data management for a clinical research database, and natural language processing of clinical notes from electronic health records.']
  ];
  // Invented resumes, none of a real person. The third shows the degree gate saying no.
  var RESUMES = [
    ['Information science student', 'A master’s student who works with clinical data', 'Graduate Student Researcher\n\nSummary\nMaster\'s student in information science with two years of experience building data pipelines and machine learning models on clinical data.\n\nEducation\nMaster of Science, Information Science, University of Pittsburgh, expected 2027\nBachelor of Science, Computer Science, Penn State University, 2024\n\nExperience\nResearch Assistant, Department of Biomedical Informatics, 2025 to present\nBuilt a natural language processing pipeline that extracts medication mentions from clinical notes in electronic health records. Trained and evaluated deep learning and random forest classifiers in Python. Wrote SQL queries against a clinical research database and automated data management for a longitudinal cohort study.\n\nData Engineering Intern, regional health system, summer 2024\nDeveloped reproducible data pipelines and dashboards for patient outcomes. Ran regression analysis and survival analysis on registry data with R.\n\nSkills\nPython, R, SQL, machine learning, natural language processing, statistics, data visualization, Git, Linux, cloud computing'],
    ['Bioinformatics PhD student', 'A doctoral candidate in computational genomics', 'Doctoral Candidate\n\nEducation\nPhD, Bioinformatics, University of Pittsburgh, in progress\nBachelor of Science, Biology, minor in Statistics, 2021\n\nResearch Experience\nGraduate Researcher, computational genomics laboratory, 2021 to present\nAnalysed single-cell RNA-seq and proteomics data from tumor samples. Built bioinformatics analysis pipelines for differential gene expression, sequence alignment and quality control on a high performance computing cluster. Developed statistical models of gene expression and applied machine learning to predict treatment response. Trained a deep learning model for image analysis of histology slides.\n\nTeaching Assistant, introduction to biostatistics, 2022\n\nSkills\nR, Python, Bioconductor, Nextflow, genomics, proteomics, statistics, algorithms, data visualization'],
    ['Marketing graduate', 'A degree outside computing, which the gate stops', 'Marketing Coordinator\n\nSummary\nCreative marketing coordinator with four years of experience in brand campaigns, social media and event planning.\n\nEducation\nBachelor of Arts, Marketing, Ohio University, 2020\n\nExperience\nMarketing Coordinator, consumer goods company, 2020 to present\nPlanned and ran seasonal brand campaigns across social media and email. Managed relationships with agencies and vendors, tracked campaign budgets, and reported engagement data to the sales team. Worked with the engineering team on the product launch website.\n\nSkills\nCopywriting, social media, event planning, Excel, customer relationships'],
    ['No degree stated', 'A self-taught developer, included unless you leave these out', 'Software Developer\n\nSummary\nSelf-taught developer with six years of experience building web applications and data tools.\n\nExperience\nSoftware Developer, logistics startup, 2020 to present\nBuilt the backend services and database for a shipment tracking product in Python and SQL. Wrote data pipelines that clean and load sensor time-series data, and a dashboard for data visualization. Added a machine learning model that predicts delivery delays.\n\nFreelance Web Developer, 2018 to 2020\nDesigned and built websites and small web applications for local businesses.\n\nSkills\nPython, JavaScript, SQL, software engineering, databases, machine learning, Linux, Git']
  ];
  var NDCG = [['Exact terms only', 0.5738, 1], ['Meaning only', 0.6766, 0], ['Blend 50 / 50', 0.6890, 0.5], ['Blend 25 / 75', 0.7199, 0.25]];
  var DEGREE = { doctorate: 'Doctorate', masters: 'Master’s', bachelors: 'Bachelor’s', associates: 'Associate degree' };
  var REDACT = /[?&]redact\b/.test(location.search);   // test renders: resume text shown as x's
  var PAGE = 50;

  var $ = function (id) { return document.getElementById(id); };
  var all = function (root, sel) { return Array.prototype.slice.call(root.querySelectorAll(sel)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var fmt = function (n) { return Number(n).toLocaleString('en-US'); };
  var svg = function (k) { return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">' + G[k] + '</svg>'; };
  var ico = function (k, big) { return '<span class="ico' + (big ? ' ico--lg' : '') + '" title="' + AREAS[k] + '" role="img" aria-label="' + AREAS[k] + '">' + svg(k) + '</span>'; };
  var coin = function (kind) { return '<span class="coin' + (kind ? ' coin--' + kind : '') + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + G.check + '</svg></span>'; };
  var keepMark = function (on) { return '<svg class="i bm' + (on ? ' bm--on' : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + G.kept + '</svg>'; };
  var ord = function (n) { var v = n % 100, s = ['th', 'st', 'nd', 'rd']; return fmt(n) + (s[(v - 20) % 10] || s[v] || s[0]); };
  var MIXES = [[1, 'Exact'], [0.5, '50 / 50'], [0.25, '25 / 75'], [0, 'Meaning']], SCORED = { 1: 0.5738, 0.5: 0.6890, 0.25: 0.7199, 0: 0.6766 };
  var split = function (e, m, h) { return '<span class="split" style="' + (h ? 'height:' + h + 'px;' : '') + '--e:' + e.toFixed(2) + ';--m:' + m.toFixed(2) + '"><i></i><i class="m"></i></span>'; };
  var pct = function (w) { return Math.round(w * 100) + '%'; };
  var mask = function (s) { return REDACT ? s.replace(/[a-z0-9]/gi, 'x') : s; };
  var href = function (id, rid) { return '#/p/' + encodeURIComponent(id) + (rid ? '/r/' + encodeURIComponent(rid) : ''); };
  var store = function (key, value) {
    try { if (value === undefined) return JSON.parse(localStorage.getItem(key) || 'null'); localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* private mode */ }
    return value;
  };

  var S = { overview: null, projects: [], prefs: store('rm.prefs') || { top: 5, mode: 'allow_unknown', w: 0.25 }, kept: store('rm.kept') || {}, q: '', area: '', page: 0 };
  var W = null;            // the open workspace: { id, subject, rank, rid, detail, tab }
  var route = { view: null };
  var seq = 0;

  function api(path, body) {
    var options = body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {};
    return fetch('/api/' + path, options).then(function (reply) {
      return reply.json().then(function (data) {
        if (reply.status === 401 && data.signin) { location.href = '/login'; throw new Error('Sign in first.'); }
        if (!reply.ok) { var e = new Error(data.error || 'The request failed.'); e.missing = data.missing; e.loading = data.loading; throw e; }
        return data;
      });
    }, function () { throw new Error('The app on this computer did not answer. Check that the window that started it is still open.'); });
  }
  function failure(e, retry) {
    return '<div class="notice notice--err" role="alert"><b>That did not work.</b><span>' + esc(e.message) + '</span>' + (retry ? '<button type="button" class="btn btn--sm" data-retry>Try again</button>' : '') + '</div>';
  }

  /* ---------- small components ---------- */
  function slant(name, options, value, label) {
    return '<span class="slant slant--sm" role="radiogroup" aria-label="' + esc(label) + '" data-slant="' + name + '" data-still><i class="slant__ink"></i>' + options.map(function (o) {
      return '<button type="button" role="radio" aria-checked="' + (String(o[0]) === String(value)) + '" data-v="' + o[0] + '">' + o[1] + '</button>';
    }).join('') + '</span>';
  }
  function inks(root) {
    all(root, '.slant').forEach(function (el) {
      var buttons = all(el, 'button'), on = el.querySelector('[aria-checked="true"]'), ink = el.querySelector('.slant__ink');
      if (!on) return;
      var first = on === buttons[0], last = on === buttons[buttons.length - 1], lean = 8;
      ink.style.setProperty('--sl', first ? '0px' : lean + 'px'); ink.style.setProperty('--sr', last ? '0px' : lean + 'px');
      ink.style.width = (on.offsetWidth + (first ? 0 : lean / 2) + (last ? 0 : lean / 2)) + 'px';
      ink.style.transform = 'translateX(' + (on.offsetLeft - (first ? 0 : lean / 2)) + 'px)';
      requestAnimationFrame(function () { el.removeAttribute('data-still'); });
    });
  }
  function degreeLine(r) {
    if (r.degrees && r.degrees.length) {
      var level = ['doctorate', 'masters', 'bachelors', 'associates'].filter(function (k) { return r.degrees.indexOf(k) >= 0; })[0];
      var fields = (r.fields || []).map(function (f) { return f.replace(/_/g, ' '); });
      return (DEGREE[level] || 'Degree') + (fields.length ? ' in ' + fields.slice(0, 2).join(' and ') : '');
    }
    if (r.reason === 'PASS_DEGREE_UNKNOWN') return 'No degree stated';
    if (r.reason === 'PASS_SKILL_EVIDENCE') return 'No computing degree; tools listed';
    return 'Degree outside computing';
  }
  function sentences(t) {
    // Stored text with no capitals at all is shown with sentence capitals, for reading only.
    var lower = t === t.toLowerCase(), out = [], hold = '';
    (t.match(lower ? /[^.!?]+[.!?]+(?=\s|$)|[^.!?]+$/g : /[^.!?]+[.!?]+(?=\s+[A-Z(]|$)|[^.!?]+$/g) || [t]).forEach(function (piece) {
      hold += piece;
      if (hold.trim().length >= 60) { out.push(hold); hold = ''; }
    });
    if (hold.trim()) out.push(hold);
    return lower ? out.map(function (s) { return s.replace(/^(\s*)([a-z])/, function (m, a, b) { return a + b.toUpperCase(); }); }) : out;
  }
  function isKept(id, rid) { return !!(S.kept[id] && S.kept[id].items[rid]); }
  function keptCount() { return Object.keys(S.kept).reduce(function (n, k) { return n + Object.keys(S.kept[k].items).length; }, 0); }

  /* ---------- shell ---------- */
  function drawRail() {
    var note = document.querySelector('.rail__note');
    if (S.overview && S.overview.hosted && note && !note.dataset.hosted) { note.dataset.hosted = '1'; note.innerHTML = 'Private course demo. Resume text is scrubbed, not anonymous: do not copy or share it.<form method="post" action="/logout" style="margin-top:8px"><button type="submit" class="link" style="padding:0;border:0;background:none;font-size:inherit">Sign out</button></form>'; }
    $('nav-new').innerHTML = svg('plus') + 'New match';
    var n = keptCount(), v = route.view;
    $('nav').innerHTML =
      '<a class="nav" href="#/"' + (v === 'projects' || (v === 'work' && !(W && (W.extra || (W.subject && W.subject.yours)))) ? ' aria-current="page"' : '') + '>' + svg('list') + '<span>Projects</span></a>' +
      '<a class="nav" href="#/shortlist"' + (v === 'short' ? ' aria-current="page"' : '') + '>' + svg('kept') + '<span>Shortlist</span>' + (n ? '<b class="num" id="badge">' + n + '</b>' : '') + '</a>' +
      '<a class="nav" href="#/how"' + (v === 'how' ? ' aria-current="page"' : '') + '>' + svg('bars') + '<span>How it ranks</span></a>';
    var mine = [];
    $('mine').hidden = true;
    $('mine').innerHTML = '<h2>Your matches</h2>' + mine.map(function (p) {
      return '<a class="nav" href="' + href(p.id) + '"' + (v === 'work' && route.id === p.id ? ' aria-current="page"' : '') + '>' + svg('doc') + '<span>' + esc(p.title) + '</span></a>';
    }).join('');
  }
  function parse() {
    var parts = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
    // A project, with one resume open, or two side by side, or the three rankers compared.
    if (parts[0] === 'p' && parts[1]) return { view: 'work', id: parts[1], rid: parts[2] === 'r' ? parts[3] : null, vs: parts[2] === 'r' && parts[4] === 'vs' ? parts[5] : null, cmp: parts[2] === 'compare' };
    if (parts[0] === 'new') return { view: 'new', dir: parts[1] === 'resume' ? 'resume' : 'work' };
    if (parts[0] === 'fit' && parts[1]) return { view: 'fit', id: parts[1] };
    if (parts[0] === 'shortlist') return { view: 'short' };
    if (parts[0] === 'how') return { view: 'how' };
    return { view: 'projects' };
  }
  // Leave, then enter: the old page slides out the way the new one comes in.
  function swap(el, dx, dy, draw) {
    var mine = ++seq;
    el.style.setProperty('--dx', dx + 'px'); el.style.setProperty('--dy', dy + 'px');
    var old = el.firstElementChild;
    if (!old || matchMedia('(prefers-reduced-motion: reduce)').matches) { draw(); return; }
    old.classList.add('leave');
    setTimeout(function () {
      if (mine !== seq) return;
      draw();
      if (el.firstElementChild) el.firstElementChild.classList.add('enter');
    }, 150);
  }
  function render() {
    var next = parse(), prev = route;
    route = next;
    if (next.view === 'work' && prev.view === 'work' && prev.id === next.id && W && W.rank) { drawRail(); showRoute(); return; }
    var depth = { projects: 0, short: 0, how: 0, new: 0, fit: 1, work: 1 };
    var dx = (depth[next.view] - (depth[prev.view] || 0)) * 16;
    swap($('stage'), dx, dx ? 0 : 8, function () {
      W = null;
      ({ projects: drawProjects, work: drawWork, new: drawNew, fit: drawFit, short: drawShort, how: drawHow })[next.view]();
      drawRail();
      $('stage').scrollTop = 0;
    });
  }

  /* ---------- projects ---------- */
  function visible() {
    var q = S.q.trim().toLowerCase();
    return S.projects.filter(function (p) {
      if (p.yours) return false;
      if (S.area === 'none' ? p.computational : !p.computational) return false;
      if (S.area && S.area !== 'none' && p.signals.indexOf(S.area) < 0) return false;
      return !q || (p.title + ' ' + p.id + ' ' + p.dept + ' ' + p.agency).toLowerCase().indexOf(q) >= 0;
    });
  }
  function projectRows(rows) {
    return rows.map(function (p) {
      var kept = S.kept[p.id] ? Object.keys(S.kept[p.id].items).length : 0;
      var sub = [p.agency, p.dept && p.dept !== 'Miscellaneous' ? p.dept : ''].filter(Boolean).join(', ');
      return '<tr data-open="' + esc(href(p.id)) + '" tabindex="0" role="link" title="' + esc(p.id) + '"><td class="wrap"><b>' + esc(p.title) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</td>' +
        '<td class="r">' + (kept ? '<span class="tag">' + keepMark(true) + kept + ' kept</span>' : '') + '</td></tr>';
    }).join('');
  }
  function tableHead() { return '<colgroup><col><col style="width:110px"></colgroup>'; }
  function drawProjects() {
    var o = S.overview, counts = {}, kind = S.area && S.area !== 'none';
    S.projects.forEach(function (p) { if (!p.yours) p.signals.forEach(function (k) { counts[k] = (counts[k] || 0) + 1; }); });
    var chip = function (key, label, n, icon) { return '<button type="button" class="fchip" data-area="' + key + '" aria-pressed="' + (S.area === key) + '">' + (icon ? svg(icon) : '') + label + (n == null ? '' : '<span class="num">' + fmt(n) + '</span>') + '</button>'; };
    $('stage').innerHTML = '<div class="page page--read"><h1 class="h1">Projects</h1>' +
      '<p class="meta">Open a research project to see which resumes fit it, and why. ' + fmt(o.computational) + ' University of Pittsburgh NIH projects name computing work; ' + fmt(o.resumes) + ' resumes are on file.</p>' +
      '<div id="desk"></div>' +
      '<div class="tools">' + slant('scope', [['', 'Computational'], ['none', 'Stopped at the gate']], S.area === 'none' ? 'none' : '', 'Which projects') +
        '<button type="button" class="btn btn--sm" id="kindbtn" data-kinds aria-expanded="' + !!kind + '"' + (S.area === 'none' ? ' hidden' : '') + '>' + svg('sliders') + 'Kind of work</button>' +
        '<label class="search">' + svg('search') + '<input id="search" type="search" placeholder="Search projects" autocomplete="off" spellcheck="false" aria-label="Search projects by title, number or department" value="' + esc(S.q) + '"></label></div>' +
      '<div class="chips" id="kinds" role="group" aria-label="Kind of computational work"' + (kind ? '' : ' hidden') + '>' + chip('', 'All kinds') +
        Object.keys(AREAS).map(function (k) { return chip(k, AREAS[k], counts[k] || 0, k); }).join('') + '</div>' +
      '<div id="tables"></div></div>';
    inks($('stage')); drawDesk(); drawTables();
  }
  // Recent work, so the page opens on what you were doing.
  function drawDesk() {
    var by = {}; S.projects.forEach(function (p) { by[p.id] = p; });
    var ids = S.projects.filter(function (p) { return p.yours; }).map(function (p) { return p.id; });
    Object.keys(S.kept).forEach(function (id) { if (ids.indexOf(id) < 0 && by[id]) ids.push(id); });
    ids = ids.filter(function (id) { return by[id].computational; });
    // With nothing of your own yet, the page offers the projects whose results people have graded.
    var start = !ids.length ? (S.overview.graded || []).filter(function (g) { return by[g.id]; }).slice(0, 3) : [];
    $('desk').innerHTML = S.q || S.area ? '' : ids.length ? '<div class="desk">' + ids.slice(-3).reverse().map(function (id) {
      var p = by[id], n = S.kept[id] ? Object.keys(S.kept[id].items).length : 0;
      return '<a class="tile" href="' + href(id) + '"><b>' + esc(p.title) + '</b>' +
        (n ? '<span class="tag">' + keepMark(true) + n + ' kept</span>' : '<span class="tile__none">' + (p.computational ? 'Nothing kept yet' : 'Stopped at the gate') + '</span>') + '</a>';
    }).join('') + '</div>' : start.length ? '<h2 class="desk__h">Start here</h2><div class="desk">' + start.map(function (g) {
      return '<a class="tile" href="' + href(g.id) + '"><b>' + esc(by[g.id].title) + '</b><span class="tile__none">' + g.resumes + ' of its resumes graded by hand</span></a>';
    }).join('') + '</div>' : '';
  }
  function drawTables() {
    var rows = visible(), pages = Math.max(1, Math.ceil(rows.length / PAGE)), stopped = S.area === 'none';
    S.page = Math.min(S.page, pages - 1);
    var from = S.page * PAGE, shown = rows.slice(from, from + PAGE);
    $('tables').innerHTML = (rows.length ? '<table class="ledger">' + tableHead(stopped) + '<tbody>' + projectRows(shown, stopped) + '</tbody></table>' +
      '<div class="tfoot"><span class="mono">' + fmt(from + 1) + '–' + fmt(from + shown.length) + ' of ' + fmt(rows.length) + '</span><div><button type="button" class="btn btn--sm" data-page="-1"' + (S.page ? '' : ' disabled') + '>Previous</button><button type="button" class="btn btn--sm" data-page="1"' + (S.page < pages - 1 ? '' : ' disabled') + '>Next</button></div></div>'
      : '<p class="oneline">No project matches. <button type="button" class="link" data-clear>Clear the search and filter</button></p>');
  }

  /* ---------- workspace ---------- */
  function drawWork() {
    var id = route.id;
    // A pasted resume opened from its own page is ranked here as one more member of the pool.
    W = { id: id, tab: 'evidence', extra: /^r-/.test(route.rid || '') ? route.rid : null };
    $('stage').innerHTML = '<div class="page page--fill" id="work"><div class="whead">' + (W.extra ? '<a class="back" href="#/fit/' + encodeURIComponent(W.extra) + '">' + svg('back') + 'Your resume</a>' : '<a class="back" href="#/">' + svg('back') + 'Projects</a>') + '<div id="whead"><div style="margin-top:14px;max-width:560px"><i class="sk" style="height:22px"></i></div></div>' +
      '<div class="run" id="run"></div>' +
      '<div class="adjust" id="adjust" hidden><div class="ctl"><span class="label">Resumes with no degree stated</span>' + slant('mode', [['allow_unknown', 'Include'], ['strict', 'Leave out']], S.prefs.mode, 'Resumes with no degree stated') + '</div>' +
        '<div class="ctl"><span class="label">Score mix, exact terms to meaning</span>' + slant('w', MIXES, S.prefs.w, 'Score mix: exact terms to meaning') + '</div><p class="adjust__note" id="mixnote"></p></div></div>' +
      '<div class="work" id="workgrid"><aside class="cands"><div class="cands__head"><h2 class="h3">Ranked resumes</h2><label class="cands__top"><span class="label">Show</span>' + slant('top', [[5, '5'], [10, '10'], [20, '20']], S.prefs.top, 'Resumes shown') + '</label></div>' +
        '<div class="cands__scroll"><p class="graded" id="graded" hidden></p><ol class="cands__list" id="cands"></ol><p class="cands__foot"><a class="btn btn--sm" id="cmp-link" href="' + href(id) + '/compare">' + svg('bars') + 'Compare the three rankers</a></p></div></aside>' +
      '<div class="reader" id="reader"><div class="panes" id="panes"></div></div></div></div>';
    inks($('work'));
    Promise.all([api('subject?id=' + encodeURIComponent(id)), rankRequest(id, route.rid)]).then(function (got) {
      if (!W || W.id !== id) return;
      W.subject = got[0]; W.rank = got[1];
      drawHead(); drawRun(); drawCands(false); drawRail();
      showRoute(true);
    }).catch(function (e) {
      if (!W || W.id !== id) return;
      // A pasted resume from before the app restarted: open the project without it.
      if (e.missing && W.extra) { location.replace(href(id)); return; }
      $('work').innerHTML = '<div class="whead"><a class="back" href="#/">' + svg('back') + 'Projects</a><div style="margin-top:16px">' +
        (e.missing ? '<h1 class="h1 h1--long">Project not found</h1><p class="meta">It may be a pasted description from before the app was restarted. <a class="link" href="#/">Back to projects</a></p>' : failure(e, true)) + '</div></div>';
    });
  }
  function rankRequest(id, include) { return api('rank?id=' + encodeURIComponent(id) + '&top=' + S.prefs.top + '&mode=' + S.prefs.mode + '&w=' + S.prefs.w + (include && !/^r-/.test(include) ? '&include=' + encodeURIComponent(include) : '') + (W && W.id === id && W.extra ? '&extra=' + encodeURIComponent(W.extra) : '')); }
  // Every resume the list holds: the ones shown, then any opened or pasted one that ranks below them.
  function rows() { return W.rank.results.concat(W.rank.also || [], W.rank.mine || []); }
  function drawHead() {
    var s = W.subject;
    var meta = s.yours ? 'Your description' : [s.agency, s.dept && s.dept !== 'Miscellaneous' ? s.dept : ''].filter(Boolean).map(esc).join(', ');
    $('whead').innerHTML = '<h1 class="h1 h1--long"' + (s.yours ? '' : ' title="' + esc(s.id) + (s.year ? ', fiscal year ' + s.year : '') + '"') + '>' + esc(s.title) + '</h1><p class="meta">' + meta + '</p>' +
      (s.signals.length ? '<div class="kinds whead__kinds"><span class="label">Looking for</span>' + s.signals.map(function (k) { return '<span class="kind" title="Found in: ' + esc((s.evidence[k] || []).join(', ')) + '">' + svg(k) + AREAS[k] + '</span>'; }).join('') + '</div>' : '');
  }
  // The five steps on one line: a name and the one number that step produced. The rest is in each step's tooltip.
  function drawRun() {
    var s = W.subject, r = W.rank, c = r.counts, w = r.weight, t = r.timing, stop = !r.computational;
    // The two steps that have a setting are buttons: pressing one opens that setting.
    var step = function (name, fig, tip, flag, opens) { var tag = opens ? 'button type="button" data-adjust="' + opens + '" aria-controls="adjust"' : 'div'; return '<' + tag + ' class="step"' + (flag ? ' data-' + flag : '') + (tip ? ' title="' + esc(tip) + '"' : '') + '><span class="step__name">' + name + '</span><span class="step__fig">' + fig + '</span></' + (opens ? 'button' : 'div') + '>'; };
    var names = ['Project gate', 'Degree gate', '<i class="sw"></i>Exact terms', '<i class="sw sw--m"></i>Meaning', 'Blend'];
    $('workgrid').classList.toggle('work--solo', stop);
    $('graded').hidden = true;
    if (stop) { $('adjust').hidden = true; $('run').innerHTML = step(names[0], 'Stopped <small>the other four steps did not run</small>', 'No computational work named', 'stop'); return; }
    $('run').innerHTML =
      step(names[0], s.signals.length + ' <small>' + (s.signals.length === 1 ? 'kind' : 'kinds') + ' of work</small>', s.signals.map(function (k) { return AREAS[k]; }).join(', ')) +
      step(names[1], fmt(c.pool) + ' <small>resumes pass</small>', fmt(c.pool) + ' of ' + fmt(c.collection) + ' resumes ' + (r.mode === 'strict' ? 'state a computing degree' : 'state a computing degree, or none at all') + '. Press to change', '', 'mode') +
      step(names[2], w === 0 ? '<small>Not used</small>' : fmt(c.exact) + ' <small>share a term</small>', c.terms_in_resumes + ' of the ' + c.terms + ' terms appear in a resume. Took ' + t.exact_ms.toFixed(1) + ' ms', w === 0 ? 'off' : '') +
      step(names[3], w === 1 ? '<small>Not used</small>' : (r.best_cosine == null ? '–' : r.best_cosine.toFixed(2)) + ' <small>closest</small>', 'Cosine of the closest resume. Every passing resume is compared. Took ' + t.meaning_ms.toFixed(1) + ' ms', w === 1 ? 'off' : '') +
      step(names[4], pct(w) + ' / ' + pct(1 - w), 'Exact terms to meaning. Press to change. Took ' + t.blend_ms.toFixed(1) + ' ms', '', 'w') +
      '<button type="button" class="btn btn--sm run__adj" data-adjust aria-expanded="' + !$('adjust').hidden + '" aria-controls="adjust">' + svg('sliders') + 'Adjust</button>';
    // How well this mix ranks: across every project (the AI judge), and on this one where people graded it.
    var g = r.graded, overall = SCORED[w] == null || r.mode !== 'allow_unknown' ? '' : 'At this mix, mean nDCG@5 over all ' + fmt(S.overview.computational) + ' projects is <b>' + SCORED[w].toFixed(2) + '</b>.';
    $('mixnote').innerHTML = overall + (g && g.ndcg5 != null ? ' On this project’s hand grades it is <b>' + g.ndcg5.toFixed(2) + '</b>.' : '');
    if (g) {
      $('graded').hidden = false;
      $('graded').innerHTML = '<span title="nDCG@5 of this top five against the grades people gave this project’s resumes"><b>Hand grades</b> ' + (g.ndcg5 == null ? g.ungraded + ' of the top five ungraded' :
        'nDCG@5 <b class="mono">' + g.ndcg5.toFixed(2) + '</b>') + '</span><span class="graded__key">' + gradeMark(3) + 'yes' + gradeMark(1) + 'partly' + gradeMark(0) + 'no</span>';
    }
  }
  function gradeMark(g) { return g == null ? '' : '<span class="grade grade--' + g + '" title="Hand grade: ' + (g === 3 ? 'relevant' : g === 1 ? 'partly relevant' : 'not relevant') + '">' + g + '</span>'; }
  function drawSpread() {}
  function candHTML(r) {
    var w = W.rank.weight;
    return '<li class="cand" data-id="' + esc(r.id) + '"' + (W.rid === r.id ? ' data-on' : '') + '><span class="cand__rank">' + r.rank + '</span>' +
      '<div class="cand__body"><span class="cand__top"><span class="cand__title' + (r.degrees && r.degrees.length ? '' : ' cand__title--none') + '">' + (r.yours ? '<span class="pill pill--ink">Pasted</span>Your resume' : esc(degreeLine(r))) + '</span>' + gradeMark(r.grade) + '</span>' +
      // What sets this row apart from its neighbours: its heaviest matched terms, and where it stood before the last change.
      '<span class="cand__sub"><span class="cand__terms">' + (r.top_terms && r.top_terms.length ? r.top_terms.map(function (t) { return esc(t.term); }).join(' · ') : 'None of the project’s terms') + '</span>' + trailHTML(r) + '</span>' +
      '<span class="cand__score">' + split(w * r.exact * 100, (1 - w) * r.meaning * 100) + '<span class="num">' + r.score.toFixed(2) + '</span></span></div>' +
      '<a class="cand__open" href="' + href(W.id, r.id) + '" aria-label="Open resume ranked ' + r.rank + '"></a>' +
      (r.yours ? '' : '<button type="button" class="keep" data-keep="' + esc(r.id) + '" aria-pressed="' + isKept(W.id, r.id) + '" aria-label="Keep resume ranked ' + r.rank + '" title="Keep">' + keepMark(isKept(W.id, r.id)) + '</button>') + '</li>';
  }
  // After the mix or the degree setting changes, each row says where it stood before.
  function trailHTML(r) {
    var t = W.trail; if (!t || r.rank > t.top) return '';
    var was = t.ranks[r.id];
    if (was === r.rank) return '';
    if (was === undefined) return '<span class="cand__was cand__was--new">new to the top ' + t.top + '</span>';
    return '<span class="cand__was cand__was--' + (was > r.rank ? 'up' : 'down') + '">' + (was > r.rank ? '▲' : '▼') + ' was ' + ord(was) + '</span>';
  }
  function drawCands(moved) {
    var list = $('cands'), r = W.rank, before = {};
    if (moved) all(list, '.cand').forEach(function (el) { before[el.dataset.id] = el.getBoundingClientRect().top; });
    list.innerHTML = r.results.map(candHTML).join('') + (r.also || r.mine ? '<li class="also">Outside the resumes shown</li>' + (r.also ? candHTML(r.also) : '') + (r.mine ? candHTML(r.mine) : '') : '');
    var lit = list.querySelector('.cand[data-on]'); if (lit && !moved) lit.scrollIntoView({ block: 'nearest' });
    if (!moved) return;
    // Rows glide from where they were to where they now rank.
    all(list, '.cand').forEach(function (el) {
      var was = before[el.dataset.id];
      if (was === undefined) { el.classList.add('fresh'); return; }
      var delta = was - el.getBoundingClientRect().top;
      if (!delta) return;
      el.style.transform = 'translateY(' + delta + 'px)';
      requestAnimationFrame(function () { el.classList.add('flip'); el.style.transform = ''; });
      setTimeout(function () { el.classList.remove('flip'); }, 400);
    });
  }
  function rerank() {
    if (route.view === 'fit') { loadFit(); return; }
    var id = W.id, old = W.rank, ranks = {};
    old.results.forEach(function (r) { ranks[r.id] = r.rank; });
    rankRequest(id, W.rid).then(function (rank) {
      if (!W || W.id !== id) return;
      // Only a change of mix or degree setting leaves a trail; showing more rows does not.
      W.trail = rank.weight !== old.weight || rank.mode !== old.mode ? { ranks: ranks, top: Math.min(old.top, rank.top) } : null;
      W.rank = rank; drawRun(); drawCands(true);
      if (route.cmp) showCompare(true); else if (W.rid) showRoute(true);
    }).catch(function (e) { $('run').insertAdjacentHTML('afterend', failure(e)); });
  }
  function briefHTML() {
    var s = W.subject, r = W.rank, body = sentences(s.abstract), lead = body.splice(0, 2).join(' '), paras = [];
    for (var i = 0; i < body.length; i += 4) paras.push('<p>' + esc(body.slice(i, i + 4).join(' ').trim()) + '</p>');
    var stopped = !r.computational ? '<div class="notice"><b>Nothing was ranked.</b><span>The project gate found no computational work in this text.' + (s.yours ? ' Say what the work involves: methods, tools, data.' : '') + '</span>' + (s.yours ? '<a class="btn btn--sm" href="#/new">Write another description</a>' : '') + '</div>' : '';
    var nolex = r.computational && s.yours && !s.terms.length ? '<div class="notice"><b>Ranked on meaning only.</b><span>No known project term appears word for word in this text.</span></div>' : '';
    var all = s.terms_in_resumes, first = all.slice(0, 10), more = all.slice(10), n = s.terms.length;
    return '<div class="card" id="pane-brief"><div class="card__pad brief">' + stopped + nolex +
      (r.computational && all.length ? '<section><h2 class="h2">Terms to look for</h2><div class="terms" title="' + n + (s.yours ? ' known project terms in your text' : ' terms assigned by NIH') + ', ' + all.length + ' found in resumes">' + first.map(function (t) { return '<span class="chip">' + esc(t) + '</span>'; }).join('') +
        (more.length ? '<span id="more-terms" hidden style="display:contents">' + more.map(function (t) { return '<span class="chip">' + esc(t) + '</span>'; }).join('') + '</span><button type="button" class="chip chip--plain" data-more="more-terms">+' + more.length + ' more</button>' : '') + '</div></section>' : '') +
      '<section><h2 class="h2">Description</h2><p class="lead">' + esc(lead.trim()) + '</p>' + (paras.length ? '<div class="rest" id="more-rest" hidden>' + paras.join('') + '</div><button type="button" class="link" data-more="more-rest">Read the rest</button>' : '') + '</section></div></div>';
  }
  function textHTML(d, from, to) {
    // Walk the text once, laying highlights and removed-detail markers over it.
    var marks = d.spans.map(function (s, i) { return [s[0], s[1], 'm', s[2], i]; }).concat(d.removed.map(function (s) { return [s[0], s[1], 'x']; }))
      .filter(function (s) { return s[0] >= from && s[1] <= to; }).sort(function (a, b) { return a[0] - b[0]; });
    var out = '', at = from;
    marks.forEach(function (m) {
      if (m[0] < at) return;
      out += esc(mask(d.text.slice(at, m[0])));
      out += m[2] === 'x' ? '<span class="cut" role="img" aria-label="detail removed"></span>' : '<mark data-t="' + m[3] + '" data-s="' + m[4] + '">' + esc(d.text.slice(m[0], m[1])) + '</mark>';
      at = m[1];
    });
    return out + esc(mask(d.text.slice(at, to)));
  }
  function excerpt(d, span) {
    var a = Math.max(0, span[0] - 90), b = Math.min(d.text.length, span[1] + 90);
    while (a > 0 && /\S/.test(d.text[a - 1]) && span[0] - a < 110) a--;
    while (b < d.text.length && /\S/.test(d.text[b]) && b - span[1] < 110) b++;
    return (a > 0 ? '… ' : '') + textHTML(d, a, b).replace(/\n+/g, ' ') + (b < d.text.length ? ' …' : '');
  }
  // The resume drawn as one line from first character to last: where each term was found
  // (taller marks weighed more), the education section the gate read, and details removed.
  function mapHTML(d, pick) {
    var n = d.text.length || 1, most = Math.max.apply(null, d.found.map(function (f) { return f.weight; }).concat(0.0001));
    var at = function (x) { return (x / n * 100).toFixed(2) + '%'; };
    return '<div class="map" title="Where the terms fall, from the start of the resume to the end"><div class="map__track" id="map">' +
      (d.education ? '<span class="map__edu" style="left:' + at(d.education[0]) + ';width:' + at(d.education[1] - d.education[0]) + '" title="The education section the degree gate read"></span>' : '') +
      (W.near && W.near.id === d.id ? W.near.passages.map(function (p) { return '<span class="map__near" style="left:' + at(p[0]) + ';width:' + at(p[1] - p[0]) + '" title="One of the passages closest in meaning to the project"></span>'; }).join('') : '') +
      d.spans.map(function (s, i) { var f = d.found[s[2]]; return '<button type="button" class="map__hit' + (pick == null || pick === s[2] ? ' on' : '') + '" data-hit="' + i + '" data-term="' + s[2] + '" style="left:' + at(s[0]) + ';height:' + Math.round(30 + 70 * f.weight / most) + '%" aria-label="' + esc(f.term) + ', open in the full text" title="' + esc(f.term) + '"></button>'; }).join('') +
      '</div></div>';
  }
  function docHTML(d) {
    var s = W.subject, total = d.found.reduce(function (sum, f) { return sum + f.weight; }, 0) || 1, terms = d.found.length + d.missing.length;
    var text = function () { var e = d.education; return '<div class="doc__text">' + (e ? textHTML(d, 0, e[0]) + '<span class="edu">' + textHTML(d, e[0], e[1]) + '</span>' + textHTML(d, e[1], d.text.length) : textHTML(d, 0, d.text.length)) + '</div>'; };
    if (W.tab === 'full') return (d.found.length ? mapHTML(d, null) : '') + text();
    var pick = Math.min(W.pick || 0, Math.max(d.found.length - 1, 0));
    var asks = terms ? '<p class="side__count"><b>' + d.found.length + ' of its ' + terms + ' terms</b> are in this resume</p><div class="terms">' +
        d.found.map(function (f, i) { return '<button type="button" class="chip chip--hit" data-pick="' + i + '" data-term="' + i + '" aria-pressed="' + (i === pick) + '">' + esc(f.term) + '</button>'; }).join('') +
        (d.missing.length ? '<span id="more-miss" hidden style="display:contents">' + d.missing.map(function (t) { return '<span class="chip chip--miss">' + esc(t) + '</span>'; }).join('') + '</span><button type="button" class="chip chip--plain" data-more="more-miss">' + d.missing.length + ' not found</button>' : '') + '</div>'
        : '<p class="side__count">No known project term appears in this description.</p>';
    var has = d.found.length ? mapHTML(d, pick) +
      d.found.map(function (f, i) {
        var span = d.spans.filter(function (x) { return x[2] === i; })[0];
        return '<div class="ev" data-ev="' + i + '"' + (i === pick ? '' : ' hidden') + ' title="' + f.times + '× in this resume, in ' + fmt(f.in_resumes) + ' resumes overall"><div class="ev__term">' + esc(f.term) + '<span class="num">' + Math.round(f.weight / total * 100) + '% of the exact-terms score</span></div>' +
          (span ? '<p>' + excerpt(d, span) + '</p>' : '<p class="ev__none">Matched after tool names were normalised.</p>') + '</div>';
      }).join('') : '<p class="side__count">None of the project’s terms. It ranked on meaning alone.</p>';
    // The project on the left, the resume on the right.
    return '<div class="sides"><section class="side side--p"><h3 class="side__h">The project asks for</h3><p class="side__lead">' + esc((sentences(s.abstract)[0] || '').trim()) + '</p>' + asks + '</section>' +
      '<section class="side side--r"><h3 class="side__h">This resume has</h3>' + has + '</section></div>';
  }
  function resumeHTML(d, r) {
    var w = W.rank.weight, g = d.gate, kept = isKept(W.id, d.id), c = W.rank.counts, total = d.found.length + d.missing.length;
    W.pick = 0;
    var e = w * r.exact, m = (1 - w) * r.meaning, names = d.found.slice(0, 3).map(function (f) { return f.term; });
    var list = names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0];
    var row = function (kind, name, say, part, share, facts, note) {
      return '<div class="why__row half half--' + kind + (share ? '' : ' half--off') + '"><i class="sw' + (kind === 'm' ? ' sw--m' : '') + '"></i><div class="why__txt"><b>' + name + '</b><p>' + say + '</p>' +
        '<div class="half__more" hidden><dl class="facts">' + facts.map(function (f) { return '<div><dt>' + f[0] + '</dt><dd>' + f[1] + '</dd></div>'; }).join('') + '</dl>' + (note ? '<p class="half__note">' + note + '</p>' : '') + '</div></div>' +
        '<span class="why__fig">' + (share ? '+' + part.toFixed(2) : '') + '</span></div>';
    };
    var rowM = row('m', 'Meaning', !(1 - w) ? 'Not used at this mix' : r.meaning_rank ? '<b>' + ord(r.meaning_rank) + ' closest of ' + fmt(c.meaning) + '</b> to the project description, read as a whole' : 'Not compared', m, 1 - w,
      [['Cosine', r.cosine == null ? 'none' : r.cosine.toFixed(3)], ['Scaled within this project', r.meaning.toFixed(2)], ['Share of the mix', pct(1 - w)]], 'The whole resume is compared at once. The closest passages below show where the likeness is strongest; they are not how the score is made.');
    var rowE = row('e', 'Exact terms', !w ? 'Not used at this mix' : d.found.length ? '<b>' + d.found.length + ' of the project’s ' + total + ' terms</b> appear in it, led by ' + esc(list) + (r.exact_rank ? '. ' + ord(r.exact_rank) + ' of ' + fmt(c.exact) + ' on these alone' : '') : 'None of the project’s ' + total + ' terms appear in it', e, w,
      [['BM25', r.bm25.toFixed(2)], ['Scaled within this project', r.exact.toFixed(2)], ['Share of the mix', pct(w)]]);
    var gateRow = '<div class="why__row">' + coin('ink') + '<div class="why__txt"><b>Eligible</b><p>' + (g.reason === 'PASS' ? 'States a computing degree in its ' + (g.scope === 'education_section' ? 'education section' : 'text') + ', so it passed the degree gate'
      : g.reason === 'PASS_DEGREE_UNKNOWN' ? 'States no degree. Resumes like this are included unless you leave them out' : 'Outside the degree gate at this setting') + '</p></div><span class="why__fig"></span></div>';
    // For a pasted resume: the project's heaviest terms it does not contain.
    var lack = d.yours && w && d.lacking && d.lacking.length ? '<div class="why__row">' + svg('plus') + '<div class="why__txt"><b>What would move it up</b><p>The project’s heaviest terms it lacks are ' +
      d.lacking.map(function (t) { return '<span class="chip chip--miss">' + esc(t) + '</span>'; }).join(' ') + '. Where one is true of this person, naming it would raise the exact-terms part.</p></div><span class="why__fig"></span></div>' : '';
    // The row just above in the list, or the one below the first, to set this resume beside.
    var shown = rows(), at = shown.map(function (x) { return x.id; }).indexOf(d.id), other = shown[at > 0 ? at - 1 : 1];
    var near = 1 - w ? '<section class="near" id="near"><div class="near__head"><h3 class="h3"><i class="sw sw--m"></i>Closest passages</h3><span class="label">read one at a time against the project</span></div><div id="near-body"><i class="sk" style="height:14px"></i><i class="sk" style="height:14px;width:70%"></i></div></section>' : '';
    return '<div class="sheetwrap">' +
      '<article class="card sheet" id="pane-sheet" aria-label="Resume" tabindex="-1">' +
      '<header class="card__top"><span class="rankmark" aria-hidden="true"><small>rank</small>' + r.rank + '</span><div class="sheet__id"><h2 class="h2">' + esc(degreeLine({ degrees: g.degrees, fields: g.fields, reason: g.reason })) + '</h2>' +
        '<p class="meta"><span class="vh">Rank ' + r.rank + ', </span>' + (d.yours ? 'The resume you pasted, placed' : 'Chosen') + (m >= e ? ' mostly on meaning' : ' mostly on exact terms') + (r.grade == null ? '' : '<span class="sheet__grade">' + gradeMark(r.grade) + 'graded ' + (r.grade === 3 ? 'relevant' : r.grade === 1 ? 'partly relevant' : 'not relevant') + ' by hand</span>') + '</p></div>' +
      '<div class="sheet__score"><span class="label">Score</span><b>' + r.score.toFixed(2) + '</b></div>' +
      '<div class="card__acts">' + (other ? '<a class="btn" id="s-vs" href="' + href(W.id, d.id) + '/vs/' + encodeURIComponent(other.id) + '" title="Set it beside the resume ranked ' + other.rank + '">Compare with ' + ord(other.rank) + '</a>' : '') + (d.yours ? '' : '<button type="button" class="btn" id="s-keep" data-keep="' + esc(d.id) + '" aria-pressed="' + kept + '">' + keepMark(kept) + (kept ? 'Kept' : 'Keep') + '</button>') + '<a class="iconbtn" href="' + href(W.id) + '" aria-label="Close resume" title="Close">' + svg('x') + '</a></div></header>' +
      '<section class="why" id="band"><div class="why__head"><h3 class="h3">Why it ranked ' + ord(r.rank) + ' of ' + fmt(c.pool) + '</h3><button type="button" class="link" data-nums aria-expanded="false">Show the numbers</button></div>' +
        '<p class="band__bar">' + split(e * 100, m * 100) + '</p>' + gateRow + (m >= e ? rowM + rowE : rowE + rowM) + lack +
        '<p class="sheet__src" hidden>Resume <span class="mono">' + esc(d.id) + '</span>, ' + fmt(d.words) + ' words' + (d.category ? ', filed under “' + esc(d.category) + '” in the source dataset' : '') + '</p></section>' +
      near +
      '<div class="docbar"><span class="h3"><i class="sw"></i>The project’s terms in the resume</span>' + slant('tab', [['evidence', 'Matched terms'], ['full', 'Full text']], W.tab, 'Resume view') + '</div>' +
      '<div class="doc" id="s-doc">' + docHTML(d) + '</div></article></div>';
  }
  function showPane(rid, instant) {
    var panes = $('panes'), from = W.rid || null, id = W.id;
    var ranks = {}; rows().forEach(function (r) { ranks[r.id] = r; });
    if (rid && !ranks[rid]) {
      // Not in the list shown: ask for it with its true rank, or fall back to the brief.
      if (W.asked === rid) { location.replace(href(id)); return; }
      W.asked = rid;
      if (/^r-/.test(rid)) W.extra = rid;
      rankRequest(id, rid).then(function (rank) {
        if (!W || W.id !== id) return;
        W.rank = rank; drawRun(); drawCands(false);
        if (rows().some(function (r) { return r.id === rid; })) showPane(rid, instant); else location.replace(href(id));
      }, function () { if (W && W.id === id) { W.extra = null; location.replace(href(id)); } });
      return;
    }
    if (!rid && W.rank.also) { W.rank.also = null; W.rid = null; drawCands(false); }
    var dx = 0, dy = 0;
    if (rid && from && ranks[from]) dy = ranks[rid].rank > ranks[from].rank ? 16 : -16; else dx = rid ? 16 : -16;
    W.rid = rid || null; drawSpread();
    // With a resume open the page head shrinks to one line, so the resume has the room.
    $('work').classList.toggle('work--open', !!rid || DEMO);      // presenter mode keeps it short throughout
    all($('cands'), '.cand').forEach(function (el) { if (el.dataset.id === rid) el.setAttribute('data-on', ''); else el.removeAttribute('data-on'); });
    var lit = $('cands').querySelector('.cand[data-on]'); if (lit) lit.scrollIntoView({ block: 'nearest' });
    var draw = function (html) { return function () { panes.innerHTML = html; inks(panes); $('reader').scrollTop = 0; if (rid && !instant) $('pane-sheet').focus({ preventScroll: true }); if (rid && matchMedia('(max-width: 860px)').matches) $('reader').scrollIntoView({ block: 'start' }); }; };
    if (!rid) { if (instant) draw(briefHTML())(); else swap(panes, dx, dy, draw(briefHTML())); return; }
    var fetchOne = function (one) { return api('resume?id=' + encodeURIComponent(one) + '&subject=' + encodeURIComponent(id) + '&mode=' + S.prefs.mode); };
    var vs = route.vs && route.vs !== rid && ranks[route.vs] ? route.vs : null;
    if (vs) {
      // Two resumes side by side, to show why one ranks above the other.
      Promise.all([fetchOne(rid), fetchOne(vs)]).then(function (got) {
        if (!W || W.id !== id || W.rid !== rid || route.vs !== vs) return;
        var html = vsHTML(got[0], ranks[rid], got[1], ranks[vs]);
        if (instant) draw(html)(); else swap(panes, 16, 0, draw(html));
      }).catch(function (e) { if (W && W.rid === rid) panes.innerHTML = failure(e); });
      return;
    }
    fetchOne(rid).then(function (d) {
      if (!W || W.id !== id || W.rid !== rid) return;
      W.detail = d; W.near = null;
      if (instant) draw(resumeHTML(d, ranks[rid]))(); else swap(panes, dx, dy, draw(resumeHTML(d, ranks[rid])));
      if (W.rank.weight < 1) loadNear(d, ranks[rid]);
    }).catch(function (e) { if (W && W.rid === rid) panes.innerHTML = failure(e); });
  }
  // Which pane the address asks for: the three rankers compared, or a resume, or the project's brief.
  function showRoute(instant) { if (route.cmp) showCompare(instant); else showPane(route.rid, instant); }
  // Run fn once the element is on the page (a pane may still be sliding in).
  function whenThere(id, fn, tries) { if ($(id)) fn(); else if ((tries || 0) < 20) setTimeout(function () { whenThere(id, fn, (tries || 0) + 1); }, 50); }

  /* ---------- what the meaning score responds to ---------- */
  function loadNear(d, r) {
    var id = W.id, rid = d.id;
    if (S.overview.encoder != null && S.overview.encoder < 0.95) {
      whenThere('near-body', function () { $('near-body').innerHTML = '<p class="near__note">Not shown on this computer: its processor encodes text differently from the stored vectors.</p>'; });
      return;
    }
    api('passages?id=' + encodeURIComponent(rid) + '&subject=' + encodeURIComponent(id)).then(function (got) {
      whenThere('near-body', function () {
        if (!W || W.id !== id || W.rid !== rid || !W.detail || W.detail.id !== rid) return;
        W.near = { id: rid, passages: got.passages };
        $('near-body').innerHTML = got.passages.length ? got.passages.map(function (p) {
          var end = Math.min(p[1], p[0] + 380);
          return '<div class="near__row"><span class="near__n num" title="Cosine of this passage and the project description">' + p[2].toFixed(2) + '</span><p>' + textHTML(d, p[0], end).replace(/\n+/g, ' ') + (end < p[1] ? ' …' : '') + '</p></div>';
        }).join('') + '<p class="near__note">The ' + got.passages.length + ' of this resume’s ' + got.pieces + ' passages most like the project description, each with its own cosine. The score itself compares the whole resume at once' + (r && r.cosine != null ? ' (cosine ' + r.cosine.toFixed(2) + ')' : '') + '.</p>'
          : '<p class="near__note">This resume is too short to cut into passages.</p>';
        // The map of the resume gains the places of these passages.
        if ($('s-doc') && W.tab !== 'full') $('s-doc').innerHTML = docHTML(d);
      });
    }, function () { whenThere('near-body', function () { $('near-body').innerHTML = '<p class="near__note">The closest passages could not be worked out.</p>'; }); });
  }

  /* ---------- two resumes side by side ---------- */
  function vsHTML(dA, rA, dB, rB) {
    if (rA.rank > rB.rank) { var hold = dA; dA = dB; dB = hold; hold = rA; rA = rB; rB = hold; }
    var w = W.rank.weight, c = W.rank.counts, open = W.rid;
    var eA = w * rA.exact, mA = (1 - w) * rA.meaning, eB = w * rB.exact, mB = (1 - w) * rB.meaning, de = eA - eB, dm = mA - mB;
    var termsOf = function (d) { return d.found.map(function (f) { return f.term; }); }, tA = termsOf(dA), tB = termsOf(dB);
    var both = tA.filter(function (t) { return tB.indexOf(t) >= 0; });
    var only = function (mine, theirs) { return mine.filter(function (t) { return theirs.indexOf(t) < 0; }); };
    var gap = function (x) { return Math.abs(x).toFixed(2); };
    var say = 'The ' + ord(rA.rank) + ' is ahead by ' + (rA.score - rB.score).toFixed(3) + '. ' +
      (de >= 0 && dm >= 0 ? 'It leads on both parts: meaning by ' + gap(dm) + ' and exact terms by ' + gap(de) + '.'
        : dm > 0 ? 'It leads on meaning by ' + gap(dm) + ', which outweighs trailing on exact terms by ' + gap(de) + '.'
        : 'It leads on exact terms by ' + gap(de) + ', which outweighs trailing on meaning by ' + gap(dm) + '.');
    var chips = function (list, cls) { return list.length ? '<div class="terms">' + list.slice(0, 14).map(function (t) { return '<span class="chip' + cls + '">' + esc(t) + '</span>'; }).join('') + (list.length > 14 ? '<span class="chip chip--plain">+' + (list.length - 14) + '</span>' : '') + '</div>' : '<p class="vs__none">None</p>'; };
    var col = function (d, r, e, m, mine) {
      return '<section class="vs__col"><a class="vs__head" href="' + href(W.id, d.id) + '"><span class="rankmark" aria-hidden="true"><small>rank</small>' + r.rank + '</span><span class="vs__id"><b>' + (d.yours ? 'Your resume' : esc(degreeLine({ degrees: d.gate.degrees, fields: d.gate.fields, reason: d.gate.reason }))) + '</b>' +
        '<small>Score ' + r.score.toFixed(3) + (r.grade == null ? '' : ' · graded ' + r.grade + ' by hand') + '</small></span></a>' +
        '<p class="band__bar">' + split(e * 100, m * 100) + '</p>' +
        '<dl class="facts"><div><dt><i class="sw sw--m"></i>Meaning</dt><dd>+' + m.toFixed(2) + (r.meaning_rank ? ', ' + ord(r.meaning_rank) + ' closest of ' + fmt(c.meaning) : '') + '</dd></div>' +
        '<div><dt><i class="sw"></i>Exact terms</dt><dd>+' + e.toFixed(2) + ', ' + d.found.length + ' terms' + (r.exact_rank ? ', ' + ord(r.exact_rank) + ' of ' + fmt(c.exact) : '') + '</dd></div></dl>' +
        '<h4 class="vs__h">Terms only this one has</h4>' + chips(mine, ' chip--hit') + '</section>';
    };
    return '<div class="sheetwrap"><article class="card sheet" id="pane-sheet" aria-label="Two resumes compared" tabindex="-1">' +
      '<header class="card__top"><div class="sheet__id"><h2 class="h2">Why ' + ord(rA.rank) + ' ranks above ' + ord(rB.rank) + '</h2><p class="meta">' + say + '</p></div>' +
      '<div class="card__acts"><a class="iconbtn" href="' + href(W.id, open) + '" aria-label="Back to the resume" title="Back to the resume">' + svg('x') + '</a></div></header>' +
      '<div class="vs">' + col(dA, rA, eA, mA, only(tA, tB)) + col(dB, rB, eB, mB, only(tB, tA)) + '</div>' +
      '<section class="vs__both"><h4 class="vs__h">Terms both have</h4>' + chips(both, '') + '</section></article></div>';
  }

  /* ---------- the three rankers on one project ---------- */
  function showCompare(instant) {
    var id = W.id, mix = S.prefs.w === 0 || S.prefs.w === 1 ? 0.25 : S.prefs.w, n = 8;
    W.rid = null; $('work').classList.add('work--open');
    all($('cands'), '.cand').forEach(function (el) { el.removeAttribute('data-on'); });
    var get = function (w) { return api('rank?id=' + encodeURIComponent(id) + '&top=' + n + '&mode=' + S.prefs.mode + '&w=' + w); };
    Promise.all([get(1), get(mix), get(0)]).then(function (got) {
      if (!W || W.id !== id || !route.cmp) return;
      var draw = function () { $('panes').innerHTML = cmpHTML(got, n); $('reader').scrollTop = 0; drawLinks(); };
      if (instant) draw(); else swap($('panes'), 16, 0, draw);
    }).catch(function (e) { if (W && W.id === id) $('panes').innerHTML = failure(e); });
  }
  function cmpHTML(got, n) {
    var names = ['Exact terms only', 'Blend ' + pct(got[1].weight) + ' / ' + pct(1 - got[1].weight), 'Meaning only'];
    return '<article class="card" id="pane-cmp"><header class="card__top"><div class="sheet__id"><h2 class="h2">Three rankers, one project</h2>' +
      '<p class="meta">The top ' + n + ' by exact terms alone, by the blend, and by meaning alone. A line joins the same resume from one list to the next.</p></div>' +
      '<div class="card__acts"><a class="iconbtn" href="' + href(W.id) + '" aria-label="Close" title="Close">' + svg('x') + '</a></div></header>' +
      '<div class="cmp" id="cmp"><svg class="cmp__lines" id="cmp-lines" aria-hidden="true"></svg>' + got.map(function (r, i) {
        var g = r.graded, all5 = SCORED[r.weight];
        return '<section class="cmp__col" data-col="' + i + '"><h3 class="cmp__name">' + (i === 0 ? '<i class="sw"></i>' : i === 2 ? '<i class="sw sw--m"></i>' : '') + names[i] + '</h3>' +
          '<p class="cmp__fig">' + (g && g.ndcg5 != null ? '<b class="mono">' + g.ndcg5.toFixed(2) + '</b> nDCG@5 on this project’s hand grades' : all5 != null && r.mode === 'allow_unknown' ? '<b class="mono">' + all5.toFixed(2) + '</b> mean nDCG@5 over all projects' : '&nbsp;') + '</p>' +
          '<ol class="cmp__list">' + r.results.map(function (x) {
            return '<li class="cmp__row" data-id="' + esc(x.id) + '"><a href="' + href(W.id, x.id) + '"><span class="cmp__rank">' + x.rank + '</span><span class="cmp__who">' + esc(degreeLine(x)) + '</span>' + gradeMark(x.grade) + '</a></li>';
          }).join('') + '</ol></section>';
      }).join('') + '</div></article>';
  }
  // The lines between the three lists: one for each resume that is in two neighbouring lists.
  function drawLinks() {
    var box = $('cmp'), svgEl = $('cmp-lines'); if (!box || !svgEl) return;
    var frame = box.getBoundingClientRect(), cols = all(box, '.cmp__col'), out = '';
    for (var i = 0; i + 1 < cols.length; i++) {
      var right = {}; all(cols[i + 1], '.cmp__row').forEach(function (el) { right[el.dataset.id] = el.getBoundingClientRect(); });
      all(cols[i], '.cmp__row').forEach(function (el) {
        var a = el.getBoundingClientRect(), b = right[el.dataset.id]; if (!b) return;
        var x1 = a.right - frame.left, y1 = a.top + a.height / 2 - frame.top, x2 = b.left - frame.left, y2 = b.top + b.height / 2 - frame.top, mid = (x1 + x2) / 2;
        out += '<path data-id="' + esc(el.dataset.id) + '" d="M' + x1 + ' ' + y1 + ' C' + mid + ' ' + y1 + ' ' + mid + ' ' + y2 + ' ' + x2 + ' ' + y2 + '"/>';
      });
    }
    svgEl.setAttribute('viewBox', '0 0 ' + frame.width + ' ' + frame.height); svgEl.innerHTML = out;
  }
  function toggleKeep(rid) {
    var id = W.id, r = rows().filter(function (x) { return x.id === rid; })[0];
    if (!r || r.yours) return;
    var on = !isKept(id, rid);
    if (on) {
      S.kept[id] = S.kept[id] || { title: W.subject.title, items: {} };
      S.kept[id].items[rid] = { terms: (r.top_terms || []).map(function (t) { return t.term; }), rank: r.rank, score: r.score, exact: r.exact, meaning: r.meaning, w: W.rank.weight, mode: W.rank.mode, line: degreeLine(r) };
    } else { delete S.kept[id].items[rid]; if (!Object.keys(S.kept[id].items).length) delete S.kept[id]; }
    store('rm.kept', S.kept);
    var row = $('cands').querySelector('.cand[data-id="' + CSS.escape(rid) + '"]');
    if (row) {
      var b = row.querySelector('.keep'); b.setAttribute('aria-pressed', on); b.innerHTML = keepMark(on);
      // The cleared moment: one green sweep and the mark presses in, once per real change.
      row.classList.remove('cleared'); if (on) { void row.offsetWidth; row.classList.add('cleared'); b.firstElementChild.classList.add('press'); }
    }
    var big = $('s-keep');
    if (big && big.dataset.keep === rid) { big.setAttribute('aria-pressed', on); big.innerHTML = keepMark(on) + (on ? 'Kept' : 'Keep'); if (on) big.firstElementChild.classList.add('press'); }
    drawRail();
  }

  /* ---------- new match ---------- */
  // One page, two directions: work that needs people, or a person who needs work.
  function drawNew() {
    var res = route.dir === 'resume', egs = res ? RESUMES : EXAMPLES, o = S.overview;
    // Text encoded on a processor unlike the one that made the stored vectors scores low on meaning.
    var off = o.encoder != null && o.encoder < 0.95 ? '<div class="notice"><b>Meaning scores will run low on this computer.</b><span>Its processor encodes text differently from the one that made the stored vectors (agreement ' + o.encoder.toFixed(2) + ', against 0.99 where they match). Exact-term results are not affected.</span></div>' : '';
    $('stage').innerHTML = '<div class="page"><div class="newgrid"><div class="compose"><h1 class="h1">' + (res ? 'Paste a resume' : 'Describe the work') + '</h1>' +
      '<div>' + slant('dir', [['work', 'Work that needs people'], ['resume', 'A resume to place']], res ? 'resume' : 'work', 'What to match') + '</div>' +
      '<p>' + (res ? 'See how it is read, and where it would rank for each project. These examples are invented.' : 'Any piece of computing work you need people for.') + '</p>' +
      '<div class="uses">' + egs.map(function (e, i) { return '<button type="button" class="use" data-eg="' + i + '" title="' + esc(e[1]) + '">' + e[0] + '</button>'; }).join('') + '</div>' +
      '<textarea id="n-text" placeholder="' + (res ? 'Paste the resume text' : 'Paste or write the description') + '" aria-label="' + (res ? 'Resume' : 'Description') + '" spellcheck="false"></textarea>' +
      '<div class="compose__go"><button type="button" class="btn btn--primary" id="n-go" disabled>' + (res ? 'Find projects' : 'Rank resumes') + '</button><p id="n-note">' + (res ? 'Kept in memory until the app restarts. Emails, phone numbers and addresses are removed first; names are not.' : '') + '</p></div>' + off + '<div id="n-fail"></div></div>' +
      '<aside class="card reading" id="n-read" aria-live="polite"></aside></div></div>';
    inks($('stage'));
    drawReading(null);
    $('n-text').focus();
  }
  // What the system reads in the text, shown while it is being written.
  var readTimer = 0, readSeq = 0;
  function reading() {
    clearTimeout(readTimer);
    readTimer = setTimeout(function () {
      if (!$('n-read')) return;
      var mine = ++readSeq, dir = route.dir, text = $('n-text') ? $('n-text').value : '';
      if (!text.trim()) { drawReading(null); return; }
      // An answer for one side of New match must not be drawn after the page has switched to the other.
      api(dir === 'resume' ? 'resume-read' : 'read', { text: text }).then(function (got) { if (mine === readSeq && dir === route.dir && $('n-read')) drawReading(got); }, function () {});
    }, 250);
  }
  // Why the degree gate would leave a resume out, in a sentence.
  function gateSays(reading, mode) {
    return reading.reasons[mode] === 'RESUME_NO_STEM_DEGREE' ? 'It states a degree, but no computing field beside it.' : 'No degree was found in it, and those are left out at this setting.';
  }
  function drawResumeReading(got) {
    var mode = S.prefs.mode;
    if (!got || got.empty) {
      $('n-read').innerHTML = '<div class="card__pad"><h2 class="h2">What gets read</h2><ul class="reads"><li>' + coin('ink') + '<b>The degree it states, and in what field</b></li>' +
        '<li><i class="sw"></i><b>Known project terms in it</b></li><li><i class="sw sw--m"></i><b>Its meaning as a whole</b></li></ul></div>';
      return;
    }
    var pass = got.passes[mode], line = degreeLine({ degrees: got.degrees, fields: got.fields, reason: got.reasons[mode] });
    $('n-read').innerHTML = '<div class="card__pad">' +
      '<div class="verdict' + (pass ? '' : ' verdict--stop') + '">' + (pass ? coin('ink') : svg('x')) + (pass ? '<span><b>Passes the degree gate.</b> ' + (got.degrees.length ? esc(line) + ', read in its ' + (got.scope === 'education_section' ? 'education section' : 'text') + '.' : 'No degree was found in it, so it is included.') + '</span>'
        : '<span><b>Would be left out.</b> ' + gateSays(got, mode) + '</span>') + '</div>' +
      '<ul class="reads"><li><i class="sw"></i><b>' + fmt(got.terms) + ' known project terms</b></li><li>' + svg('doc') + '<b>' + fmt(got.words) + ' words' + (got.removed ? ', ' + got.removed + ' contact ' + (got.removed === 1 ? 'detail' : 'details') + ' removed' : '') + '</b></li></ul></div>';
  }
  function drawReading(got) {
    if (route.dir === 'resume') return drawResumeReading(got);
    var pool = fmt(S.overview.pools[S.prefs.mode]);
    if (!got || got.empty) {
      $('n-read').innerHTML = '<div class="card__pad"><h2 class="h2">What gets read</h2><ul class="reads"><li>' + svg('machine_learning') + '<b>The kinds of computing work it names</b></li>' +
        '<li><i class="sw"></i><b>Known project terms in it</b></li><li><i class="sw sw--m"></i><b>Its meaning as a whole</b></li></ul></div>';
      return;
    }
    $('n-read').innerHTML = '<div class="card__pad">' +
      '<div class="verdict' + (got.computational ? '' : ' verdict--stop') + '">' + (got.computational ? coin('ink') : svg('x')) + (got.computational ? '<span><b>Will be ranked</b> against ' + pool + ' resumes.</span>' : '<span><b>Would be stopped.</b> Name the methods, tools or data the work involves.</span>') + '</div>' +
      (got.signals.length ? '<div class="kinds">' + got.signals.map(function (k) { return '<span class="kind" title="Found in: ' + esc((got.evidence[k] || []).join(', ')) + '">' + svg(k) + AREAS[k] + '</span>'; }).join('') + '</div>' : '') +
      (got.computational && got.terms.length ? '<div class="terms"><button type="button" class="chip chip--plain" data-more="more-read">' + got.terms.length + ' known terms</button><span id="more-read" hidden style="display:contents">' + got.terms.map(function (t) { return '<span class="chip' + (got.usable.indexOf(t) < 0 ? ' chip--miss" title="In no resume' : '') + '">' + esc(t) + '</span>'; }).join('') + '</span></div>' : '') + '</div>';
  }
  function runMatch() {
    var button = $('n-go'), text = $('n-text').value, res = route.dir === 'resume', label = res ? 'Find projects' : 'Rank resumes';
    button.setAttribute('data-busy', ''); button.innerHTML = '<i class="ring"></i>' + label;
    $('n-note').textContent = 'Reading the text and encoding its meaning.'; $('n-fail').innerHTML = '';
    (res ? api('resume-add', { text: text }).then(function (r) { location.hash = '#/fit/' + encodeURIComponent(r.id); })
      : api('match', { text: text }).then(function (m) {
        return api('projects').then(function (rows) { S.projects = rows; location.hash = href(m.id); });
      })).catch(function (e) {
      if (!$('n-go')) return;
      button.removeAttribute('data-busy'); button.textContent = label; $('n-note').textContent = ''; $('n-fail').innerHTML = failure(e);
    });
  }

  /* ---------- a pasted resume: where it would rank ---------- */
  function drawFit() {
    $('stage').innerHTML = '<div class="page page--read" id="fit"><a class="back" href="#/new/resume">' + svg('back') + 'New match</a>' +
      '<div id="fhead"><div style="margin-top:14px;max-width:560px"><i class="sk" style="height:22px"></i></div></div><div class="run" id="frun"></div>' +
      '<div class="adjust" id="adjust" hidden><div class="ctl"><span class="label">Resumes with no degree stated</span>' + slant('mode', [['allow_unknown', 'Include'], ['strict', 'Leave out']], S.prefs.mode, 'Resumes with no degree stated') + '</div>' +
        '<div class="ctl"><span class="label">Score mix, exact terms to meaning</span>' + slant('w', MIXES, S.prefs.w, 'Score mix: exact terms to meaning') + '</div></div>' +
      '<div id="fbody"></div></div>';
    inks($('fit'));
    loadFit();
  }
  function loadFit() {
    var id = route.id;
    api('fit?id=' + encodeURIComponent(id) + '&top=' + S.prefs.top + '&mode=' + S.prefs.mode + '&w=' + S.prefs.w).then(function (f) {
      if (route.view !== 'fit' || route.id !== id) return;
      var g = f.reading, c = f.counts, w = f.weight, pass = g.passes[f.mode];
      var step = function (name, fig, flag) { return '<div class="step"' + (flag ? ' data-' + flag : '') + '><span class="step__name">' + name + '</span><span class="step__fig">' + fig + '</span></div>'; };
      $('fhead').innerHTML = '<h1 class="h1 h1--long">' + esc(degreeLine({ degrees: g.degrees, fields: g.fields, reason: g.reasons[f.mode] })) + '</h1>' +
        '<p class="meta">A pasted resume, ' + fmt(g.words) + ' words' + (g.removed ? ', ' + g.removed + ' contact ' + (g.removed === 1 ? 'detail' : 'details') + ' removed' : '') + '</p>';
      if (!pass) {
        $('adjust').hidden = true;
        $('frun').innerHTML = step('Degree gate', 'Stopped <small>the other four steps did not run</small>', 'stop');
        $('fbody').innerHTML = '<div class="notice" style="margin-top:24px"><b>It was not ranked for any project.</b><span>' + gateSays(g, f.mode) + ' Resumes like this are left out before anything is scored.</span>' +
          (f.mode === 'strict' && g.passes.allow_unknown ? '<button type="button" class="btn btn--sm" data-include>Include resumes with no degree stated</button>' : '<a class="btn btn--sm" href="#/new/resume">Paste another resume</a>') + '</div>';
        return;
      }
      $('frun').innerHTML =
        step('Degree gate', 'Passes <small>' + (g.degrees.length ? 'a degree' : 'no degree') + '</small>') +
        step('<i class="sw"></i>Exact terms', w === 0 ? '<small>Not used</small>' : fmt(g.terms) + ' <small>known terms</small>', w === 0 ? 'off' : '') +
        step('<i class="sw sw--m"></i>Meaning', w === 1 ? '<small>Not used</small>' : (f.best_cosine == null ? '–' : f.best_cosine.toFixed(2)) + ' <small>closest project</small>', w === 1 ? 'off' : '') +
        step('Blend', pct(w) + ' / ' + pct(1 - w)) +
        step('Placed in', fmt(c.listed) + ' <small>project lists</small>') +
        '<button type="button" class="btn btn--sm run__adj" data-adjust aria-expanded="' + !$('adjust').hidden + '" aria-controls="adjust">' + svg('sliders') + 'Adjust</button>';
      $('fbody').innerHTML = '<section class="section"><div class="tsec"><h2 class="h2">Where it would rank</h2><label class="cands__top"><span class="label">Show</span>' + slant('top', [[5, '5'], [10, '10'], [20, '20']], S.prefs.top, 'Projects shown') + '</label></div>' +
        '<p class="fit__sum">Among the ' + fmt(c.pool - 1) + ' resumes on file it would be <b>in the top five for ' + fmt(c.top5) + '</b> of ' + fmt(c.listed) + ' projects' + (c.first ? ', and <b>first for ' + fmt(c.first) + '</b>' : '') + '.</p>' +
        skyHTML(f) +
        '<table class="ledger"><colgroup><col style="width:104px"><col><col style="width:260px"></colgroup><tbody>' + f.results.map(function (p) {
          var sub = [p.agency, p.dept && p.dept !== 'Miscellaneous' ? p.dept : '', p.id].filter(Boolean).join(', ');
          return '<tr data-open="' + esc(href(p.id, f.id)) + '" tabindex="0" role="link"><td class="fit__rank"><b>' + ord(p.rank) + '</b><small>of ' + fmt(c.pool) + '</small></td>' +
            '<td class="wrap"><b>' + esc(p.title) + '</b><small>' + esc(sub) + '</small>' + (p.top_terms && p.top_terms.length ? '<small class="fit__terms">Shares ' + p.found + ' of its terms, led by ' + esc(p.top_terms.join(' · ')) + '</small>' : '<small class="fit__terms">Shares none of its terms; placed on meaning</small>') + '</td>' +
            '<td><span style="display:grid;grid-template-columns:1fr 40px;gap:10px;align-items:center">' + split(w * p.exact * 100, (1 - w) * p.meaning * 100) + '<span class="num">' + p.score.toFixed(2) + '</span></span></td></tr>';
        }).join('') + '</tbody></table></section>' +
        // What the system took from the pasted text, and the text itself as it was read.
        '<section class="section"><details class="fine fit__read"><summary>What was read from it' + svg('down') + '</summary><ul class="prose">' +
        '<li>' + (g.degrees.length ? esc(degreeLine({ degrees: g.degrees, fields: g.fields })) + ', read in its ' + (g.scope === 'education_section' ? 'education section' : 'text') + '.' : 'No degree was found in it.') + '</li>' +
        '<li>' + fmt(g.terms) + ' known project terms in ' + fmt(g.words) + ' words.</li>' +
        '<li>' + (g.removed ? g.removed + ' contact ' + (g.removed === 1 ? 'detail was' : 'details were') + ' removed before anything else.' : 'No email address, phone number or street address was found to remove.') + ' Names are not removed.</li></ul>' +
        '<p class="fine__go"><button type="button" class="btn btn--sm" data-fittext="' + esc(f.id) + '">Show the text as it was read</button></p><div id="fit-text"></div></details></section>';
      inks($('fit'));
    }).catch(function (e) {
      if (route.view !== 'fit' || route.id !== id) return;
      $('frun').innerHTML = '';
      $('fhead').innerHTML = e.missing ? '<h1 class="h1 h1--long">Resume not found</h1><p class="meta">Pasted resumes are held only until the app restarts. <a class="link" href="#/new/resume">Paste it again</a></p>' : '<div style="margin-top:16px">' + failure(e, true) + '</div>';
    });
  }

  // Every project's list at once: the pasted resume's rank in each, best first, on a scale that
  // stretches the top of the lists. Then the NIH institutes where it places highest.
  function skyHTML(f) {
    var sky = f.sky || [], n = sky.length, c = f.counts; if (n < 2) return '';
    var top = Math.log(c.pool), y = function (rank) { return (Math.log(rank) / top * 100).toFixed(1); };
    var path = 'M0 100'; sky.forEach(function (rank, i) { path += 'L' + i + ' ' + y(rank) + 'L' + (i + 1) + ' ' + y(rank); }); path += 'L' + n + ' 100Z';
    var line = function (rank, label) { return '<i class="sky__line" style="top:' + y(rank) + '%"><span>' + label + '</span></i>'; };
    var inst = (f.institutes || []).filter(function (x) { return x.top20; });
    return '<div class="sky" role="img" aria-label="Its rank in each of ' + fmt(n) + ' project lists, best first"><div class="sky__plot"><svg viewBox="0 0 ' + n + ' 100" preserveAspectRatio="none"><path d="' + path + '"/></svg>' +
      line(5, 'top 5') + line(20, 'top 20') + line(100, 'top 100') + '</div>' +
      '<p class="sky__note"><span>Each of the ' + fmt(n) + ' project lists, from the one it ranks highest in (left) to the lowest. In the top 20 for <b>' + fmt(c.top20) + '</b>.</span>' +
      (inst.length ? '<span>Most top-20 places by institute: ' + inst.slice(0, 4).map(function (x) { return '<b>' + esc(x.agency) + '</b> ' + x.top20 + ' of ' + x.lists; }).join(', ') + '.</span>' : '') + '</p></div>';
  }
  function showFitText(button) {
    var id = button.dataset.fittext; button.disabled = true;
    api('resume?id=' + encodeURIComponent(id)).then(function (d) {
      if (!$('fit-text')) return;
      $('fit-text').innerHTML = '<div class="doc__text fit__text">' + textHTML(d, 0, d.text.length) + '</div>'; button.remove();
    }, function (e) { if ($('fit-text')) $('fit-text').innerHTML = failure(e); button.disabled = false; });
  }

  /* ---------- shortlist ---------- */
  function drawShort() {
    var ids = Object.keys(S.kept), n = keptCount();
    var html = '<div class="page page--read" style="max-width:880px"><div style="display:flex;align-items:center;justify-content:space-between;gap:16px"><h1 class="h1">Shortlist</h1>' + (n ? '<button type="button" class="btn" id="copy">' + svg('copy') + 'Copy as text</button>' : '') + '</div>';
    if (!n) html += '<div class="card empty">' + keepMark(false) + '<h2 class="h2">Nothing kept yet</h2><p>Press Keep on a resume and it collects here.</p><p><a class="btn btn--primary" href="#/">Browse projects</a></p></div>';
    ids.forEach(function (id) {
      var items = S.kept[id].items, rows = Object.keys(items).sort(function (a, b) { return items[a].rank - items[b].rank; });
      html += '<section class="section"><div class="tsec"><h2 class="h2"><a href="' + href(id) + '">' + esc(S.kept[id].title) + '</a></h2></div>' +
        '<table class="ledger"><colgroup><col style="width:64px"><col><col style="width:260px"><col style="width:52px"></colgroup><tbody>' +
        rows.map(function (rid) {
          var k = items[rid];
          return '<tr data-open="' + esc(href(id, rid)) + '" tabindex="0" role="link" title="Resume ' + esc(rid) + '"><td class="mono">' + k.rank + '</td><td><b>' + esc(k.line) + '</b></td>' +
            '<td><span style="display:grid;grid-template-columns:1fr 40px;gap:10px;align-items:center">' + split(k.w * k.exact * 100, (1 - k.w) * k.meaning * 100) + '<span class="num">' + k.score.toFixed(2) + '</span></span></td>' +
            '<td class="act"><button type="button" class="iconbtn iconbtn--sm" data-drop="' + esc(id) + '|' + esc(rid) + '" aria-label="Remove from shortlist" title="Remove">' + svg('x') + '</button></td></tr>';
        }).join('') + '</tbody></table></section>';
    });
    $('stage').innerHTML = html + '</div>';
  }
  function copyShort() {
    var lines = [];
    Object.keys(S.kept).forEach(function (id) {
      lines.push(S.kept[id].title + (/^m-/.test(id) ? '' : ' (' + id + ')'));
      var items = S.kept[id].items;
      Object.keys(items).sort(function (a, b) { return items[a].rank - items[b].rank; }).forEach(function (rid) { lines.push('  rank ' + items[rid].rank + '\tresume ' + rid + '\tscore ' + items[rid].score.toFixed(3) + '\t' + items[rid].line); });
      lines.push('');
    });
    var done = function () { var b = $('copy'); if (b) { b.innerHTML = svg('check') + 'Copied'; setTimeout(function () { if ($('copy')) $('copy').innerHTML = svg('copy') + 'Copy as text'; }, 1600); } };
    navigator.clipboard.writeText(lines.join('\n')).then(done, function () { $('copy').textContent = 'Copy is blocked in this browser'; });
  }

  /* ---------- how it ranks ---------- */
  function drawHow() {
    var o = S.overview, rs = o.reasons, pass = rs.PASS || 0, none = rs.RESUME_NO_DEGREE_FOUND || 0, other = rs.RESUME_NO_STEM_DEGREE || 0;
    var kept = function (a, total, text) { return '<div class="kept"><span class="kept__track"><i style="width:' + (a / total * 100) + '%"></i></span><span><b>' + fmt(a) + '</b> of ' + fmt(total) + ' ' + text + '</span></div>'; };
    var step = function (n, name, ask, text, file, fig) {
      return '<details class="hstep"><summary><span class="hstep__n' + (n === 3 ? ' hstep__n--e' : n === 4 ? ' hstep__n--m' : '') + '">' + n + '</span><span class="hstep__name">' + name + '</span><span class="hstep__ask">' + ask + '</span>' + svg('down') + '</summary>' +
        '<div class="hstep__more"><p>' + text + '</p><div class="hstep__fig">' + fig + '</div><code>' + file + '</code></div></details>';
    };
    var first = S.projects.filter(function (p) { return p.computational && !p.yours; })[0];
    $('stage').innerHTML = '<div class="page page--read"><h1 class="h1">How it ranks</h1><p class="meta">A project is the query and the resumes are the documents. Five steps turn one into a ranked list of the other.</p>' +
      '<section class="section"><div class="tsec"><h2 class="h2">The five steps</h2></div><div class="steps">' +
      step(1, 'Project gate', 'Does the description name computational work?', 'Reads the title, abstract and terms for nine kinds of computational work. A project that names none is stopped here and nothing is ranked for it.', 'src/HardLayer/ProjectGate.py', kept(o.computational, o.projects, 'projects pass')) +
      step(2, 'Degree gate', 'Does the resume state a computing degree?', 'Looks in each resume’s education section for a degree paired with a computing field. Resumes that state a different degree are left out. Those with no degree stated are included unless you leave them out.', 'src/HardLayer/ResumeGate.py',
        '<div class="kept"><span class="kept__track"><i style="width:' + (pass / o.resumes * 100) + '%"></i><i style="width:' + (none / o.resumes * 100) + '%"></i></span><span><b>' + fmt(pass) + '</b> state a computing degree, <b>' + fmt(none) + '</b> state none, <b>' + fmt(other) + '</b> state another</span></div>') +
      step(3, 'Exact terms', 'Which of the project’s terms does the resume contain?', 'Finds the project’s terms written whole in each resume and scores them with BM25, so a rare term counts for more than a common one.', 'src/Search/BM25RetrievalModel.py, src/Indexing/', kept(o.index.terms, o.index.vocabulary, 'project terms appear in a resume')) +
      step(4, 'Meaning', 'How close is the whole resume to the description?', 'Turns the description and each whole resume into a list of 768 numbers with a language model that runs on this computer (' + esc(o.model) + '), then measures how closely they point the same way.', 'src/Search/EmbeddingRetrievalModel.py', '<div class="kept"><span><b>' + fmt(o.vectors.resumes) + '</b> resume vectors, <b>' + fmt(o.vectors.projects) + '</b> project vectors</span></div>') +
      step(5, 'Blend', 'Mix the two scores and sort.', 'Scales each score from 0 to 1 within the project, then mixes the two. The default is the mix that scored best below.', 'src/Search/HybridRetrievalModel.py', '<div class="kept"><span class="split" style="height:8px;--e:25;--m:75"><i></i><i class="m"></i></span><span><b>25%</b> exact terms, <b>75%</b> meaning</span></div>') +
      '</div></section>' +
      '<section class="section" id="eval"><h2 class="h2">Does it rank well?</h2><div class="card"><div class="card__pad"><div class="bars">' +
      NDCG.map(function (b, i) { return '<div class="nbar"' + (i === 3 ? ' data-best' : '') + '><span>' + b[0] + '</span><span class="nbar__track" role="img" aria-label="' + b[1] + '"><span style="display:block;height:100%;width:' + (b[1] * 100) + '%">' + split(b[2] * 100, (1 - b[2]) * 100) + '</span></span><span class="num">' + b[1].toFixed(2) + '</span><span class="nbar__d">' + (i === 3 ? '<span class="pill pill--ink">best</span>' : '') + '</span></div>'; }).join('') +
      '<div class="nbar nbar--axis"><span></span><span><i>0</i><i>mean nDCG@5</i><i>1</i></span><span></span><span></span></div></div>' +
      '<details class="fine"><summary>How this was measured, and what it does not show' + svg('down') + '</summary><ul class="prose">' +
      '<li>Mean nDCG@5 across the 1,116 projects that pass the gate. 63,312 project and resume pairs were graded 3, 1 or 0 by an AI judge that could not see which method had ranked them.</li>' +
      '<li>Three people also graded three projects. They agreed with each other only moderately (ordinal Krippendorff’s alpha 0.45) and with the AI judge less (0.34), so the AI grades are not yet shown to be reliable.</li>' +
      '<li>The mix was chosen and scored on the same projects, so 25 / 75 being best is a first look, not a proven result.</li>' +
      '<li>The resumes are general job seekers from a public dataset. Few were written for research work, so even a top match can be a loose fit.</li>' +
      '<li>A pasted description is matched on project terms found word for word in it. NIH projects carry terms assigned by NIH, which is a richer signal.</li></ul></details>' + (first ? '<p class="fine__go"><a class="btn btn--sm" href="' + href(first.id) + '">Try the mixes on a project</a></p>' : '') + '</div></div></section></div>';
  }

  /* ---------- events ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-more],[data-nums],[data-pick],[data-kinds],[data-adjust],[data-fittext],[data-openall],[data-area],[data-page],[data-clear],[data-keep],[data-eg],[data-drop],[data-jump],[data-hit],[data-retry],[data-include],#n-go,#copy,.slant button,tr[data-open]');
    if (!t) return;
    if (t.dataset.include !== undefined) { S.prefs.mode = 'allow_unknown'; store('rm.prefs', S.prefs); drawFit(); return; }
    if (t.dataset.more) { var box = $(t.dataset.more); if (box) { box.hidden = false; box.classList.add('fresh'); } t.remove(); return; }
    if (t.dataset.nums !== undefined) { var open = t.getAttribute('aria-expanded') !== 'true'; t.setAttribute('aria-expanded', open); t.textContent = open ? 'Hide the numbers' : 'Show the numbers'; all($('band'), '.half__more,.sheet__src').forEach(function (m) { m.hidden = !open; }); $('band').toggleAttribute('data-open', open); return; }
    if (t.dataset.pick) { W.pick = +t.dataset.pick; var doc = $('s-doc'); all(doc, '.ev').forEach(function (r) { r.hidden = r.dataset.ev !== t.dataset.pick; }); all(doc, '[data-pick]').forEach(function (b) { b.setAttribute('aria-pressed', b === t); }); all(doc, '.map__hit').forEach(function (h) { h.classList.toggle('on', h.dataset.term === t.dataset.pick); }); return; }
    if (t.dataset.kinds !== undefined) { var k = $('kinds'); k.hidden = !k.hidden; t.setAttribute('aria-expanded', !k.hidden); return; }
    if (t.dataset.adjust !== undefined) {
      // The Adjust button opens and closes the settings; a step opens them at its own setting.
      var a = $('adjust'), which = t.dataset.adjust, main = document.querySelector('.run__adj');
      a.hidden = which ? false : !a.hidden; if (main) main.setAttribute('aria-expanded', !a.hidden);
      if (!a.hidden) { all(a, '.slant').forEach(function (el) { el.setAttribute('data-still', ''); }); inks(a); }
      if (which && e.isTrusted) { var on = a.querySelector('[data-slant="' + which + '"] [aria-checked="true"]'); if (on) on.focus(); }
      return;
    }
    if (t.dataset.fittext !== undefined) { showFitText(t); return; }
    if (t.dataset.openall !== undefined) { var ds = all(document, 'details.hstep'), any = ds.some(function (d) { return !d.open; }); ds.forEach(function (d) { d.open = any; }); t.textContent = any ? 'Close all' : 'Open all'; return; }
    if (t.matches('.slant button')) {
      var group = t.parentNode, name = group.dataset.slant, value = t.dataset.v;
      if (t.getAttribute('aria-checked') === 'true') return;
      all(group, 'button').forEach(function (b) { b.setAttribute('aria-checked', b === t); });
      inks(group.parentNode);
      if (name === 'dir') { location.hash = value === 'resume' ? '#/new/resume' : '#/new'; return; }
      if (name === 'scope') { S.area = value; S.page = 0; $('kinds').hidden = true; $('kindbtn').hidden = value === 'none'; $('kindbtn').setAttribute('aria-expanded', false); all($('kinds'), '.fchip').forEach(function (b, i) { b.setAttribute('aria-pressed', !value && i === 0); }); drawDesk(); drawTables(); return; }
      if (name === 'tab') { W.tab = value; $('s-doc').innerHTML = docHTML(W.detail); return; }
      S.prefs[name] = name === 'mode' ? value : Number(value); store('rm.prefs', S.prefs); rerank();
    } else if (t.dataset.area !== undefined) { S.area = t.dataset.area; S.page = 0; all(document, '.fchip').forEach(function (b) { b.setAttribute('aria-pressed', b === t); }); drawDesk(); drawTables(); }
    else if (t.dataset.page) { S.page += Number(t.dataset.page); drawTables(); $('stage').scrollTop = 0; }
    else if (t.dataset.clear !== undefined) { S.q = ''; S.area = ''; drawProjects(); }
    else if (t.dataset.keep) toggleKeep(t.dataset.keep);
    else if (t.dataset.eg) { $('n-text').value = (route.dir === 'resume' ? RESUMES : EXAMPLES)[t.dataset.eg][2]; $('n-go').disabled = false; all(document, '.use').forEach(function (b) { b.setAttribute('aria-pressed', b === t); }); reading(); }
    else if (t.id === 'n-go') runMatch();
    else if (t.id === 'copy') copyShort();
    else if (t.dataset.drop) { var p = t.dataset.drop.split('|'); delete S.kept[p[0]].items[p[1]]; if (!Object.keys(S.kept[p[0]].items).length) delete S.kept[p[0]]; store('rm.kept', S.kept); drawShort(); drawRail(); }
    else if (t.dataset.hit) {
      // A mark on the map opens the full text at that place.
      if (W.tab !== 'full') { W.tab = 'full'; all($('pane-sheet'), '[data-slant="tab"] button').forEach(function (b) { b.setAttribute('aria-checked', b.dataset.v === 'full'); }); inks($('pane-sheet')); $('s-doc').innerHTML = docHTML(W.detail); }
      var hit = $('s-doc').querySelector('mark[data-s="' + t.dataset.hit + '"]'); if (hit) { hit.scrollIntoView({ block: 'center', behavior: 'smooth' }); hit.classList.remove('flash'); void hit.offsetWidth; hit.classList.add('flash'); }
    }
    else if (t.dataset.jump) { var m = $('s-doc').querySelector('mark[data-t="' + t.dataset.jump + '"]'); if (m) { m.scrollIntoView({ block: 'center', behavior: 'smooth' }); m.classList.remove('flash'); void m.offsetWidth; m.classList.add('flash'); } }
    else if (t.dataset.retry !== undefined) render();
    else if (t.matches('tr[data-open]')) location.hash = t.dataset.open;
  });
  document.addEventListener('input', function (e) {
    if (e.target.id === 'search') { S.q = e.target.value; S.page = 0; drawDesk(); drawTables(); }
    if (e.target.id === 'n-text') { $('n-go').disabled = !e.target.value.trim(); all(document, '.use').forEach(function (b) { b.removeAttribute('aria-pressed'); }); reading(); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.matches && e.target.matches('tr[data-open]')) { location.hash = e.target.dataset.open; return; }
    if (e.target.matches && e.target.matches('.slant button') && /^Arrow(Left|Right)$/.test(e.key)) {
      var buttons = all(e.target.parentNode, 'button'), i = (buttons.indexOf(e.target) + (e.key === 'ArrowRight' ? 1 : buttons.length - 1)) % buttons.length;
      buttons[i].focus(); buttons[i].click(); e.preventDefault(); return;
    }
    if (!W || !W.rank || /^(INPUT|TEXTAREA)$/.test(e.target.tagName) || e.metaKey || e.ctrlKey || e.altKey) return;
    var rows = W.rank.results, at = rows.map(function (r) { return r.id; }).indexOf(W.rid);
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && rows.length) { var to = e.key === 'ArrowDown' ? Math.min(rows.length - 1, at + 1) : Math.max(0, at - 1); location.hash = href(W.id, rows[at < 0 ? 0 : to].id); e.preventDefault(); }
    else if ((e.key === 'k' || e.key === 'K') && W.rid) toggleKeep(W.rid);
    else if (e.key === 'Escape' && W.rid) location.hash = href(W.id);
  });
  // Pointing at a term shows where it falls on the map.
  document.addEventListener('mouseover', function (e) {
    // In the three lists, pointing at a resume picks it out in all of them.
    var cmp = $('cmp');
    if (cmp) { var row = e.target.closest ? e.target.closest('.cmp__row') : null, lit = row ? row.dataset.id : null; cmp.toggleAttribute('data-lit', !!lit); all(cmp, '.cmp__row, path').forEach(function (el) { el.classList.toggle('on', lit !== null && el.dataset.id === lit); }); }
    var map = $('map'); if (!map) return;
    var over = e.target.closest ? e.target.closest('[data-term]') : null, term = over ? over.dataset.term : null;
    all(map, '.map__hit').forEach(function (h) { h.classList.toggle('dim', term !== null && h.dataset.term !== term); });
  });
  window.addEventListener('hashchange', render);
  window.addEventListener('resize', function () { all(document, '.slant').forEach(function (el) { el.setAttribute('data-still', ''); }); inks(document); drawLinks(); });

  /* ---------- presenter mode: add ?demo to the address ---------- */
  // The beats of app/DEMO.md as steps. Right arrow or Page Down goes on, Left arrow or Page Up goes back.
  // Each step presses the page's own controls, so what the audience sees is the app, not a recording.
  var DEMO = /[?&]demo\b/.test(location.search), demoAt = -1, demoRun = 0, demoFit = null;
  var D_PROJECT = '5U24TR004111-04', D_RESUME = '26585242', D_SECOND = '5R01NS098023-09';
  var go = function (hash) { return function (first) { if (first && location.hash !== hash) { location.hash = hash; return 'wait'; } return true; }; };
  var press = function (sel) { return function () { var el = document.querySelector(sel); if (!el) return false; if (el.getAttribute('aria-checked') !== 'true' && !el.disabled) el.click(); return !el.disabled; }; };
  var settings = function (w, mode) { return function () {
    if (S.prefs.w === w && S.prefs.mode === mode && S.prefs.top === 5) return true;
    if (W && W.rank && $('adjust')) { [['w', w], ['mode', mode], ['top', 5]].forEach(function (p) { var el = document.querySelector('[data-slant="' + p[0] + '"] [data-v="' + p[1] + '"]'); if (el && el.getAttribute('aria-checked') !== 'true') el.click(); }); return true; }
    S.prefs.w = w; S.prefs.mode = mode; S.prefs.top = 5; store('rm.prefs', S.prefs); return true;
  }; };
  var normal = settings(0.25, 'allow_unknown'), mixes = press('[data-adjust="w"]');
  var STEPS = [
    [1, 'Use case', 'Pitt has 2,242 NIH projects. About half name computing work; a researcher starts from their own.', [normal, go('#/')]],
    [1, 'Use case', 'The other half are stopped at the first gate: nothing is ranked for them.', [go('#/'), press('[data-slant="scope"] [data-v="none"]')]],
    [2, 'Inputs to outputs', 'In: the abstract and NIH’s own terms. Out: a ranked list. The five steps run left to right.', [normal, go('#/p/' + D_PROJECT)]],
    [3, 'Inputs to outputs', 'Every result says why: it passed the degree gate, how close it is in meaning, which terms it holds.', [normal, go('#/p/' + D_PROJECT + '/r/' + D_RESUME)]],
    [3, 'Inputs to outputs', 'Each term comes with the passage it was found in.', [go('#/p/' + D_PROJECT + '/r/' + D_RESUME), press('#s-doc [data-pick="1"]')]],
    [3, 'Inputs to outputs', 'Two resumes side by side: why one ranks above the other.', [press('#s-vs')]],
    [4, 'Steps and processes', 'Exact terms alone. The hand grades of the top five fall.', [go('#/p/' + D_PROJECT), mixes, settings(1, 'allow_unknown')]],
    [4, 'Steps and processes', 'Meaning alone.', [go('#/p/' + D_PROJECT), mixes, settings(0, 'allow_unknown')]],
    [4, 'Steps and processes', 'The blend, 25% exact terms and 75% meaning.', [go('#/p/' + D_PROJECT), mixes, normal]],
    [4, 'Steps and processes', 'Leave out resumes that state no degree: 781 become 351.', [go('#/p/' + D_PROJECT), mixes, settings(0.25, 'strict')]],
    [4, 'Steps and processes', 'The three rankers on one project, with a line for each resume they share.', [normal, go('#/p/' + D_PROJECT + '/compare')]],
    [5, 'Main modules, evaluation', 'Five modules, one per step, each naming its file.', [go('#/how'), press('details.hstep:nth-of-type(3) summary')]],
    [5, 'Main modules, evaluation', 'Across 1,116 projects the blend scored best, with the limits listed here.', [go('#/how'), function () { var el = $('eval'); if (el) el.scrollIntoView({ block: 'start', behavior: 'smooth' }); return !!el; }, press('#eval details.fine:not([open]) summary')]],
    [6, 'Use case, next steps', 'The same five steps the other way: paste a CV. This one is invented.', [normal, go('#/new/resume'), press('.use[data-eg="0"]')]],
    // The pasted resume's id is kept once it is known, so these two steps also work when stepping back.
    [6, 'Use case, next steps', 'It is placed in every project’s list at once.', [function (first) { return demoFit ? go('#/fit/' + demoFit)(first) : press('#n-go')(); }, function () { var m = /^#\/fit\/(r-[0-9a-f]+)/.exec(location.hash); if (m) demoFit = m[1]; return !!m; }]],
    [6, 'Use case, next steps', 'And it opens inside one project’s list, with the same reasons.', [function (first) { return demoFit ? go('#/p/' + D_SECOND + '/r/' + demoFit)(first) : true; }]],
    [6, 'Use case, next steps', 'A degree outside computing is stopped at the degree gate.', [go('#/new/resume'), press('.use[data-eg="2"]'), press('#n-go')]]
  ];
  function demoBar() {
    var bar = $('demo'); if (!bar) return;
    var s = STEPS[demoAt];
    bar.innerHTML = '<button type="button" class="demo__go" data-demo="-1" aria-label="Back"' + (demoAt > 0 ? '' : ' disabled') + '>' + svg('back') + '</button>' +
      (s ? '<span class="demo__beat"><b>Beat ' + s[0] + '</b>' + esc(s[1]) + '</span><span class="demo__say">' + esc(s[2]) + '</span>' : '<span class="demo__say">Presenter mode. Press the right arrow to start, the left arrow to go back.</span>') +
      '<span class="demo__n num">' + (demoAt + 1) + ' / ' + STEPS.length + '</span><button type="button" class="demo__go demo__go--next" data-demo="1" aria-label="Next"' + (demoAt < STEPS.length - 1 ? '' : ' disabled') + '>' + svg('back') + '</button>';
  }
  function demoStep(by) {
    var to = Math.max(0, Math.min(STEPS.length - 1, demoAt + by)); if (to === demoAt) return;
    demoAt = to; demoBar();
    // Do the step's actions in order; each is tried until the page is ready for it.
    var acts = STEPS[to][3], mine = ++demoRun, i = 0, tries = 0, first = true;
    (function next() {
      if (mine !== demoRun) return;
      // A step leaves no text box focused, or the arrow keys would move its cursor instead of the demo.
      if (i >= acts.length) { var box = document.activeElement; if (box && /^(INPUT|TEXTAREA)$/.test(box.tagName)) box.blur(); return; }
      var done = acts[i](first);
      if (done === 'wait') { first = false; setTimeout(next, 450); return; }      // a new page is being drawn
      if (done || ++tries > 60) { i++; tries = 0; first = true; setTimeout(next, done ? 120 : 0); } else { first = false; setTimeout(next, 100); }
    })();
  }
  if (DEMO) {
    document.documentElement.classList.add('presenting');
    document.body.insertAdjacentHTML('beforeend', '<div class="demo" id="demo" role="region" aria-label="Presenter steps"></div>');
    demoBar();
    document.addEventListener('click', function (e) { var b = e.target.closest('[data-demo]'); if (b) demoStep(Number(b.dataset.demo)); });
    document.addEventListener('keydown', function (e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      // Page Down and Page Up (a presentation clicker) always step; the arrows do unless someone is typing.
      var typing = /^(INPUT|TEXTAREA)$/.test(e.target.tagName);
      var by = e.key === 'PageDown' || (e.key === 'ArrowRight' && !typing) ? 1 : e.key === 'PageUp' || (e.key === 'ArrowLeft' && !typing) ? -1 : 0;
      if (by) { e.preventDefault(); e.stopPropagation(); demoStep(by); }
    }, true);
  }

  /* ---------- start ---------- */
  function boot() {
    drawRail();
    $('stage').innerHTML = '<div class="page"><h1 class="h1">Projects</h1><p class="meta" id="boot">Loading the index and the resume vectors.</p><div style="margin-top:28px;max-width:900px">' + new Array(9).join('<i class="sk" style="height:16px"></i>') + '</div></div>';
    var wait = function () {
      api('status').then(function (s) {
        if (!s.ready) { setTimeout(wait, 400); return; }
        return Promise.all([api('overview'), api('projects')]).then(function (got) { S.overview = got[0]; S.projects = got[1]; route = { view: null }; render(); });
      }).catch(function (e) { $('stage').innerHTML = '<div class="page"><h1 class="h1">Resume Matcher</h1><div style="margin-top:16px">' + failure(e) + '<p class="meta">Start it from the project folder with <span class="mono">python -B -m app.server</span>, then reload this page.</p></div></div>'; });
    };
    wait();
  }
  boot();
})();
