/* Resume Matcher, built around what the person brings: a resume or a project description.
   The page talks only to app/server.py; every number on screen comes from it. */
(() => {
  'use strict';

  /* ---------- fixed data ---------- */
  const AREAS = { machine_learning: 'Machine learning', statistics: 'Statistics', informatics_data: 'Informatics and data', nlp_ehr: 'Language and health records', imaging: 'Imaging', omics_pipeline: 'Omics', modeling_simulation: 'Modeling and simulation', software_engineering: 'Software engineering', signal_timeseries: 'Signals and time series' };
  // NIH institutes and centres (and the few CDC and other funders in the set), by the code NIH uses.
  const INST = { NCI: 'Cancer', NHLBI: 'Heart, lung and blood', NIAID: 'Allergy and infectious diseases', NIMH: 'Mental health', NIDDK: 'Diabetes, digestive and kidney', NINDS: 'Neurological disorders and stroke', NIA: 'Aging', NIGMS: 'General medical sciences', NIDA: 'Drug abuse', NICHD: 'Child health and development', NIDCD: 'Deafness and communication', NIAMS: 'Arthritis, muscle and skin', NIDCR: 'Dental and craniofacial', NEI: 'Eye', NIAAA: 'Alcohol abuse and alcoholism', NIEHS: 'Environmental health', NINR: 'Nursing research', NCATS: 'Translational sciences', NLM: 'Library of Medicine', NIBIB: 'Imaging and bioengineering', FIC: 'Fogarty International Center', NIMHD: 'Minority health', OD: 'Office of the Director', NCCIH: 'Complementary and integrative health', NHGRI: 'Human genome research', NCIPC: 'Injury prevention (CDC)', NCIRD: 'Immunization and respiratory diseases (CDC)', AHRQ: 'Healthcare research and quality', NCCDPHP: 'Chronic disease prevention (CDC)', NIOSH: 'Occupational safety and health (CDC)', FDA: 'Food and Drug Administration' };
  // Icons are from Lucide (ISC licence).
  const G = {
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
    search: '<path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/>',
    kept: '<path d="M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z"/>',
    bars: '<path d="M5 21v-6"/><path d="M12 21V3"/><path d="M19 21V9"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    copy: '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    doc: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
    arrow: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    back: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
    enter: '<path d="m9 10-5 5 5 5"/><path d="M20 4v7a4 4 0 0 1-4 4H4"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
    redo: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
    list: '<path d="M3 5h.01"/><path d="M3 12h.01"/><path d="M3 19h.01"/><path d="M8 5h13"/><path d="M8 12h13"/><path d="M8 19h13"/>',
    book: '<path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>',
    alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>'
  };
  // Invented project descriptions; the fourth shows the project gate saying no.
  const EXAMPLES = [
    ['Clinical data analyst', 'A job posting for a clinical data analyst', 'We are hiring a clinical data analyst for our outcomes research group. You will build statistical models and regression analyses on electronic health records, maintain our SQL database and data management pipeline, and write reproducible Python code. Experience with machine learning methods such as random forest is a plus. A degree in statistics, biostatistics or informatics is expected.'],
    ['Single-cell postdoc', 'A postdoc for single-cell and proteomics analysis', 'The lab seeks a postdoctoral fellow to analyse single-cell RNA-seq and proteomics data from tumour samples. The role involves building bioinformatics analysis pipelines, differential expression analysis and statistical models of cohort data, working closely with wet-lab scientists. Familiarity with deep learning for image analysis of histology slides is welcome.'],
    ['MRI segmentation engineer', 'An engineer for MRI segmentation models', 'We need an engineer to develop deep learning models for MRI image segmentation. You will own the training data pipeline, write production software in Python, run simulation studies to stress-test models, and work with time-series data from the scanners.'],
    ['Café shift lead', 'Work outside computing, which the project gate stops', 'Lead the morning shift at a busy neighbourhood café. You will open the shop, manage a team of four baristas, handle cash, order stock and keep customers happy.'],
    ['Cohort study collaborator', 'Someone for a longitudinal cohort study', 'We are looking for a collaborator on a longitudinal cohort study. The work needs survival analysis and mixed-effects regression, data management for a clinical research database, and natural language processing of clinical notes from electronic health records.']
  ];
  // Invented resumes, none of a real person. The third shows the degree gate saying no.
  const RESUMES = [
    ['Information science student', 'A master’s student who works with clinical data', 'Graduate Student Researcher\n\nSummary\nMaster\'s student in information science with two years of experience building data pipelines and machine learning models on clinical data.\n\nEducation\nMaster of Science, Information Science, University of Pittsburgh, expected 2027\nBachelor of Science, Computer Science, Penn State University, 2024\n\nExperience\nResearch Assistant, Department of Biomedical Informatics, 2025 to present\nBuilt a natural language processing pipeline that extracts medication mentions from clinical notes in electronic health records. Trained and evaluated deep learning and random forest classifiers in Python. Wrote SQL queries against a clinical research database and automated data management for a longitudinal cohort study.\n\nData Engineering Intern, regional health system, summer 2024\nDeveloped reproducible data pipelines and dashboards for patient outcomes. Ran regression analysis and survival analysis on registry data with R.\n\nSkills\nPython, R, SQL, machine learning, natural language processing, statistics, data visualization, Git, Linux, cloud computing'],
    ['Bioinformatics PhD student', 'A doctoral candidate in computational genomics', 'Doctoral Candidate\n\nEducation\nPhD, Bioinformatics, University of Pittsburgh, in progress\nBachelor of Science, Biology, minor in Statistics, 2021\n\nResearch Experience\nGraduate Researcher, computational genomics laboratory, 2021 to present\nAnalysed single-cell RNA-seq and proteomics data from tumor samples. Built bioinformatics analysis pipelines for differential gene expression, sequence alignment and quality control on a high performance computing cluster. Developed statistical models of gene expression and applied machine learning to predict treatment response. Trained a deep learning model for image analysis of histology slides.\n\nTeaching Assistant, introduction to biostatistics, 2022\n\nSkills\nR, Python, Bioconductor, Nextflow, genomics, proteomics, statistics, algorithms, data visualization'],
    ['Marketing graduate', 'A degree outside computing, which the degree gate stops', 'Marketing Coordinator\n\nSummary\nCreative marketing coordinator with four years of experience in brand campaigns, social media and event planning.\n\nEducation\nBachelor of Arts, Marketing, Ohio University, 2020\n\nExperience\nMarketing Coordinator, consumer goods company, 2020 to present\nPlanned and ran seasonal brand campaigns across social media and email. Managed relationships with agencies and vendors, tracked campaign budgets, and reported engagement data to the sales team. Worked with the engineering team on the product launch website.\n\nSkills\nCopywriting, social media, event planning, Excel, customer relationships'],
    ['Self-taught developer', 'No degree stated, included unless you leave those out', 'Software Developer\n\nSummary\nSelf-taught developer with six years of experience building web applications and data tools.\n\nExperience\nSoftware Developer, logistics startup, 2020 to present\nBuilt the backend services and database for a shipment tracking product in Python and SQL. Wrote data pipelines that clean and load sensor time-series data, and a dashboard for data visualization. Added a machine learning model that predicts delivery delays.\n\nFreelance Web Developer, 2018 to 2020\nDesigned and built websites and small web applications for local businesses.\n\nSkills\nPython, JavaScript, SQL, software engineering, databases, machine learning, Linux, Git']
  ];
  const NDCG = [['Exact terms only', 0.5738, 1], ['Meaning only', 0.6766, 0], ['Blend 50 / 50', 0.6890, 0.5], ['Blend 25 / 75', 0.7199, 0.25]];
  const MIXES = [[1, 'Exact'], [0.5, '50 / 50'], [0.25, '25 / 75'], [0, 'Meaning']];
  const SCORED = { 1: 0.5738, 0.5: 0.6890, 0.25: 0.7199, 0: 0.6766 };
  const DEGREE = { doctorate: 'Doctorate', masters: 'Master’s', bachelors: 'Bachelor’s', associates: 'Associate degree' };
  const REDACT = /[?&]redact\b/.test(location.search);   // test renders: resume text shown as x's
  const KEEP_TEXT = 60000;                                  // characters of an added item kept in this browser, to add it again

  /* ---------- small helpers ---------- */
  const $ = id => document.getElementById(id);
  const $$ = (root, sel) => Array.from(root.querySelectorAll(sel));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const fmt = n => Number(n).toLocaleString('en-US');
  const ord = n => { const v = n % 100, s = ['th', 'st', 'nd', 'rd']; return fmt(n) + (s[(v - 20) % 10] || s[v] || s[0]); };
  const pct = w => Math.round(w * 100) + '%';
  const enc = encodeURIComponent;
  const icon = (k, cls) => '<svg class="i' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + G[k] + '</svg>';
  const mask = s => REDACT ? s.replace(/[a-z0-9]/gi, 'x') : s;
  const href = (id, rid) => '#/p/' + enc(id) + (rid ? '/r/' + enc(rid) : '');
  const many = (n, one, more) => fmt(n) + ' ' + (n === 1 ? one : (more || one + 's'));
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const instLabel = code => code ? (INST[code] ? INST[code] + ' (' + code + ')' : code) : '';
  const deptOf = d => d && d !== 'Miscellaneous' ? d : '';
  const store = (key, value) => {
    try { if (value === undefined) return JSON.parse(localStorage.getItem(key) || 'null'); localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* private mode or full */ }
    return value;
  };
  // A two-part bar: exact terms (blue) then meaning (orange), each as its share of the final score.
  const bar = (e, m) => '<span class="bar" aria-hidden="true"><i class="bar__e" style="width:' + (e * 100).toFixed(1) + '%"></i><i class="bar__m" style="width:' + (m * 100).toFixed(1) + '%"></i></span>';
  const seg = (name, options, value, label, cls) => '<span class="seg' + (cls ? ' ' + cls : '') + '" role="radiogroup" aria-label="' + esc(label) + '" data-seg="' + name + '">' +
    options.map(o => '<button type="button" role="radio" aria-checked="' + (String(o[0]) === String(value)) + '" data-v="' + o[0] + '">' + o[1] + '</button>').join('') + '</span>';
  const gradeMark = g => g == null ? '' : '<span class="gr gr--' + g + '" title="Hand grade: ' + (g === 3 ? 'relevant' : g === 1 ? 'partly relevant' : 'not relevant') + '">' + g + '</span>';
  const keepMark = on => '<svg class="i bm' + (on ? ' bm--on' : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + G.kept + '</svg>';
  const P = () => $('page');
  const yrTag = rank => '<span class="yr" title="Where your resume would rank here">' + icon('user') + ord(rank) + '</span>';

  function api(path, body) {
    const options = body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {};
    return fetch('/api/' + path, options).then(reply => reply.json().then(data => {
      if (reply.status === 401 && data.signin) { location.href = '/login'; throw new Error('Sign in first.'); }
      if (!reply.ok) { const e = new Error(data.error || 'The request failed.'); e.missing = data.missing; e.loading = data.loading; throw e; }
      return data;
    }), () => { throw new Error('The server did not answer. Check that it is still running, then reload the page.'); });
  }
  const failure = (e, retry) => '<div class="note note--err" role="alert">' + icon('alert') + '<div><b>That did not work.</b> ' + esc(e.message) + '</div>' + (retry ? '<button type="button" class="btn btn--sm" data-retry>Try again</button>' : '') + '</div>';

  function degreeLine(r) {
    if (r.degrees && r.degrees.length) {
      const level = ['doctorate', 'masters', 'bachelors', 'associates'].filter(k => r.degrees.indexOf(k) >= 0)[0];
      const fields = (r.fields || []).map(f => f.replace(/_/g, ' '));
      return (DEGREE[level] || 'Degree') + (fields.length ? ' in ' + fields.slice(0, 2).join(' and ') : '');
    }
    if (r.reason === 'PASS_DEGREE_UNKNOWN') return 'No degree stated';
    if (r.reason === 'PASS_SKILL_EVIDENCE') return 'No computing degree; tools listed';
    if (r.reason === 'PASS' || r.reason == null) return 'No degree stated';
    return 'Degree outside computing';
  }
  // Why the degree gate leaves a resume out, in a sentence.
  const gateSays = reason => reason === 'RESUME_NO_STEM_DEGREE' ? 'It states a degree, but no computing field beside it.' : 'It states no degree, and those are left out at this setting.';
  function sentences(t) {
    // Stored text with no capitals at all is shown with sentence capitals, for reading only.
    const lower = t === t.toLowerCase(), out = []; let hold = '';
    (t.match(lower ? /[^.!?]+[.!?]+(?=\s|$)|[^.!?]+$/g : /[^.!?]+[.!?]+(?=\s+[A-Z(]|$)|[^.!?]+$/g) || [t]).forEach(piece => {
      hold += piece;
      if (hold.trim().length >= 60) { out.push(hold); hold = ''; }
    });
    if (hold.trim()) out.push(hold);
    return lower ? out.map(s => s.replace(/^(\s*)([a-z])/, (m, a, b) => a + b.toUpperCase())) : out;
  }
  const andList = names => names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : (names[0] || '');

  /* ---------- state ---------- */
  const S = {
    overview: null, projects: [], byId: {},
    prefs: Object.assign({ top: 5, mode: 'allow_unknown', w: 0.25, ptop: 10 }, store('rm.prefs') || {}),
    kept: store('rm.kept') || {},
    mine: store('rm.mine') || [],          // what this browser added: [{ id, kind, name, text, added }]
    held: null,                            // id -> what the server still holds, after the first check
    active: store('rm.active') || null,    // the resume shown in every project's list
    recent: store('rm.recent') || [],      // project ids, most recent first
    fit: null,                             // the active resume's place in every list, at the current settings
    browse: { q: '', scope: 'computational', area: '', sort: 'institute', scroll: 0 },
    draft: { resume: { text: '', file: null, error: '' }, project: { text: '', file: null, error: '' } },
    chooseKind: 'resume'
  };
  let W = null;            // the open project: { id, extra, subject, rank, rid, detail, near, tab, pick, trail }
  let route = { view: null };

  const saveMine = () => store('rm.mine', S.mine);
  const mineOf = kind => S.mine.filter(m => m.kind === kind);
  const findMine = id => S.mine.filter(m => m.id === id)[0];
  const isHeld = id => !!(S.held && S.held[id]);
  const lostItems = () => S.held ? S.mine.filter(m => !S.held[m.id]) : [];
  const activeId = () => S.active && isHeld(S.active) ? S.active : null;
  const isKept = (id, rid) => !!(S.kept[id] && S.kept[id].items[rid]);
  const keptCount = () => Object.keys(S.kept).reduce((n, k) => n + Object.keys(S.kept[k].items).length, 0);
  const fitKey = id => id + '|' + S.prefs.mode + '|' + S.prefs.w;
  const savePrefs = () => store('rm.prefs', S.prefs);
  function resumeLabel(m, held) {
    const h = held || (S.held && S.held[m.id]);
    return h ? degreeLine({ degrees: h.degrees, fields: h.fields, reason: h.passes && h.passes.allow_unknown ? 'PASS' : 'RESUME_NO_STEM_DEGREE' }) : '';
  }

  // A pasted project's title is the start of its text; when its first line reads as a title, that line is shown instead.
  function headLine(id) {
    const m = findMine(id), line = m && m.text ? (m.text.split('\n').map(l => l.trim()).filter(Boolean)[0] || '') : '';
    return line.length >= 12 && line.length <= 150 && !/[.!?:;,]$/.test(line) ? line : '';
  }
  function setProjects(rows) {
    // A hosted server holds everyone's pasted projects; show only the ones this browser added.
    const mine = {}; S.mine.forEach(m => { mine[m.id] = m; });
    S.projects = rows.filter(p => !p.yours || mine[p.id]);
    S.byId = {};
    S.projects.forEach(p => {
      if (p.yours && headLine(p.id)) p.title = headLine(p.id);
      S.byId[p.id] = p;
      p._t = norm(p.title);
      p._h = norm([p.title, p.dept, p.agency, INST[p.agency] || '', p.id].join(' '));
    });
  }
  function checkMine() {
    const ids = S.mine.map(m => m.id);
    if (!ids.length) { S.held = {}; return Promise.resolve(false); }
    return api('mine?ids=' + ids.map(enc).join(',')).then(list => {
      const before = JSON.stringify(Object.keys(S.held || {}).sort());
      S.held = {}; list.forEach(x => { S.held[x.id] = x; });
      if (S.active && !findMine(S.active)) S.active = null;
      if (!S.active) { const r = mineOf('resume').filter(m => S.held[m.id]).pop(); if (r) { S.active = r.id; store('rm.active', S.active); } }
      return before !== JSON.stringify(Object.keys(S.held).sort());
    });
  }
  // Where the active resume stands in every project's list, for the rail, the jump box and browsing.
  function ensureFit() {
    const id = activeId();
    if (!id) { S.fit = null; return Promise.resolve(null); }
    if (S.fit && S.fit.key === fitKey(id)) return Promise.resolve(S.fit);
    const key = fitKey(id);
    return api('fit?id=' + enc(id) + '&top=50&mode=' + S.prefs.mode + '&w=' + S.prefs.w + '&all=1').then(f => {
      if (key !== fitKey(activeId() || '')) return S.fit;
      S.fit = Object.assign(f, { key: key });
      drawRail();
      return S.fit;
    }, () => null);
  }
  function pushRecent(id) {
    S.recent = [id].concat(S.recent.filter(x => x !== id)).slice(0, 8);
    store('rm.recent', S.recent);
  }

  /* ---------- the rail: what is yours, recent projects, the way in ---------- */
  function drawRail() {
    const v = route.view, o = S.overview;
    const resumes = mineOf('resume'), projects = mineOf('project'), act = activeId();
    const item = m => {
      const lost = S.held && !S.held[m.id], resume = m.kind === 'resume';
      const here = (resume && v === 'placed' && route.id === m.id) || (!resume && v === 'project' && route.id === m.id);
      const title = resume ? m.name : (S.byId[m.id] ? S.byId[m.id].title : m.name);
      let sub;
      if (lost) sub = 'Gone after a server restart';
      else if (resume) sub = m.id === act ? (S.fit && S.fit.counts && S.fit.key === fitKey(m.id) ? 'Top 5 in ' + many(S.fit.counts.top5, 'project') : 'Shown in project lists') : resumeLabel(m) || 'Resume';
      else sub = S.byId[m.id] && !S.byId[m.id].computational ? 'Stopped at the project gate' : 'Your project';
      const mark = '<span class="yi__mark' + (resume && m.id === act ? ' yi__mark--on' : '') + '">' + icon(resume ? 'user' : 'doc') + '</span>';
      return lost ? '<div class="yi yi--lost">' + mark + '<span class="yi__body"><b>' + esc(title) + '</b><small>' + sub + '</small></span></div>'
        : '<a class="yi" href="' + (resume ? '#/r/' + enc(m.id) : href(m.id)) + '"' + (here ? ' aria-current="page"' : '') + '>' + mark + '<span class="yi__body"><b>' + esc(title) + '</b><small>' + esc(sub) + '</small></span></a>';
    };
    const recent = S.recent.filter(id => S.byId[id] && !S.byId[id].yours).slice(0, 5);
    const n = keptCount();
    const link = (to, label, here, extra) => '<a class="rl-link" href="' + to + '"' + (here ? ' aria-current="page"' : '') + '>' + label + (extra || '') + '</a>';
    $('rail').innerHTML =
      '<a class="brand" href="#/"><span class="brand__mark" aria-hidden="true"><i></i><i></i></span>Resume Matcher</a>' +
      '<button type="button" class="find" data-jump><span class="find__l">' + icon('search') + 'Find a project</span><kbd>/</kbd></button>' +
      '<a class="addb" href="#/add/' + (resumes.length ? 'project' : 'resume') + '" data-drop-kind="resume">' + icon('upload') + '<span>Add a resume or project</span></a>' +
      '<nav class="rgroup" aria-label="Yours"><h2 class="rgroup__h"><a href="#/"' + (v === 'home' && S.mine.length ? ' aria-current="page"' : '') + '>Yours</a></h2>' +
        (S.mine.length ? resumes.concat(projects).map(item).join('') : '<p class="rgroup__none">Nothing added yet</p>') + '</nav>' +
      (recent.length ? '<nav class="rgroup" aria-label="Recent projects"><h2 class="rgroup__h">Recent</h2>' + recent.map(id => '<a class="ri" href="' + href(id) + '"' + (v === 'project' && route.id === id ? ' aria-current="page"' : '') + '>' + esc(S.byId[id].title) + '</a>').join('') + '</nav>' : '') +
      '<nav class="rfoot" aria-label="More">' +
        link('#/', icon('user') + 'Yours', v === 'home', S.mine.length ? '<span class="count count--ink">' + S.mine.length + '</span>' : '').replace('rl-link"', 'rl-link rl-link--yours"') +
        link('#/projects', icon('list') + 'All projects', v === 'browse') +
        link('#/shortlist', icon('kept') + 'Shortlist', v === 'short', n ? '<span class="count" id="badge">' + n + '</span>' : '') +
        link('#/how', icon('book') + 'How it ranks', v === 'how') +
        (o && o.hosted ? '<p class="rfoot__note">Private course demo. Resume text is scrubbed, not anonymous: do not copy or share it.</p><form method="post" action="/logout"><button type="submit" class="rl-link rl-link--btn">Sign out</button></form>' : '') +
      '</nav>';
  }
  function drawBanner() {
    const gone = lostItems();
    const again = gone.filter(m => m.text);
    $('banner').innerHTML = gone.length ? '<div class="banner" role="status">' + icon('alert') + '<p><b>The server was restarted and no longer holds ' + (gone.length === 1 ? 'your ' + (gone[0].kind === 'resume' ? 'resume' : 'project') + ' “' + esc(gone[0].name) + '”' : many(gone.length, 'of your items', 'of your items')) + '.</b> ' +
      (gone.length === 1 ? 'It is not in any list until it is added again.' : 'They are not in any list until they are added again.') + '</p>' +
      (again.length ? '<button type="button" class="btn btn--sm btn--ink" data-readd>' + icon('redo') + 'Add ' + (gone.length === 1 ? 'it' : 'them') + ' again</button>' : '') +
      '<button type="button" class="btn btn--sm" data-forget>Remove ' + (gone.length === 1 ? 'it' : 'them') + '</button></div>' : '';
  }

  /* ---------- routes ---------- */
  function parse() {
    const parts = location.hash.replace(/^#\/?/, '').split('/').map(x => { try { return decodeURIComponent(x); } catch (e) { return x; } });
    const a = parts[0], b = parts[1];
    if (a === 'p' && b) return { view: 'project', id: b, rid: parts[2] === 'r' ? parts[3] : null, vs: parts[2] === 'r' && parts[4] === 'vs' ? parts[5] : null, cmp: parts[2] === 'compare' };
    if (a === 'add') return { view: 'add', kind: b === 'project' ? 'project' : 'resume' };
    if (a === 'new') return { view: 'add', kind: b === 'resume' ? 'resume' : 'project' };
    if ((a === 'r' || a === 'fit') && b) return { view: 'placed', id: b };
    if (a === 'projects') return { view: 'browse' };
    if (a === 'shortlist') return { view: 'short' };
    if (a === 'how') return { view: 'how' };
    return { view: 'home' };
  }
  function render() {
    const next = parse(), prev = route;
    if (prev.view === 'browse') S.browse.scroll = $('main').scrollTop;
    route = next;
    closeJump();
    if (next.view === 'project' && prev.view === 'project' && prev.id === next.id && W && W.rank && !W.failed) { drawRail(); showDetail(false); return; }
    W = null;
    ({ home: drawHome, add: drawAdd, placed: drawPlaced, project: drawProject, browse: drawBrowse, short: drawShort, how: drawHow })[next.view]();
    drawRail(); drawBanner();
    $('main').scrollTop = next.view === 'browse' ? S.browse.scroll || 0 : 0;
    $('main').classList.toggle('main--project', next.view === 'project');
  }

  /* ---------- home: bring something, or what you have brought ---------- */
  function drawHome() {
    if (S.mine.length) { drawDesk(); return; }
    const o = S.overview, by = S.byId;
    const graded = (o.graded || []).filter(g => by[g.id]);
    const card = (kind, title, say) => '<section class="drop" data-drop-kind="' + kind + '"><span class="drop__icon">' + icon(kind === 'resume' ? 'user' : 'doc') + '</span>' +
      '<h2>' + title + '</h2><p>' + say + '</p><div class="drop__acts"><button type="button" class="btn btn--ink" data-choose="' + kind + '">' + icon('upload') + 'Choose a file</button><a class="btn" href="#/add/' + kind + '">Paste text</a></div>' +
      '<p class="drop__fine">A .pdf, .docx or .txt file, or drop one here</p></section>';
    P().innerHTML = '<div class="home">' +
      '<header class="home__head"><h1>Start with a resume or a project</h1>' +
      '<p>Resume Matcher ranks ' + fmt(o.resumes) + ' resumes against ' + fmt(o.computational) + ' Pitt NIH research projects in five steps, and shows why each one ranked where it did. Add your own to see where it lands.</p></header>' +
      '<div class="bring">' +
        card('resume', 'A resume', 'See where it would rank in each of the ' + fmt(o.computational) + ' project lists, and why.') +
        card('project', 'A project description', 'See which of the ' + fmt(o.pools.allow_unknown) + ' eligible resumes fit it best.') +
      '</div>' +
      '<section class="home__more"><h2>Or open one of Pitt’s projects</h2>' +
        '<button type="button" class="find find--wide" data-jump><span class="find__l">' + icon('search') + 'Find a project by title, number, department or institute</span><kbd>/</kbd></button>' +
        (graded.length ? '<div class="starts"><span class="starts__h">Graded by hand</span>' + graded.map(g => '<a class="start" href="' + href(g.id) + '"><b>' + esc(by[g.id].title) + '</b><small>' + esc(instLabel(by[g.id].agency)) + '</small></a>').join('') + '</div>' : '') +
        '<a class="more" href="#/projects">Browse all ' + fmt(o.computational) + ' projects' + icon('arrow') + '</a>' +
      '</section></div>';
  }
  function drawDesk() {
    const resumes = mineOf('resume'), projects = mineOf('project'), act = activeId();
    const fit = S.fit && act && S.fit.key === fitKey(act) ? S.fit : null;
    const lostNote = '<p class="mi__lost">Gone after a server restart</p>';
    const rrow = m => {
      const held = isHeld(m.id), on = m.id === act, label = resumeLabel(m);
      const best = on && fit && fit.results ? fit.results.slice(0, 3) : [];
      return '<li class="mi' + (held ? '' : ' mi--lost') + '"><span class="mi__mark' + (on ? ' mi__mark--on' : '') + '">' + icon('user') + '</span><div class="mi__body">' +
        '<div class="mi__top">' + (held ? '<a class="mi__name" href="#/r/' + enc(m.id) + '">' + esc(m.name) + '</a>' : '<span class="mi__name">' + esc(m.name) + '</span>') +
          '<span class="mi__acts">' + (held ? (on ? (resumes.length > 1 ? '<span class="mi__state">' + icon('check') + 'Shown in project lists</span>' : '') : '<button type="button" class="btn btn--sm" data-activate="' + esc(m.id) + '">Show in project lists</button>') : (m.text ? '<button type="button" class="btn btn--sm" data-readd="' + esc(m.id) + '">' + icon('redo') + 'Add again</button>' : '')) +
          '<button type="button" class="btn btn--sm btn--quiet" data-remove="' + esc(m.id) + '" aria-label="Remove ' + esc(m.name) + '">' + icon('trash') + 'Remove</button></span></div>' +
        (held ? '<p class="mi__sub">' + esc(label) + ' · ' + many(S.held[m.id].words, 'word') + '</p>' : lostNote) +
        (on && fit && fit.counts ? '<p class="mi__fit">In the top 5 for <b>' + many(fit.counts.top5, 'project') + '</b>' + (fit.counts.first ? ', first for <b>' + fmt(fit.counts.first) + '</b>' : '') + '. Ranks best in:</p><ol class="mi__best">' +
          best.map(p => '<li><a href="' + href(p.id, m.id) + '"><span class="mi__rank">' + ord(p.rank) + '</span><span>' + esc(p.title) + '</span></a></li>').join('') + '</ol><a class="more" href="#/r/' + enc(m.id) + '">See its place in every list' + icon('arrow') + '</a>'
          : on && held && fit && !fit.counts ? '<p class="mi__fit">Not ranked for any project: ' + esc(gateSays(fit.reading.reasons[fit.mode]).toLowerCase()) + '</p>' : '') +
        '</div></li>';
    };
    const prow = m => {
      const held = isHeld(m.id), p = S.byId[m.id];
      return '<li class="mi' + (held ? '' : ' mi--lost') + '"><span class="mi__mark">' + icon('doc') + '</span><div class="mi__body">' +
        '<div class="mi__top">' + (held && p ? '<a class="mi__name" href="' + href(m.id) + '">' + esc(p.title) + '</a>' : '<span class="mi__name">' + esc(m.name) + '</span>') +
          '<span class="mi__acts">' + (!held && m.text ? '<button type="button" class="btn btn--sm" data-readd="' + esc(m.id) + '">' + icon('redo') + 'Add again</button>' : '') +
          '<button type="button" class="btn btn--sm btn--quiet" data-remove="' + esc(m.id) + '" aria-label="Remove ' + esc(m.name) + '">' + icon('trash') + 'Remove</button></span></div>' +
        (held && p ? '<p class="mi__sub">' + esc(m.source || m.name) + ' · ' + (p.computational ? 'names ' + andList((p.signals || []).map(k => AREAS[k].toLowerCase())) : 'stopped at the project gate, nothing ranked') + '</p>' : lostNote) +
        '</div></li>';
    };
    const recent = S.recent.filter(id => S.byId[id] && !S.byId[id].yours).slice(0, 6);
    P().innerHTML = '<div class="desk">' +
      '<header class="desk__head"><h1>Yours</h1><div class="desk__add"><button type="button" class="btn btn--ink" data-choose="resume">' + icon('upload') + 'Add a resume</button><button type="button" class="btn" data-choose="project">' + icon('upload') + 'Add a project</button><a class="btn btn--quiet" href="#/add/resume">Paste text</a></div></header>' +
      '<section class="dsec"><h2>Resumes</h2>' + (resumes.length ? '<ul class="mlist">' + resumes.slice().reverse().map(rrow).join('') + '</ul>' : '<p class="dsec__none">None yet. <a class="link" href="#/add/resume">Add a resume</a> to see where it would rank in every project’s list.</p>') + '</section>' +
      '<section class="dsec"><h2>Projects</h2>' + (projects.length ? '<ul class="mlist">' + projects.slice().reverse().map(prow).join('') + '</ul>' : '<p class="dsec__none">None yet. <a class="link" href="#/add/project">Add a project description</a> to rank the resumes for it.</p>') + '</section>' +
      (recent.length ? '<section class="dsec"><h2>Recent projects</h2><ul class="rlist">' + recent.map(id => { const p = S.byId[id], r = fit && fit.ranks ? fit.ranks[id] : null; return '<li><a href="' + href(id) + '"><span>' + esc(p.title) + '</span><small>' + esc(instLabel(p.agency)) + '</small>' + (r ? yrTag(r) : '') + '</a></li>'; }).join('') + '</ul></section>' : '') +
      '</div>';
    if (act && !fit) ensureFit().then(f => { if (f && route.view === 'home') drawDesk(); });
  }

  /* ---------- adding a resume or a project ---------- */
  function drawAdd() {
    const kind = route.kind, res = kind === 'resume', egs = res ? RESUMES : EXAMPLES, o = S.overview;
    const off = o.encoder != null && o.encoder < 0.95 ? '<div class="note">' + icon('alert') + '<div><b>Meaning scores will run low on this computer.</b> Its processor encodes text differently from the one that made the stored vectors (agreement ' + o.encoder.toFixed(2) + ', against 0.99 where they match). Exact-term results are not affected.</div></div>' : '';
    P().innerHTML = '<div class="add">' +
      '<header class="add__head"><h1>' + (res ? 'Add a resume' : 'Add a project description') + '</h1>' + seg('kind', [['resume', 'A resume'], ['project', 'A project description']], kind, 'What you are adding') + '</header>' + off +
      '<div class="add__grid">' +
        '<div class="add__in" data-drop-kind="' + kind + '">' +
          '<div class="filebar" id="filebar"></div>' +
          '<textarea id="a-text" spellcheck="false" placeholder="' + (res ? 'Or paste the text of a resume here' : 'Or paste or write a description of the work here') + '" aria-label="' + (res ? 'Resume text' : 'Project description') + '"></textarea>' +
          '<p class="egs"><span class="egs__h">Invented examples</span>' + egs.map((e, i) => '<button type="button" class="eg" data-eg="' + i + '" title="' + esc(e[1]) + '">' + esc(e[0]) + '</button>').join('') + '</p>' +
        '</div>' +
        '<aside class="add__read" id="a-read" aria-live="polite"></aside>' +
      '</div></div>';
    $('a-text').value = S.draft[kind].text;
    drawFilebar();
    drawReading(null);
    if (S.draft[kind].text.trim()) reading(true); else $('a-text').focus();
  }
  function drawFilebar() {
    const kind = route.kind, d = S.draft[kind], f = d.file;
    if (!$('filebar')) return;
    $('filebar').innerHTML = f ? '<span class="filebar__f">' + icon('doc') + '<span><b>' + esc(f.name) + '</b><small>' + (f.reading ? 'Reading the file' : d.error ? 'Not read' : (f.kind === 'docx' ? 'Word document' : f.kind === 'pdf' ? 'PDF' : 'Text file') + ' · ' + many(f.words, 'word')) + '</small></span></span>' +
        '<span class="filebar__acts"><button type="button" class="btn btn--sm" data-choose="' + kind + '">Choose another file</button><button type="button" class="btn btn--sm btn--quiet" data-unfile>Clear</button></span>' +
        (d.error ? '<p class="filebar__err" role="alert">' + esc(d.error) + '</p>' : '')
      : '<button type="button" class="btn btn--ink" data-choose="' + kind + '">' + icon('upload') + 'Choose a file</button><span class="filebar__hint">.pdf, .docx or .txt, or drop it on this page</span>';
  }
  // What the ranking reads in the text, shown while it is written.
  let readTimer = 0, readSeq = 0;
  function reading(now) {
    clearTimeout(readTimer);
    readTimer = setTimeout(() => {
      if (!$('a-read')) return;
      const mine = ++readSeq, kind = route.kind, text = $('a-text').value;
      if (!text.trim()) { drawReading(null); return; }
      api(kind === 'resume' ? 'resume-read' : 'read', { text: text }).then(got => { if (mine === readSeq && kind === route.kind && $('a-read')) drawReading(got); }, () => {});
    }, now ? 0 : 250);
  }
  function drawReading(got) {
    const res = route.kind === 'resume', empty = !got || got.empty, mode = S.prefs.mode;
    const row = (name, value, cls) => '<div class="rd' + (cls ? ' ' + cls : '') + '"><dt>' + name + '</dt><dd>' + value + '</dd></div>';
    const dash = '<span class="rd__none">–</span>';
    let rows;
    if (res) {
      const pass = !empty && got.passes[mode], line = empty ? '' : degreeLine({ degrees: got.degrees, fields: got.fields, reason: got.reasons[mode] });
      rows = row('Degree gate', empty ? dash : pass ? '<b class="ok">' + icon('check') + 'Passes</b> ' + (got.degrees.length ? esc(line) + ', read in its ' + (got.scope === 'education_section' ? 'education section' : 'text') + '.' : 'No degree was found in it, so it is included.') : '<b class="stop">' + icon('x') + 'Left out</b> ' + gateSays(got.reasons[mode]), empty ? '' : pass ? '' : 'rd--stop') +
        row('<i class="sw sw--e"></i>Exact terms', empty ? dash : many(got.terms, 'known project term')) +
        row('<i class="sw sw--m"></i>Meaning', empty ? dash : 'The whole text, compared with each project') +
        row('Length', empty ? dash : many(got.words, 'word') + (got.removed ? ', ' + many(got.removed, 'contact detail') + ' removed' : ''));
    } else {
      rows = row('Project gate', empty ? dash : got.computational ? '<b class="ok">' + icon('check') + 'Passes</b> It will be ranked against ' + fmt(S.overview.pools[mode]) + ' resumes.' : '<b class="stop">' + icon('x') + 'Stopped</b> Name the methods, tools or data the work involves.', empty || got.computational ? '' : 'rd--stop') +
        row('Kinds of work', empty || !got.signals.length ? dash : '<span class="kinds">' + got.signals.map(k => '<span class="kind" title="Found in: ' + esc((got.evidence[k] || []).join(', ')) + '">' + icon(k) + AREAS[k] + '</span>').join('') + '</span>') +
        row('<i class="sw sw--e"></i>Exact terms', empty ? dash : got.terms.length ? '<button type="button" class="link" data-more="more-read">' + many(got.terms.length, 'known term') + '</button><span id="more-read" class="chips" hidden>' + got.terms.map(t => '<span class="chip' + (got.usable.indexOf(t) < 0 ? ' chip--miss" title="In no resume' : '') + '">' + esc(t) + '</span>').join('') + '</span>' : 'None. It would be ranked on meaning alone.');
    }
    const blocked = !empty && (res ? !got.passes[mode] : !got.computational);
    $('a-read').innerHTML = '<h2>What gets read</h2><dl class="rds">' + rows + '</dl>' +
      '<div class="add__go"><button type="button" class="btn btn--ink btn--lg" id="a-go"' + (empty ? ' disabled' : '') + '>' + (res ? 'Add and place it' : 'Add and rank resumes') + '</button>' +
      '<p class="add__fine">' + (blocked ? (res ? 'It can still be added; it will not be ranked for any project at this setting.' : 'It can still be added; nothing will be ranked for it.') + ' ' : '') +
        (res ? 'Emails, phone numbers and street addresses are removed before it is read; names are not. ' : '') + 'It is held until the server restarts, and you can remove it.</p><div id="a-fail"></div></div>';
  }
  function addItem() {
    const kind = route.kind, text = $('a-text').value, button = $('a-go'), d = S.draft[kind];
    const egText = (kind === 'resume' ? RESUMES : EXAMPLES).filter(e => e[2] === text)[0];
    const name = d.file && !d.error && !d.file.reading ? d.file.name : egText ? egText[0] + (kind === 'resume' ? ' (example)' : '') : kind === 'resume' ? 'Pasted resume' : 'Pasted project';
    button.setAttribute('data-busy', ''); button.disabled = true; button.textContent = 'Adding';
    const done = (id, extra) => {
      S.mine = S.mine.filter(m => m.id !== id).concat([Object.assign({ id: id, kind: kind, name: name, text: text.length <= KEEP_TEXT ? text : '', added: Date.now() }, extra || {})]);
      saveMine();
      S.draft[kind] = { text: '', file: null, error: '' };
    };
    const after = () => checkMine().then(() => api('projects')).then(rows => { setProjects(rows); });
    (kind === 'resume'
      ? api('resume-add', { text: text }).then(r => { done(r.id); S.active = r.id; store('rm.active', r.id); S.fit = null; return after().then(() => { location.hash = '#/r/' + enc(r.id); }); })
      : api('match', { text: text }).then(m => { done(m.id); return after().then(() => { location.hash = href(m.id); }); })
    ).catch(e => {
      if (!$('a-go')) return;
      button.removeAttribute('data-busy'); button.disabled = false; button.textContent = kind === 'resume' ? 'Add and place it' : 'Add and rank resumes';
      $('a-fail').innerHTML = failure(e);
    });
  }
  // A file chosen or dropped: its text is read on the server, then shown for checking before it is added.
  function takeFile(file, kind) {
    const d = S.draft[kind] = { text: S.draft[kind].text, file: { name: file.name, reading: true }, error: '' };
    if (route.view !== 'add' || route.kind !== kind) location.hash = '#/add/' + kind; else drawFilebar();
    const fail = message => { d.file = { name: file.name }; d.error = message; if (route.view === 'add' && route.kind === kind) drawFilebar(); };
    if (file.size > 4000000) { fail('That file is too large (4 MB at most).'); return; }
    const reader = new FileReader();
    reader.onerror = () => fail('That file could not be opened.');
    reader.onload = () => {
      const data = String(reader.result).split(',')[1] || '';
      api('extract', { name: file.name, data: data }).then(got => {
        S.draft[kind] = { text: got.text, file: { name: got.name, words: got.words, kind: got.kind }, error: '' };
        if (route.view === 'add' && route.kind === kind) { $('a-text').value = got.text; drawFilebar(); reading(true); }
      }, e => fail(e.message));
    };
    reader.readAsDataURL(file);
  }
  function removeItem(id) {
    const m = findMine(id); if (!m) return Promise.resolve();
    const gone = () => {
      S.mine = S.mine.filter(x => x.id !== id); saveMine();
      if (S.active === id) { const next = mineOf('resume').filter(x => isHeld(x.id)).pop(); S.active = next ? next.id : null; store('rm.active', S.active); S.fit = null; }
      if (S.held) delete S.held[id];
    };
    return api(m.kind === 'resume' ? 'resume-remove' : 'match-remove', { id: id }).catch(() => {}).then(() => { gone(); return api('projects'); }).then(rows => setProjects(rows), () => {}).then(() => {
      if ((route.view === 'placed' || route.view === 'project') && route.id === id) location.hash = '#/';
      else if (route.view === 'project' && W && W.extra === id) { W = null; route = { view: null }; render(); }
      else { drawRail(); drawBanner(); if (route.view === 'home') drawHome(); }
    });
  }
  function readd(ids) {
    const items = S.mine.filter(m => ids.indexOf(m.id) >= 0 && m.text);
    return Promise.all(items.map(m => api(m.kind === 'resume' ? 'resume-add' : 'match', { text: m.text }).then(r => {
      if (r.id !== m.id) { if (S.active === m.id) S.active = r.id; m.id = r.id; }
    }))).then(() => { saveMine(); store('rm.active', S.active); S.fit = null; return checkMine(); }).then(() => api('projects')).then(rows => {
      setProjects(rows); route = { view: null }; render(); ensureFit();
    }).catch(e => { $('banner').insertAdjacentHTML('beforeend', failure(e)); });
  }
  function activate(id) {
    S.active = id; store('rm.active', id); S.fit = null;
    drawRail();
    if (route.view === 'placed') drawPlacedHead(); else if (route.view === 'home') drawHome();
    ensureFit();
  }

  /* ---------- your resume, placed in every project's list ---------- */
  let lastFit = null;
  function drawPlaced() {
    P().innerHTML = '<div class="placed" id="placed"><header class="plh" id="plh"><i class="sk sk--title"></i></header><div id="pl-set"></div><div id="pl-body"></div></div>';
    loadPlaced();
  }
  function drawPlacedHead() {
    const f = lastFit, id = route.id, m = findMine(id), act = activeId() === id, g = f.reading;
    const several = mineOf('resume').length > 1;
    $('plh').innerHTML = '<div class="plh__main"><h1>' + esc(m ? m.name : 'Your resume') + '</h1>' +
      '<p class="meta">' + esc(degreeLine({ degrees: g.degrees, fields: g.fields, reason: g.reasons[f.mode] })) + ' · ' + many(g.words, 'word') + (g.removed ? ' · ' + many(g.removed, 'contact detail') + ' removed' : '') + '</p></div>' +
      '<div class="plh__acts">' + (act ? (several ? '<span class="mi__state">' + icon('check') + 'Shown in project lists</span>' : '') : '<button type="button" class="btn" data-activate="' + esc(id) + '">Show it in project lists</button>') +
      (m ? '<button type="button" class="btn btn--quiet" data-remove="' + esc(id) + '">' + icon('trash') + 'Remove</button>' : '') + '</div>';
  }
  function settingsHTML(cls) {
    return '<div class="sets' + (cls ? ' ' + cls : '') + '"><span class="sets__item"><span class="sets__l">Resumes with no degree stated</span>' + seg('mode', [['allow_unknown', 'Include'], ['strict', 'Leave out']], S.prefs.mode, 'Resumes with no degree stated') + '</span>' +
      '<span class="sets__item"><span class="sets__l">Score mix, exact terms to meaning</span>' + seg('w', MIXES, S.prefs.w, 'Score mix: exact terms to meaning') + '</span></div>';
  }
  function loadPlaced() {
    const id = route.id;
    api('fit?id=' + enc(id) + '&top=50&mode=' + S.prefs.mode + '&w=' + S.prefs.w + '&all=1').then(f => {
      if (route.view !== 'placed' || route.id !== id) return;
      lastFit = f;
      if (id === activeId()) { S.fit = Object.assign(f, { key: fitKey(id) }); drawRail(); }
      drawPlacedHead();
      $('pl-set').innerHTML = settingsHTML();
      const g = f.reading, c = f.counts, w = f.weight, pass = g.passes[f.mode];
      if (!pass) {
        $('pl-body').innerHTML = '<div class="note note--stop">' + icon('x') + '<div><b>It was not ranked for any project.</b> ' + gateSays(g.reasons[f.mode]) + ' Resumes like this are left out before anything is scored.</div>' +
          (f.mode === 'strict' && g.passes.allow_unknown ? '<button type="button" class="btn btn--sm" data-include>Include resumes with no degree stated</button>' : '') + '</div>' + readHTML(f);
        return;
      }
      const top = S.prefs.ptop || 10, rows = f.results.slice(0, top);
      $('pl-body').innerHTML =
        '<section class="tally" aria-label="Where it would rank">' +
          '<div class="tally__n"><b>' + fmt(c.top5) + '</b><span>projects where it would be in the top 5</span></div>' +
          '<div class="tally__n"><b>' + fmt(c.first) + '</b><span>where it would rank first</span></div>' +
          '<div class="tally__n"><b>' + fmt(c.top20) + '</b><span>where it would be in the top 20</span></div>' +
          '<p class="tally__of">Out of ' + fmt(c.listed) + ' project lists, each ranking it among the ' + fmt(c.pool - 1) + ' resumes on file that pass the degree gate. Open any project and it is in that list, marked as yours.</p>' +
        '</section>' + skyHTML(f) +
        '<section class="pls"><div class="pls__head"><h2>Where it ranks best</h2>' + seg('ptop', [[10, '10'], [20, '20'], [50, '50']], top, 'Projects shown') + '</div>' +
        '<ol class="plist">' + rows.map(p => {
          const sub = [instLabel(p.agency), deptOf(p.dept)].filter(Boolean).join(' · ');
          return '<li><a class="prow" href="' + href(p.id, f.id) + '"><span class="prow__rank"><b>' + ord(p.rank) + '</b><small>of ' + fmt(c.pool) + '</small></span>' +
            '<span class="prow__body"><b>' + esc(p.title) + '</b><small>' + esc(sub) + '</small><small class="prow__terms">' + (p.top_terms && p.top_terms.length ? 'Shares ' + many(p.found, 'of its terms', 'of its terms') + ', led by ' + esc(p.top_terms.join(', ')) : 'Shares none of its terms; placed on meaning') + '</small></span>' +
            '<span class="prow__score">' + bar(w * p.exact, (1 - w) * p.meaning) + '<span class="num">' + p.score.toFixed(2) + '</span></span></a></li>';
        }).join('') + '</ol></section>' + readHTML(f);
    }).catch(e => {
      if (route.view !== 'placed' || route.id !== id) return;
      $('plh').innerHTML = e.missing ? '<div class="plh__main"><h1>' + esc((findMine(id) || {}).name || 'Resume not found') + '</h1><p class="meta">The server no longer holds this resume; it was restarted since it was added.</p></div>' +
        (findMine(id) && findMine(id).text ? '<div class="plh__acts"><button type="button" class="btn btn--ink" data-readd="' + esc(id) + '">' + icon('redo') + 'Add it again</button></div>' : '') : failure(e, true);
      if (e.missing) checkMine().then(() => { drawRail(); drawBanner(); });
    });
  }
  function readHTML(f) {
    const g = f.reading;
    return '<details class="fine"><summary>What was read from it</summary><ul class="prose">' +
      '<li>' + (g.degrees.length ? esc(degreeLine({ degrees: g.degrees, fields: g.fields })) + ', read in its ' + (g.scope === 'education_section' ? 'education section' : 'text') + '.' : 'No degree was found in it.') + '</li>' +
      '<li>' + many(g.terms, 'known project term') + ' in ' + many(g.words, 'word') + '.</li>' +
      '<li>' + (g.removed ? many(g.removed, 'contact detail') + ' removed before anything else.' : 'No email address, phone number or street address was found to remove.') + ' Names are not removed.</li></ul>' +
      '<p><button type="button" class="btn btn--sm" data-fittext="' + esc(f.id) + '">Show the text as it was read</button></p><div id="fit-text"></div></details>';
  }
  // Every project's list at once: its rank in each, best first, on a scale that stretches the top of the lists.
  function skyHTML(f) {
    const sky = f.sky || [], n = sky.length, c = f.counts; if (n < 2) return '';
    const top = Math.log(c.pool), y = rank => (Math.log(rank) / top * 100).toFixed(1);
    let path = 'M0 100'; sky.forEach((rank, i) => { path += 'L' + i + ' ' + y(rank) + 'L' + (i + 1) + ' ' + y(rank); }); path += 'L' + n + ' 100Z';
    const line = (rank, label) => '<i class="sky__line" style="top:' + y(rank) + '%"><span>' + label + '</span></i>';
    const inst = (f.institutes || []).filter(x => x.top20);
    return '<figure class="sky"><div class="sky__plot" role="img" aria-label="Its rank in each of ' + fmt(n) + ' project lists, best first">' +
      '<svg viewBox="0 0 ' + n + ' 100" preserveAspectRatio="none"><path d="' + path + '"/></svg>' + line(1, '1st') + line(5, 'top 5') + line(20, 'top 20') + line(100, 'top 100') + '</div>' +
      '<figcaption><span>Its rank in each of the ' + fmt(n) + ' lists, from the best (left) to the worst.</span>' +
      (inst.length ? '<span>Most top-20 places: ' + inst.slice(0, 4).map(x => '<b>' + esc(INST[x.agency] || x.agency) + '</b> ' + x.top20 + ' of ' + x.lists).join(', ') + '.</span>' : '') + '</figcaption></figure>';
  }
  function showFitText(button) {
    const id = button.dataset.fittext; button.disabled = true;
    api('resume?id=' + enc(id)).then(d => {
      if (!$('fit-text')) return;
      $('fit-text').innerHTML = '<div class="fulltext">' + textHTML(d, 0, d.text.length) + '</div>'; button.remove();
    }, e => { if ($('fit-text')) $('fit-text').innerHTML = failure(e); button.disabled = false; });
  }

  /* ---------- a project and its ranked resumes ---------- */
  function drawProject() {
    const id = route.id;
    // Your resume is ranked in every list as one more member of the pool: the one you opened, else the active one.
    W = { id: id, extra: /^r-/.test(route.rid || '') ? route.rid : activeId(), tab: 'evidence', pick: 0 };
    P().innerHTML = '<div class="proj" id="proj">' +
      '<header class="ph" id="ph"><i class="sk sk--title"></i><i class="sk" style="width:40%"></i></header>' +
      '<div class="strip" id="strip"></div><div id="you"></div>' +
      '<div class="pgrid" id="pgrid"><section class="listcol" id="listcol" aria-label="Ranked resumes">' +
        '<div class="lh"><h2>Ranked resumes</h2>' + seg('top', [[5, '5'], [10, '10'], [20, '20']], S.prefs.top, 'Resumes shown') + '</div>' +
        '<div id="grades"></div><ol class="rl" id="rl"></ol></section>' +
      '<section class="detail" id="detail" aria-live="polite"></section></div></div>';
    load();
    function load() {
      Promise.allSettled([api('subject?id=' + enc(id)), rankRequest(route.rid)]).then(got => {
        if (!W || W.id !== id) return;
        const bad = got.filter(g => g.status === 'rejected').map(g => g.reason);
        if (got[0].status === 'fulfilled' && bad.length && bad[0].missing && W.extra) {
          // Your resume from before the server restarted: open the project without it, and say so.
          W.extra = null;
          checkMine().then(() => { drawRail(); drawBanner(); });
          if (/^r-/.test(route.rid || '')) { location.replace(href(id)); return; }
          load(); return;
        }
        if (bad.length) {
          const e = bad[0];
          W.failed = true;
          $('proj').innerHTML = '<div class="ph"><div class="ph__main">' + (e.missing ? '<h1 class="ph__title">Project not found</h1><p class="ph__meta">' + (/^m-/.test(id) ? 'It was added before the server restarted, and the server no longer holds it.' : 'There is no project with the number ' + esc(id) + '.') + ' <a class="link" href="#/">Back to the start</a></p>' : failure(e, true)) + '</div></div>';
          return;
        }
        W.subject = got[0].value; W.rank = got[1].value;
        if (W.subject.yours && headLine(id)) {
          // Shown as the title above, so the description starts after that line.
          const line = headLine(id), text = findMine(id).text;
          W.subject.title = line;
          W.subject.abstract = text.slice(text.indexOf(line) + line.length).replace(/\s+/g, ' ').trim() || W.subject.abstract;
        }
        pushRecent(id);
        drawHead(); drawStrip(); drawYou(); drawList(false); drawRail();
        showDetail(true);
      });
    }
  }
  function rankRequest(include) {
    return api('rank?id=' + enc(W.id) + '&top=' + S.prefs.top + '&mode=' + S.prefs.mode + '&w=' + S.prefs.w +
      (include && !/^r-/.test(include) ? '&include=' + enc(include) : '') + (W.extra ? '&extra=' + enc(W.extra) : ''));
  }
  // Every resume the list holds: the ones shown, then any opened or yours that ranks below them.
  const rows = () => W.rank.results.concat(W.rank.also || [], W.rank.mine || []);
  function drawHead() {
    const s = W.subject, m = findMine(s.id);
    const meta = s.yours ? ['Your project', m ? 'from ' + esc(m.name) : ''] : [esc(instLabel(s.agency)), esc(deptOf(s.dept)), '<span class="pid">' + esc(s.id) + '</span>', s.graded ? 'Graded by hand' : ''];
    $('ph').innerHTML = '<div class="ph__main"><h1 class="ph__title">' + (s.yours ? '<span class="youtag">Yours</span>' : '') + esc(s.title) + '</h1><p class="ph__meta">' + meta.filter(Boolean).join('<span class="sep">·</span>') + '</p></div>' +
      '<div class="ph__acts">' + (s.yours ? '<button type="button" class="btn btn--quiet" data-remove="' + esc(s.id) + '">' + icon('trash') + 'Remove</button>' : '') +
      (W.rank.computational ? '<a class="btn" href="' + href(W.id) + '/compare"' + (route.cmp ? ' aria-current="page"' : '') + '>' + icon('bars') + 'Compare the three rankers</a>' : '') + '</div>';
  }
  // The five steps on one line, each with the one number it produced; the two with a setting carry it.
  function drawStrip() {
    const s = W.subject, r = W.rank, c = r.counts, w = r.weight;
    const step = (name, body, cls, tip) => '<li class="st' + (cls ? ' ' + cls : '') + '"' + (tip ? ' title="' + esc(tip) + '"' : '') + '><span class="st__n">' + name + '</span><span class="st__v">' + body + '</span></li>';
    $('pgrid').classList.toggle('pgrid--solo', !r.computational);
    if (!r.computational) {
      $('strip').innerHTML = '<ol class="steps">' + step('Project gate', '<b class="stop">' + icon('x') + 'Stopped</b> It names no computational work, so the other four steps did not run.', 'st--stop') + '</ol>';
      return;
    }
    const kinds = s.signals.map(k => AREAS[k]), pools = S.overview.pools;
    // The two steps with a setting open it in place; each choice says what it does.
    const pop = (name, label, options, value, foot) => '<div class="pop" id="pop-' + name + '" role="dialog" aria-label="' + esc(label) + '" hidden><p class="pop__h">' + label + '</p>' +
      '<div class="pop__opts" role="radiogroup" aria-label="' + esc(label) + '" data-seg="' + name + '">' + options.map(o => '<button type="button" role="radio" aria-checked="' + (String(o[0]) === String(value)) + '" data-v="' + o[0] + '"><span class="pop__dot" aria-hidden="true"></span><span class="pop__name">' + o[1] + '</span><span class="pop__fig">' + o[2] + '</span></button>').join('') + '</div>' +
      (foot ? '<p class="pop__foot">' + foot + '</p>' : '') + '</div>';
    const caret = '<svg class="i st__caret" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
    const mixNow = w === 1 ? 'Exact terms only' : w === 0 ? 'Meaning only' : '<i class="sw sw--e"></i>' + pct(w) + ' <i class="sw sw--m"></i>' + pct(1 - w);
    const best = Math.max.apply(null, MIXES.map(m => SCORED[m[0]]));
    $('strip').innerHTML = '<ol class="steps">' +
      step('Project gate', '<b>Passes</b><span>' + many(s.signals.length, 'kind', 'kinds') + '<span class="st__wide"> of work</span></span>', '', kinds.join(', ')) +
      step('Degree gate', '<b>' + fmt(c.pool) + '</b><span><span class="st__wide">of ' + fmt(c.collection) + ' </span>pass</span><button type="button" class="st__btn" data-pop="mode" aria-expanded="false" aria-controls="pop-mode">' + (r.mode === 'strict' ? 'No degree stated: left out' : 'No degree stated: included') + caret + '</button>' +
        pop('mode', 'Resumes that state no degree', [['allow_unknown', 'Include them', fmt(pools.allow_unknown) + ' pass'], ['strict', 'Leave them out', fmt(pools.strict) + ' pass']], r.mode, 'Resumes that state a degree outside computing are always left out.'), '') +
      step('<i class="sw sw--e"></i>Exact terms', w === 0 ? 'Not used' : '<b>' + fmt(c.exact) + '</b> share a term', w === 0 ? 'st--off' : '', c.terms_in_resumes + ' of the project’s ' + c.terms + ' terms appear in some resume') +
      step('<i class="sw sw--m"></i>Meaning', w === 1 ? 'Not used' : '<b>' + (r.best_cosine == null ? '–' : r.best_cosine.toFixed(2)) + '</b> closest', w === 1 ? 'st--off' : '', 'Cosine of the closest resume; every resume that passed is compared') +
      step('Blend', '<button type="button" class="st__btn st__btn--mix" data-pop="w" aria-expanded="false" aria-controls="pop-w">' + mixNow + caret + '</button>' +
        pop('w', 'Score mix, exact terms to meaning', MIXES.map(m => [m[0], m[0] === 1 ? 'Exact terms only' : m[0] === 0 ? 'Meaning only' : pct(m[0]) + ' exact, ' + pct(1 - m[0]) + ' meaning', SCORED[m[0]].toFixed(2) + (SCORED[m[0]] === best ? ' <b>best</b>' : '')]), w,
          'Mean nDCG@5 over all ' + fmt(S.overview.computational) + ' projects: how near the top each mix puts the resumes graded relevant.'), 'st--blend') +
      '</ol>';
    const g = r.graded;
    $('grades').innerHTML = g ? '<p class="grades"><span>Hand grades: nDCG@5 <b class="num">' + (g.ndcg5 == null ? '–' : g.ndcg5.toFixed(2)) + '</b>' + (g.ndcg5 == null ? ' (' + g.ungraded + ' of the top five ungraded)' : '') + '</span><span class="grades__key">' + gradeMark(3) + 'relevant ' + gradeMark(1) + 'partly ' + gradeMark(0) + 'not</span></p>' : '';
  }
  // Your resume's place in this list, said once above it.
  function drawYou() {
    const r = W.rank, el = $('you');
    if (!W.extra || !r.computational) { el.innerHTML = ''; return; }
    const m = findMine(W.extra), name = m ? m.name : 'your resume', row = rows().filter(x => x.yours)[0];
    const switcher = mineOf('resume').filter(x => isHeld(x.id)).length > 1 && W.extra === activeId() ? ' <a class="you__alt" href="#/">Choose another</a>' : '';
    el.innerHTML = '<div class="you" role="note"><span class="you__tag">' + icon('user') + 'You</span>' +
      (row ? '<p>Your resume <b>' + esc(name) + '</b> would rank <b>' + ord(row.rank) + ' of ' + fmt(r.counts.pool) + '</b> for this project.' + switcher + '</p><a class="you__go" href="' + href(W.id, row.id) + '">See why' + icon('arrow') + '</a>'
        : '<p>Your resume <b>' + esc(name) + '</b> is not in this list. ' + gateSays(r.mine_out) + switcher + '</p>') + '</div>';
  }
  function rowHTML(x) {
    const w = W.rank.weight, on = W.rid === x.id, m = x.yours ? findMine(x.id) : null;
    const t = W.trail; let trail = '';
    if (t && x.rank <= t.top && !x.yours) {
      const was = t.ranks[x.id];
      if (was === undefined) trail = '<span class="was was--new">new to the top ' + t.top + '</span>';
      else if (was !== x.rank) trail = '<span class="was was--' + (was > x.rank ? 'up' : 'down') + '">' + (was > x.rank ? '▲' : '▼') + ' was ' + ord(was) + '</span>';
    }
    const terms = x.top_terms && x.top_terms.length ? x.top_terms.map(tt => esc(tt.term)).join(' · ') : 'None of the project’s terms';
    const who = x.yours ? 'Your resume' + (m ? '<span class="row__file">' + esc(m.name) + '</span>' : '') : esc(degreeLine({ degrees: x.degrees, fields: (x.fields || []).slice(0, 1), reason: x.reason }));
    return '<li class="row' + (x.yours ? ' row--you' : '') + '" data-id="' + esc(x.id) + '"' + (on ? ' data-on' : '') + '>' +
      '<a class="row__a" href="' + href(W.id, x.id) + '" aria-label="' + (x.yours ? 'Your resume' : 'Resume') + ' ranked ' + x.rank + '" title="' + esc(x.yours ? 'Your resume' : degreeLine(x)) + '">' +
        '<span class="row__rank">' + x.rank + '</span>' +
        '<span class="row__who"><span class="row__name">' + who + '</span>' + gradeMark(x.grade) + '</span>' +
        '<span class="row__terms">' + trail + terms + '</span>' +
        '<span class="row__score">' + bar(w * x.exact, (1 - w) * x.meaning) + '<span class="num">' + x.score.toFixed(2) + '</span></span></a>' +
      (x.yours ? '<span class="row__k"></span>' : '<button type="button" class="keep" data-keep="' + esc(x.id) + '" aria-pressed="' + isKept(W.id, x.id) + '" aria-label="Keep resume ranked ' + x.rank + '" title="Keep (K)">' + keepMark(isKept(W.id, x.id)) + '</button>') + '</li>';
  }
  function drawList(moved) {
    const list = $('rl'), r = W.rank, before = {};
    if (!r.computational) { list.innerHTML = ''; return; }
    if (moved) $$(list, '.row').forEach(el => { before[el.dataset.id] = el.getBoundingClientRect().top; });
    const below = [r.also, r.mine].filter(Boolean).sort((a, b) => a.rank - b.rank);
    list.innerHTML = r.results.map(rowHTML).join('') + (below.length ? '<li class="rl__gap" aria-hidden="true">Further down the list</li>' + below.map(rowHTML).join('') : '');
    const lit = list.querySelector('.row[data-on]'); if (lit && !moved) lit.scrollIntoView({ block: 'nearest' });
    if (!moved || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // Rows glide from where they were to where they now rank.
    $$(list, '.row').forEach(el => {
      const was = before[el.dataset.id];
      if (was === undefined) { el.classList.add('fresh'); return; }
      const delta = was - el.getBoundingClientRect().top;
      if (!delta) return;
      el.style.transform = 'translateY(' + delta + 'px)';
      requestAnimationFrame(() => { el.classList.add('flip'); el.style.transform = ''; });
      setTimeout(() => el.classList.remove('flip'), 420);
    });
  }
  function rerank() {
    S.fit = null;
    if (route.view === 'placed') { loadPlaced(); return; }
    if (!W || !W.rank) return;
    const id = W.id, old = W.rank, ranks = {};
    old.results.forEach(r => { ranks[r.id] = r.rank; });
    rankRequest(W.rid).then(rank => {
      if (!W || W.id !== id) return;
      // Only a change of mix or degree setting leaves a trail; showing more rows does not.
      W.trail = rank.weight !== old.weight || rank.mode !== old.mode ? { ranks: ranks, top: Math.min(old.top, rank.top) } : null;
      W.rank = rank; drawStrip(); drawYou(); drawList(true);
      if (route.cmp) showCompare(); else if (W.rid) showDetail(true);
    }).catch(e => { $('strip').insertAdjacentHTML('beforeend', failure(e)); });
  }
  function briefHTML() {
    const s = W.subject, r = W.rank, body = sentences(s.abstract), lead = body.splice(0, 2).join(' '), paras = [];
    for (let i = 0; i < body.length; i += 4) paras.push('<p>' + esc(body.slice(i, i + 4).join(' ').trim()) + '</p>');
    const stopped = !r.computational ? '<div class="note note--stop">' + icon('x') + '<div><b>Nothing was ranked.</b> The project gate found no computational work in this text.' + (s.yours ? ' Say what the work involves: methods, tools, data.' : '') + '</div>' + (s.yours ? '<a class="btn btn--sm" href="#/add/project">Write another description</a>' : '') + '</div>' : '';
    const nolex = r.computational && s.yours && !s.terms.length ? '<div class="note">' + icon('alert') + '<div><b>Ranked on meaning only.</b> No known project term appears word for word in this text.</div></div>' : '';
    const all = s.terms_in_resumes, first = all.slice(0, 12), more = all.slice(12), n = s.terms.length;
    const kinds = s.signals.length ? '<section class="bsec"><h3>Kinds of computing work it names</h3><ul class="kindlist">' + s.signals.map(k => '<li>' + icon(k) + '<b>' + AREAS[k] + '</b><span>' + esc((s.evidence[k] || []).join(', ')) + '</span></li>').join('') + '</ul></section>' : '';
    return '<article class="brief" id="pane-brief">' + stopped + nolex +
      '<section class="bsec"><h3>Description</h3><p class="lead">' + esc(lead.trim()) + '</p>' + (paras.length ? '<div class="rest" id="more-rest" hidden>' + paras.join('') + '</div><button type="button" class="link" data-more="more-rest">Read the rest</button>' : '') + '</section>' +
      (r.computational && all.length ? '<section class="bsec"><h3><i class="sw sw--e"></i>Terms to look for <small>' + fmt(all.length) + ' of its ' + fmt(n) + (s.yours ? ' known terms' : ' NIH terms') + ' appear in some resume; the rarest count most</small></h3><div class="chips">' + first.map(t => '<span class="chip">' + esc(t) + '</span>').join('') +
        (more.length ? '<span id="more-terms" class="chips chips--in" hidden>' + more.map(t => '<span class="chip">' + esc(t) + '</span>').join('') + '</span><button type="button" class="chip chip--more" data-more="more-terms">' + fmt(more.length) + ' more</button>' : '') + '</div></section>' : '') +
      kinds + '</article>';
  }
  function textHTML(d, from, to) {
    // Walk the text once, laying highlights and removed-detail markers over it.
    const marks = d.spans.map((s, i) => [s[0], s[1], 'm', s[2], i]).concat(d.removed.map(s => [s[0], s[1], 'x']))
      .filter(s => s[0] >= from && s[1] <= to).sort((a, b) => a[0] - b[0]);
    let out = '', at = from;
    marks.forEach(m => {
      if (m[0] < at) return;
      out += esc(mask(d.text.slice(at, m[0])));
      out += m[2] === 'x' ? '<span class="cut" role="img" aria-label="detail removed"></span>' : '<mark data-t="' + m[3] + '" data-s="' + m[4] + '">' + esc(d.text.slice(m[0], m[1])) + '</mark>';
      at = m[1];
    });
    return out + esc(mask(d.text.slice(at, to)));
  }
  function excerpt(d, span) {
    let a = Math.max(0, span[0] - 90), b = Math.min(d.text.length, span[1] + 90);
    while (a > 0 && /\S/.test(d.text[a - 1]) && span[0] - a < 110) a--;
    while (b < d.text.length && /\S/.test(d.text[b]) && b - span[1] < 110) b++;
    return (a > 0 ? '… ' : '') + textHTML(d, a, b).replace(/\n+/g, ' ') + (b < d.text.length ? ' …' : '');
  }
  // The resume drawn as one line from first character to last: where each term was found
  // (taller marks weighed more), the education section the gate read, and the closest passages.
  function mapHTML(d, pick) {
    const n = d.text.length || 1, most = Math.max.apply(null, d.found.map(f => f.weight).concat(0.0001));
    const at = x => (x / n * 100).toFixed(2) + '%';
    return '<div class="map" title="Where the terms fall, from the start of the resume to the end"><div class="map__track" id="map">' +
      (d.education ? '<span class="map__edu" style="left:' + at(d.education[0]) + ';width:' + at(d.education[1] - d.education[0]) + '" title="The education section the degree gate read"></span>' : '') +
      (W.near && W.near.id === d.id ? W.near.passages.map(p => '<span class="map__near" style="left:' + at(p[0]) + ';width:' + at(p[1] - p[0]) + '" title="One of the passages closest in meaning to the project"></span>').join('') : '') +
      d.spans.map((s, i) => { const f = d.found[s[2]]; return '<button type="button" class="map__hit' + (pick == null || pick === s[2] ? ' on' : '') + '" data-hit="' + i + '" data-term="' + s[2] + '" style="left:' + at(s[0]) + ';height:' + Math.round(30 + 70 * f.weight / most) + '%" aria-label="' + esc(f.term) + ', open in the full text" title="' + esc(f.term) + '"></button>'; }).join('') +
      '</div><div class="map__ends"><span>Start of the resume</span><span>End</span></div></div>';
  }
  function docHTML(d) {
    const s = W.subject, total = d.found.reduce((sum, f) => sum + f.weight, 0) || 1, terms = d.found.length + d.missing.length;
    if (W.tab === 'full') {
      const e = d.education;
      return (d.found.length ? mapHTML(d, null) : '') + '<div class="fulltext">' + (e ? textHTML(d, 0, e[0]) + '<span class="edu" title="The education section the degree gate read">' + textHTML(d, e[0], e[1]) + '</span>' + textHTML(d, e[1], d.text.length) : textHTML(d, 0, d.text.length)) + '</div>';
    }
    const pick = Math.min(W.pick || 0, Math.max(d.found.length - 1, 0));
    const asks = terms ? '<p class="side__count"><b>' + d.found.length + ' of its ' + terms + ' terms</b> are in this resume</p><div class="chips">' +
        d.found.map((f, i) => '<button type="button" class="chip chip--hit" data-pick="' + i + '" data-term="' + i + '" aria-pressed="' + (i === pick) + '">' + esc(f.term) + '</button>').join('') +
        (d.missing.length ? '<span id="more-miss" class="chips chips--in" hidden>' + d.missing.map(t => '<span class="chip chip--miss">' + esc(t) + '</span>').join('') + '</span><button type="button" class="chip chip--more" data-more="more-miss">' + d.missing.length + ' not found</button>' : '') + '</div>'
      : '<p class="side__count">No known project term appears in this description.</p>';
    const has = d.found.length ? mapHTML(d, pick) +
      d.found.map((f, i) => {
        const span = d.spans.filter(x => x[2] === i)[0];
        return '<div class="ev" data-ev="' + i + '"' + (i === pick ? '' : ' hidden') + '><p class="ev__term"><b>' + esc(f.term) + '</b><span>' + Math.round(f.weight / total * 100) + '% of the exact-terms score · ' + f.times + '× here, in ' + many(f.in_resumes, 'resume') + ' overall</span></p>' +
          (span ? '<p class="ev__text">' + excerpt(d, span) + '</p>' : '<p class="ev__none">Matched after tool names were normalised.</p>') + '</div>';
      }).join('') : '<p class="side__count">None of the project’s terms. It ranked on meaning alone.</p>';
    return '<div class="sides"><section class="side"><h4>The project asks for</h4><p class="side__lead">' + esc((sentences(s.abstract)[0] || '').trim()) + '</p>' + asks + '</section>' +
      '<section class="side"><h4>This resume has</h4>' + has + '</section></div>';
  }
  function whyHTML(d, r) {
    const w = W.rank.weight, g = d.gate, c = W.rank.counts, total = d.found.length + d.missing.length, kept = isKept(W.id, d.id);
    W.pick = 0;
    const e = w * r.exact, m = (1 - w) * r.meaning, names = d.found.slice(0, 3).map(f => f.term), mine = d.yours ? findMine(d.id) : null;
    const part = (cls, mark, name, say, fig, facts, note) => '<li class="part ' + cls + '">' + mark + '<div class="part__txt"><b>' + name + '</b><p>' + say + '</p>' +
      (facts ? '<div class="part__more" hidden><dl class="facts">' + facts.map(f => '<div><dt>' + f[0] + '</dt><dd>' + f[1] + '</dd></div>').join('') + '</dl>' + (note ? '<p class="part__note">' + note + '</p>' : '') + '</div>' : '') + '</div><span class="part__fig">' + fig + '</span></li>';
    const pM = part('part--m' + (1 - w ? '' : ' part--off'), '<i class="sw sw--m"></i>', 'Meaning', !(1 - w) ? 'Not used at this mix' : r.meaning_rank ? '<b>' + ord(r.meaning_rank) + ' closest of ' + fmt(c.meaning) + '</b> to the project description, read as a whole' : 'Not compared',
      1 - w ? '+' + m.toFixed(2) : '', [['Cosine', r.cosine == null ? 'none' : r.cosine.toFixed(3)], ['Scaled within this project', r.meaning.toFixed(2)], ['Share of the mix', pct(1 - w)]], 'The whole resume is compared at once. The closest passages below show where the likeness is strongest; they are not how the score is made.');
    const pE = part('part--e' + (w ? '' : ' part--off'), '<i class="sw sw--e"></i>', 'Exact terms', !w ? 'Not used at this mix' : d.found.length ? '<b>' + d.found.length + ' of the project’s ' + total + ' terms</b> appear in it, led by ' + esc(andList(names)) + (r.exact_rank ? '. ' + ord(r.exact_rank) + ' of ' + fmt(c.exact) + ' on these alone' : '') : 'None of the project’s ' + total + ' terms appear in it',
      w ? '+' + e.toFixed(2) : '', [['BM25', r.bm25.toFixed(2)], ['Scaled within this project', r.exact.toFixed(2)], ['Share of the mix', pct(w)]]);
    const pG = part('part--gate', icon('check', 'part__ok'), 'Eligible', g.reason === 'PASS' ? 'States a computing degree in its ' + (g.scope === 'education_section' ? 'education section' : 'text') + ', so it passed the degree gate'
      : g.reason === 'PASS_DEGREE_UNKNOWN' ? 'States no degree. Resumes like this are included unless you leave them out' : 'Outside the degree gate at this setting', '', null);
    // For your own resume: the project's heaviest terms it lacks.
    const lack = d.yours && w && d.lacking && d.lacking.length ? part('part--lack', icon('plus', 'part__ok'), 'What would move it up', 'The project’s heaviest terms it lacks are ' + d.lacking.map(t => '<span class="chip chip--miss">' + esc(t) + '</span>').join(' ') + '. Where one is true of you, naming it would raise the exact-terms part.', '', null) : '';
    // The row just above in the list, or the one below the first, to set this resume beside.
    const shown = rows(), at = shown.map(x => x.id).indexOf(d.id), other = shown[at > 0 ? at - 1 : 1];
    const near = 1 - w ? '<section class="near" id="near"><h3><i class="sw sw--m"></i>Closest passages <small>read one at a time against the project</small></h3><div id="near-body"><i class="sk"></i><i class="sk" style="width:70%"></i></div></section>' : '';
    const who = d.yours ? 'Your resume' : esc(degreeLine({ degrees: g.degrees, fields: g.fields, reason: g.reason }));
    const sub = [d.yours ? esc(mine ? mine.name : '') + (mine ? ' · ' : '') + esc(degreeLine({ degrees: g.degrees, fields: g.fields, reason: g.reason })) : '', 'Chosen ' + (m >= e ? 'mostly on meaning' : 'mostly on exact terms'), r.grade == null ? '' : gradeMark(r.grade) + 'graded ' + (r.grade === 3 ? 'relevant' : r.grade === 1 ? 'partly relevant' : 'not relevant') + ' by hand'].filter(Boolean).join('<span class="sep">·</span>');
    return '<article class="why' + (d.yours ? ' why--you' : '') + '" id="pane-sheet" aria-label="Why this resume ranked where it did" tabindex="-1">' +
      '<header class="wh"><div class="wh__rank"><b>' + ord(r.rank) + '</b><span>of ' + fmt(c.pool) + '</span></div>' +
        '<div class="wh__id"><h2>' + who + '</h2><p>' + sub + '</p></div>' +
        '<div class="wh__acts">' + (other ? '<a class="btn btn--sm" id="s-vs" href="' + href(W.id, d.id) + '/vs/' + enc(other.id) + '">Compare with ' + ord(other.rank) + '</a>' : '') +
          (d.yours ? '' : '<button type="button" class="btn btn--sm" id="s-keep" data-keep="' + esc(d.id) + '" aria-pressed="' + kept + '">' + keepMark(kept) + (kept ? 'Kept' : 'Keep') + '</button>') +
          '<a class="iconbtn" href="' + href(W.id) + '" aria-label="Close resume" title="Close (Esc)">' + icon('x') + '</a></div></header>' +
      '<section class="score" id="band"><div class="score__head"><h3>Why it ranked ' + ord(r.rank) + '</h3><span class="score__total">Score <b class="num">' + r.score.toFixed(2) + '</b></span></div>' +
        '<div class="score__bar">' + bar(e, m) + '</div>' +
        '<ul class="parts">' + pG + (m >= e ? pM + pE : pE + pM) + lack + '</ul>' +
        '<p class="score__foot"><button type="button" class="link" data-nums aria-expanded="false">Show the numbers</button><span class="score__src" hidden>Resume <span class="pid">' + esc(d.id) + '</span>, ' + many(d.words, 'word') + (d.category ? ', filed under “' + esc(d.category) + '” in the source dataset' : '') + '</span></p></section>' +
      near +
      '<section class="evid"><div class="evid__head"><h3><i class="sw sw--e"></i>The project’s terms in the resume</h3>' + seg('tab', [['evidence', 'Matched terms'], ['full', 'Full text']], W.tab, 'Resume view') + '</div>' +
        '<div class="doc" id="s-doc">' + docHTML(d) + '</div></section></article>';
  }
  function showDetail(instant) {
    if (!W || !W.rank) return;
    const nextExtra = /^r-/.test(route.rid || '') ? route.rid : W.extra;
    if (nextExtra !== W.extra && /^r-/.test(route.rid || '')) { W.extra = nextExtra; rankRequest(route.rid).then(rank => { if (!W) return; W.rank = rank; drawYou(); drawList(false); showDetail(instant); }); return; }
    drawHead();
    if (route.cmp) showCompare(); else showResume(route.rid, instant);
  }
  function showResume(rid, instant) {
    const detail = $('detail'), id = W.id;
    const ranks = {}; rows().forEach(r => { ranks[r.id] = r; });
    if (rid && !ranks[rid]) {
      // Not in the list shown: ask for it with its true rank, or fall back to the project.
      if (W.asked === rid) { location.replace(href(id)); return; }
      W.asked = rid;
      rankRequest(rid).then(rank => {
        if (!W || W.id !== id) return;
        W.rank = rank; drawStrip(); drawYou(); drawList(false);
        if (rows().some(r => r.id === rid)) showResume(rid, instant); else location.replace(href(id));
      }, () => { if (W && W.id === id) location.replace(href(id)); });
      return;
    }
    if (!rid && W.rank.also) { W.rank.also = null; drawList(false); }
    W.rid = rid || null;
    $('proj').classList.toggle('proj--open', !!rid);
    $$($('rl'), '.row').forEach(el => { if (el.dataset.id === rid) el.setAttribute('data-on', ''); else el.removeAttribute('data-on'); });
    const lit = $('rl').querySelector('.row[data-on]'); if (lit) lit.scrollIntoView({ block: 'nearest' });
    const put = html => { detail.innerHTML = html; if (rid && !instant && $('pane-sheet')) $('pane-sheet').focus({ preventScroll: true }); if (rid && matchMedia('(max-width: 900px)').matches) detail.scrollIntoView({ block: 'start' }); };
    if (!rid) { put(briefHTML()); return; }
    const fetchOne = one => api('resume?id=' + enc(one) + '&subject=' + enc(id) + '&mode=' + S.prefs.mode);
    const vs = route.vs && route.vs !== rid && ranks[route.vs] ? route.vs : null;
    if (vs) {
      Promise.all([fetchOne(rid), fetchOne(vs)]).then(got => {
        if (!W || W.id !== id || W.rid !== rid || route.vs !== vs) return;
        put(vsHTML(got[0], ranks[rid], got[1], ranks[vs]));
      }).catch(e => { if (W && W.rid === rid) detail.innerHTML = failure(e); });
      return;
    }
    fetchOne(rid).then(d => {
      if (!W || W.id !== id || W.rid !== rid || route.vs) return;
      W.detail = d; W.near = null;
      put(whyHTML(d, ranks[rid]));
      if (W.rank.weight < 1) loadNear(d, ranks[rid]);
    }).catch(e => { if (W && W.rid === rid) detail.innerHTML = failure(e); });
  }
  // Run fn once the element is on the page.
  function whenThere(id, fn, tries) { if ($(id)) fn(); else if ((tries || 0) < 20) setTimeout(() => whenThere(id, fn, (tries || 0) + 1), 50); }
  function loadNear(d, r) {
    const id = W.id, rid = d.id;
    if (S.overview.encoder != null && S.overview.encoder < 0.95) {
      whenThere('near-body', () => { $('near-body').innerHTML = '<p class="near__note">Not shown on this computer: its processor encodes text differently from the stored vectors.</p>'; });
      return;
    }
    api('passages?id=' + enc(rid) + '&subject=' + enc(id)).then(got => {
      whenThere('near-body', () => {
        if (!W || W.id !== id || W.rid !== rid || !W.detail || W.detail.id !== rid) return;
        W.near = { id: rid, passages: got.passages };
        $('near-body').innerHTML = got.passages.length ? got.passages.map(p => {
          const end = Math.min(p[1], p[0] + 380);
          return '<div class="near__row"><span class="near__n num" title="Cosine of this passage and the project description">' + p[2].toFixed(2) + '</span><p>' + textHTML(d, p[0], end).replace(/\n+/g, ' ') + (end < p[1] ? ' …' : '') + '</p></div>';
        }).join('') + '<p class="near__note">The ' + got.passages.length + ' of its ' + got.pieces + ' passages most like the project description, each with its own cosine. The score itself compares the whole resume at once' + (r && r.cosine != null ? ' (cosine ' + r.cosine.toFixed(2) + ')' : '') + '.</p>'
          : '<p class="near__note">This resume is too short to cut into passages.</p>';
        if ($('s-doc') && W.tab !== 'full') $('s-doc').innerHTML = docHTML(d);
      });
    }, () => { whenThere('near-body', () => { $('near-body').innerHTML = '<p class="near__note">The closest passages could not be worked out.</p>'; }); });
  }

  /* ---------- two resumes side by side ---------- */
  function vsHTML(dA, rA, dB, rB) {
    if (rA.rank > rB.rank) { let hold = dA; dA = dB; dB = hold; hold = rA; rA = rB; rB = hold; }
    const w = W.rank.weight, c = W.rank.counts, open = W.rid;
    const eA = w * rA.exact, mA = (1 - w) * rA.meaning, eB = w * rB.exact, mB = (1 - w) * rB.meaning, de = eA - eB, dm = mA - mB;
    const termsOf = d => d.found.map(f => f.term), tA = termsOf(dA), tB = termsOf(dB);
    const both = tA.filter(t => tB.indexOf(t) >= 0);
    const only = (mine, theirs) => mine.filter(t => theirs.indexOf(t) < 0);
    const gap = x => Math.abs(x).toFixed(2);
    const say = 'The ' + ord(rA.rank) + ' is ahead by ' + (rA.score - rB.score).toFixed(3) + '. ' +
      (de >= 0 && dm >= 0 ? 'It leads on both parts: meaning by ' + gap(dm) + ' and exact terms by ' + gap(de) + '.'
        : dm > 0 ? 'It leads on meaning by ' + gap(dm) + ', which outweighs trailing on exact terms by ' + gap(de) + '.'
          : 'It leads on exact terms by ' + gap(de) + ', which outweighs trailing on meaning by ' + gap(dm) + '.');
    const chips = (list, cls) => list.length ? '<div class="chips">' + list.slice(0, 14).map(t => '<span class="chip' + cls + '">' + esc(t) + '</span>').join('') + (list.length > 14 ? '<span class="chip chip--more">+' + (list.length - 14) + '</span>' : '') + '</div>' : '<p class="vs__none">None</p>';
    const col = (d, r, e, m, mine) => '<section class="vs__col"><a class="vs__head" href="' + href(W.id, d.id) + '"><span class="vs__rank' + (d.yours ? ' vs__rank--you' : '') + '">' + r.rank + '</span><span class="vs__id"><b>' + (d.yours ? 'Your resume' : esc(degreeLine({ degrees: d.gate.degrees, fields: d.gate.fields, reason: d.gate.reason }))) + '</b>' +
        '<small>Score ' + r.score.toFixed(3) + (r.grade == null ? '' : ' · graded ' + r.grade + ' by hand') + '</small></span></a>' +
      '<div class="score__bar">' + bar(e, m) + '</div>' +
      '<dl class="facts facts--vs"><div><dt><i class="sw sw--m"></i>Meaning</dt><dd>+' + m.toFixed(2) + (r.meaning_rank ? ', ' + ord(r.meaning_rank) + ' closest of ' + fmt(c.meaning) : '') + '</dd></div>' +
      '<div><dt><i class="sw sw--e"></i>Exact terms</dt><dd>+' + e.toFixed(2) + ', ' + many(d.found.length, 'term') + (r.exact_rank ? ', ' + ord(r.exact_rank) + ' of ' + fmt(c.exact) : '') + '</dd></div></dl>' +
      '<h4>Terms only this one has</h4>' + chips(mine, ' chip--hit') + '</section>';
    return '<article class="why" id="pane-sheet" aria-label="Two resumes compared" tabindex="-1">' +
      '<header class="wh wh--plain"><div class="wh__id"><h2>Why ' + ord(rA.rank) + ' ranks above ' + ord(rB.rank) + '</h2><p>' + say + '</p></div>' +
      '<div class="wh__acts"><a class="iconbtn" href="' + href(W.id, open) + '" aria-label="Back to the resume" title="Back to the resume">' + icon('x') + '</a></div></header>' +
      '<div class="vs">' + col(dA, rA, eA, mA, only(tA, tB)) + col(dB, rB, eB, mB, only(tB, tA)) + '</div>' +
      '<section class="vs__both"><h4>Terms both have</h4>' + chips(both, '') + '</section></article>';
  }

  /* ---------- the three rankers on one project ---------- */
  function showCompare() {
    const id = W.id, mix = S.prefs.w === 0 || S.prefs.w === 1 ? 0.25 : S.prefs.w, n = 8;
    W.rid = null; $('proj').classList.add('proj--open');
    $$($('rl'), '.row').forEach(el => el.removeAttribute('data-on'));
    const get = w => api('rank?id=' + enc(id) + '&top=' + n + '&mode=' + S.prefs.mode + '&w=' + w + (W.extra ? '&extra=' + enc(W.extra) : ''));
    $('detail').innerHTML = '<div class="cmpwait"><i class="sk sk--title"></i><i class="sk"></i><i class="sk" style="width:60%"></i></div>';
    Promise.all([get(1), get(mix), get(0)]).then(got => {
      if (!W || W.id !== id || !route.cmp) return;
      $('detail').innerHTML = cmpHTML(got, n); drawLinks();
    }).catch(e => { if (W && W.id === id) $('detail').innerHTML = failure(e); });
  }
  function cmpHTML(got, n) {
    const names = ['Exact terms only', 'Blend ' + pct(got[1].weight) + ' / ' + pct(1 - got[1].weight), 'Meaning only'];
    return '<article class="why" id="pane-cmp"><header class="wh wh--plain"><div class="wh__id"><h2>Three rankers, one project</h2>' +
      '<p>The top ' + n + ' by exact terms alone, by the blend, and by meaning alone. A line joins the same resume from one list to the next.</p></div>' +
      '<div class="wh__acts"><a class="iconbtn" href="' + href(W.id) + '" aria-label="Close" title="Close">' + icon('x') + '</a></div></header>' +
      '<div class="cmp" id="cmp"><svg class="cmp__lines" id="cmp-lines" aria-hidden="true"></svg>' + got.map((r, i) => {
        const g = r.graded, all5 = SCORED[r.weight], mineIn = r.results.slice(0, 5).some(x => x.yours);
        const fig = g && g.ndcg5 != null ? '<b class="num">' + g.ndcg5.toFixed(2) + '</b> nDCG@5 on this project’s hand grades'
          : g && mineIn ? 'No nDCG@5: your resume is in its top 5 and has no hand grade'
          : g && g.ungraded ? 'No nDCG@5: ' + many(g.ungraded, 'resume') + ' in its top 5 ' + (g.ungraded === 1 ? 'has' : 'have') + ' no hand grade'
          : all5 != null && r.mode === 'allow_unknown' ? '<b class="num">' + all5.toFixed(2) + '</b> mean nDCG@5 over all projects' : '&nbsp;';
        return '<section class="cmp__col" data-col="' + i + '"><h3 class="cmp__name">' + (i === 0 ? '<i class="sw sw--e"></i>' : i === 2 ? '<i class="sw sw--m"></i>' : '<i class="sw sw--e"></i><i class="sw sw--m"></i>') + names[i] + '</h3>' +
          '<p class="cmp__fig">' + fig + '</p>' +
          '<ol class="cmp__list">' + r.results.map(x => '<li class="cmp__row' + (x.yours ? ' cmp__row--you' : '') + '" data-id="' + esc(x.id) + '"><a href="' + href(W.id, x.id) + '"><span class="cmp__rank">' + x.rank + '</span><span class="cmp__who">' + (x.yours ? 'Your resume' : esc(degreeLine(x))) + '</span>' + gradeMark(x.grade) + '</a></li>').join('') + '</ol></section>';
      }).join('') + '</div></article>';
  }
  // The lines between the three lists: one for each resume that is in two neighbouring lists.
  function drawLinks() {
    const box = $('cmp'), svgEl = $('cmp-lines'); if (!box || !svgEl) return;
    const frame = box.getBoundingClientRect(), cols = $$(box, '.cmp__col'); let out = '';
    for (let i = 0; i + 1 < cols.length; i++) {
      const right = {}; $$(cols[i + 1], '.cmp__row').forEach(el => { right[el.dataset.id] = el.getBoundingClientRect(); });
      $$(cols[i], '.cmp__row').forEach(el => {
        const a = el.getBoundingClientRect(), b = right[el.dataset.id]; if (!b) return;
        const x1 = a.right - frame.left, y1 = a.top + a.height / 2 - frame.top, x2 = b.left - frame.left, y2 = b.top + b.height / 2 - frame.top, mid = (x1 + x2) / 2;
        out += '<path data-id="' + esc(el.dataset.id) + '" d="M' + x1 + ' ' + y1 + ' C' + mid + ' ' + y1 + ' ' + mid + ' ' + y2 + ' ' + x2 + ' ' + y2 + '"/>';
      });
    }
    svgEl.setAttribute('viewBox', '0 0 ' + frame.width + ' ' + frame.height); svgEl.innerHTML = out;
  }
  function toggleKeep(rid) {
    if (!W || !W.rank) return;
    const id = W.id, r = rows().filter(x => x.id === rid)[0];
    if (!r || r.yours) return;
    const on = !isKept(id, rid);
    if (on) {
      S.kept[id] = S.kept[id] || { title: W.subject.title, items: {} };
      S.kept[id].items[rid] = { terms: (r.top_terms || []).map(t => t.term), rank: r.rank, score: r.score, exact: r.exact, meaning: r.meaning, w: W.rank.weight, mode: W.rank.mode, line: degreeLine(r), grade: r.grade };
    } else { delete S.kept[id].items[rid]; if (!Object.keys(S.kept[id].items).length) delete S.kept[id]; }
    store('rm.kept', S.kept);
    const row = $('rl').querySelector('.row[data-id="' + CSS.escape(rid) + '"]');
    if (row) {
      const b = row.querySelector('.keep'); b.setAttribute('aria-pressed', on); b.innerHTML = keepMark(on);
      row.classList.remove('kept-now'); if (on) { void row.offsetWidth; row.classList.add('kept-now'); }
    }
    const big = $('s-keep');
    if (big && big.dataset.keep === rid) { big.setAttribute('aria-pressed', on); big.innerHTML = keepMark(on) + (on ? 'Kept' : 'Keep'); }
    drawRail();
  }

  /* ---------- browsing every project (the way in for someone with nothing of their own yet) ---------- */
  function drawBrowse() {
    const b = S.browse, o = S.overview, act = activeId();
    const counts = {}; S.projects.forEach(p => { if (!p.yours && p.computational) p.signals.forEach(k => { counts[k] = (counts[k] || 0) + 1; }); });
    const stopped = S.projects.filter(p => !p.computational && !p.yours).length;
    if (!act && b.sort === 'rank') b.sort = 'institute';
    P().innerHTML = '<div class="browse"><header class="bh"><h1>All projects</h1>' +
      seg('scope', [['computational', 'Computational <span class="seg__n">' + fmt(o.computational) + '</span>'], ['stopped', 'Stopped at the gate <span class="seg__n">' + fmt(stopped) + '</span>']], b.scope, 'Which projects') + '</header>' +
      '<div class="bf"><label class="filter">' + icon('search') + '<input id="b-q" type="search" placeholder="Filter by title, department, institute or number" autocomplete="off" spellcheck="false" aria-label="Filter projects" value="' + esc(b.q) + '"></label>' +
        (act ? '<span class="bf__sort"><span class="bf__l">Order</span>' + seg('sort', [['institute', 'By institute'], ['rank', 'By your rank']], b.sort, 'Order projects') + '</span>' : '') + '</div>' +
      (b.scope === 'computational' ? '<div class="kindf" role="group" aria-label="Kind of computational work"><button type="button" class="kf" data-area="" aria-pressed="' + !b.area + '">All kinds</button>' +
        Object.keys(AREAS).sort((x, y) => (counts[y] || 0) - (counts[x] || 0)).map(k => '<button type="button" class="kf" data-area="' + k + '" aria-pressed="' + (b.area === k) + '">' + AREAS[k] + '<span class="kf__n">' + fmt(counts[k] || 0) + '</span></button>').join('') + '</div>' : '') +
      '<div id="b-list"></div></div>';
    drawBrowseList();
    if (act) ensureFit().then(f => { if (f && route.view === 'browse') drawBrowseList(); });
  }
  function browseRows() {
    const b = S.browse, toks = norm(b.q).split(' ').filter(Boolean);
    return S.projects.filter(p => {
      if (p.yours) return false;
      if (b.scope === 'stopped' ? p.computational : !p.computational) return false;
      if (b.area && b.scope === 'computational' && p.signals.indexOf(b.area) < 0) return false;
      return toks.every(t => p._h.indexOf(t) >= 0);
    });
  }
  function drawBrowseList() {
    const b = S.browse, list = browseRows(), fit = S.fit && activeId() && S.fit.key === fitKey(activeId()) ? S.fit : null;
    const ranks = fit && fit.ranks ? fit.ranks : null;
    const rowB = p => {
      const kept = S.kept[p.id] ? Object.keys(S.kept[p.id].items).length : 0, r = ranks ? ranks[p.id] : null;
      return '<li><a class="brow" href="' + href(p.id) + '"><span class="brow__t">' + esc(p.title) + '</span><span class="brow__d">' + esc(deptOf(p.dept)) + '</span>' +
        '<span class="brow__x">' + (kept ? '<span class="tag tag--kept">' + keepMark(true) + kept + ' kept</span>' : '') + (r ? yrTag(r) : '') + '</span></a></li>';
    };
    let html;
    if (!list.length) html = '<p class="bempty">No project matches. <button type="button" class="link" data-clear>Clear the filter</button></p>';
    else if (b.sort === 'rank' && ranks) {
      const ranked = list.filter(p => ranks[p.id]).sort((x, y) => ranks[x.id] - ranks[y.id] || x.title.localeCompare(y.title));
      html = '<p class="bcount">' + many(ranked.length, 'project') + ', where your resume would rank best first</p><ol class="bl">' + ranked.map(rowB).join('') + '</ol>';
    } else {
      const groups = {};
      list.forEach(p => { (groups[p.agency || 'Other'] = groups[p.agency || 'Other'] || []).push(p); });
      const keys = Object.keys(groups).sort((x, y) => groups[y].length - groups[x].length || x.localeCompare(y));
      html = '<p class="bcount">' + many(list.length, 'project') + ' from ' + many(keys.length, 'institute') + '</p>' +
        keys.map(k => '<section class="bg"><h2 class="bg__h"><span>' + esc(INST[k] || k) + '</span><small>' + esc(INST[k] ? k : '') + '</small><span class="bg__n">' + fmt(groups[k].length) + '</span></h2><ul class="bl">' +
          groups[k].sort((x, y) => x.title.localeCompare(y.title)).map(rowB).join('') + '</ul></section>').join('');
    }
    $('b-list').innerHTML = html;
  }

  /* ---------- the jump box: a project you have in mind, from anywhere ---------- */
  let J = null;   // { q, sel, items }
  function openJump(q) {
    if (!S.overview) return;
    J = { q: q || '', sel: 0, items: [], back: document.activeElement };
    const el = $('jump');
    el.hidden = false;
    el.innerHTML = '<div class="jump__scrim" data-jump-close></div><div class="jump__box" role="dialog" aria-modal="true" aria-label="Find a project">' +
      '<div class="jump__field">' + icon('search') + '<input id="j-q" type="text" role="combobox" aria-expanded="true" aria-controls="j-list" aria-autocomplete="list" autocomplete="off" spellcheck="false" placeholder="Find a project by title, number, department or institute"><kbd>Esc</kbd></div>' +
      '<div class="jump__list" id="j-list" role="listbox" aria-label="Projects"></div><div class="jump__foot" id="j-foot"></div></div>';
    $('j-q').value = J.q;
    drawJump();
    $('j-q').focus();
    ensureFit().then(() => { if (J) drawJump(); });
  }
  function closeJump() {
    if (!J) return;
    const back = J.back; J = null;
    $('jump').hidden = true; $('jump').innerHTML = '';
    if (back && back.focus && document.body.contains(back)) back.focus({ preventScroll: true });
  }
  function searchProjects(q) {
    const toks = norm(q).split(' ').filter(Boolean), qn = toks.join(' ');
    if (!toks.length) return [];
    const out = [];
    S.projects.forEach(p => {
      if (!toks.every(t => p._h.indexOf(t) >= 0)) return;
      const t = ' ' + p._t;
      let score = 0;
      if (p._t.indexOf(qn) === 0) score += 100; else if (t.indexOf(' ' + qn) >= 0) score += 60; else if (p._t.indexOf(qn) >= 0) score += 30;
      toks.forEach(k => { score += t.indexOf(' ' + k) >= 0 ? 10 : p._t.indexOf(k) >= 0 ? 4 : 0; });
      if (norm(p.id).indexOf(qn) === 0) score += 120;
      if (p.yours) score += 40;
      if (p.computational) score += 6;
      out.push([score, p]);
    });
    out.sort((a, b) => b[0] - a[0] || a[1].title.localeCompare(b[1].title));
    return out.map(x => x[1]);
  }
  function highlight(title, q) {
    const toks = norm(q).split(' ').filter(Boolean).sort((a, b) => b.length - a.length);
    if (!toks.length) return esc(title);
    const re = new RegExp('(' + toks.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'gi');
    return title.split(re).map((part, i) => i % 2 ? '<mark>' + esc(part) + '</mark>' : esc(part)).join('');
  }
  function drawJump() {
    if (!J) return;
    const q = J.q.trim(), fit = S.fit && activeId() && S.fit.key === fitKey(activeId()) ? S.fit : null, ranks = fit && fit.ranks ? fit.ranks : {};
    const groups = [];
    if (q) {
      const found = searchProjects(q);
      groups.push({ label: found.length ? 'Projects' : '', items: found.slice(0, 40) });
      J.total = found.length;
    } else {
      const yours = mineOf('project').map(m => S.byId[m.id]).filter(Boolean);
      const recent = S.recent.map(id => S.byId[id]).filter(p => p && !p.yours).slice(0, 5);
      const best = fit && fit.results ? fit.results.slice(0, 5).map(r => S.byId[r.id]).filter(Boolean) : [];
      const graded = (S.overview.graded || []).map(g => S.byId[g.id]).filter(Boolean);
      if (yours.length) groups.push({ label: 'Your projects', items: yours });
      if (recent.length) groups.push({ label: 'Recent', items: recent });
      if (best.length) groups.push({ label: 'Where your resume ranks best', items: best });
      groups.push({ label: 'Graded by hand', items: graded });
      J.total = null;
    }
    J.items = [];
    let html = '';
    groups.forEach(g => {
      if (!g.items.length) return;
      html += (g.label ? '<p class="jg">' + g.label + '</p>' : '');
      g.items.forEach(p => {
        const i = J.items.length; J.items.push(p);
        const right = p.yours ? '<span class="youtag youtag--sm">Yours</span>' : ranks[p.id] ? yrTag(ranks[p.id]) : !p.computational ? '<span class="jo__stop">Stopped at the gate</span>' : '';
        html += '<a class="jo" role="option" id="jo-' + i + '" href="' + href(p.id) + '" aria-selected="' + (i === J.sel) + '" data-jo="' + i + '"><span class="jo__body"><span class="jo__t">' + highlight(p.title, q) + '</span>' +
          '<span class="jo__m">' + (p.yours ? 'Your project' : [instLabel(p.agency), deptOf(p.dept), p.id].filter(Boolean).map(esc).join(' · ')) + '</span></span>' + right + '<span class="jo__go" aria-hidden="true">' + icon('enter') + '</span></a>';
      });
    });
    if (!J.items.length) html = '<p class="jempty">No project matches “' + esc(q) + '”. Try fewer words, a department, or a project number.</p>';
    J.sel = Math.min(J.sel, Math.max(0, J.items.length - 1));
    $('j-list').innerHTML = html;
    $('j-q').setAttribute('aria-activedescendant', J.items.length ? 'jo-' + J.sel : '');
    $('j-foot').innerHTML = '<span>' + (J.total != null ? many(J.total, 'project') + ' match' + (J.total === 1 ? 'es' : '') : fmt(S.projects.filter(p => !p.yours).length) + ' projects') + '</span><a href="#/projects" data-jump-close>Browse all projects' + icon('arrow') + '</a>';
  }
  function moveJump(step) {
    if (!J || !J.items.length) return;
    J.sel = (J.sel + step + J.items.length) % J.items.length;
    $$($('j-list'), '.jo').forEach((el, i) => el.setAttribute('aria-selected', i === J.sel));
    const on = $('jo-' + J.sel); if (on) on.scrollIntoView({ block: 'nearest' });
    $('j-q').setAttribute('aria-activedescendant', 'jo-' + J.sel);
  }

  /* ---------- shortlist ---------- */
  function drawShort() {
    const ids = Object.keys(S.kept), n = keptCount();
    let html = '<div class="short"><header class="sh"><h1>Shortlist</h1>' + (n ? '<button type="button" class="btn" id="copy">' + icon('copy') + 'Copy as text</button>' : '') + '</header>';
    if (!n) html += '<div class="empty">' + keepMark(false) + '<h2>Nothing kept yet</h2><p>Press Keep on a resume, or K while it is open, and it is listed here under its project.</p></div>';
    ids.forEach(id => {
      const items = S.kept[id].items, rids = Object.keys(items).sort((a, b) => items[a].rank - items[b].rank);
      html += '<section class="ss"><h2><a href="' + href(id) + '">' + esc(S.kept[id].title) + '</a></h2><ol class="sl">' +
        rids.map(rid => {
          const k = items[rid];
          return '<li class="srow"><a class="srow__a" href="' + href(id, rid) + '"><span class="row__rank">' + k.rank + '</span><span class="srow__body"><b>' + esc(k.line) + gradeMark(k.grade) + '</b><small>' + esc((k.terms || []).join(' · ')) + '</small></span>' +
            '<span class="row__score">' + bar(k.w * k.exact, (1 - k.w) * k.meaning) + '<span class="num">' + k.score.toFixed(2) + '</span></span></a>' +
            '<button type="button" class="iconbtn" data-drop="' + esc(id) + '|' + esc(rid) + '" aria-label="Remove from shortlist" title="Remove">' + icon('x') + '</button></li>';
        }).join('') + '</ol></section>';
    });
    P().innerHTML = html + '</div>';
  }
  function copyShort() {
    const lines = [];
    Object.keys(S.kept).forEach(id => {
      lines.push(S.kept[id].title + (/^m-/.test(id) ? '' : ' (' + id + ')'));
      const items = S.kept[id].items;
      Object.keys(items).sort((a, b) => items[a].rank - items[b].rank).forEach(rid => { lines.push('  rank ' + items[rid].rank + '\tresume ' + rid + '\tscore ' + items[rid].score.toFixed(3) + '\t' + items[rid].line); });
      lines.push('');
    });
    const done = () => { const b = $('copy'); if (b) { b.innerHTML = icon('check') + 'Copied'; setTimeout(() => { if ($('copy')) $('copy').innerHTML = icon('copy') + 'Copy as text'; }, 1600); } };
    navigator.clipboard.writeText(lines.join('\n')).then(done, () => { $('copy').textContent = 'Copy is blocked in this browser'; });
  }

  /* ---------- how it ranks ---------- */
  function drawHow() {
    const o = S.overview, rs = o.reasons, pass = rs.PASS || 0, none = rs.RESUME_NO_DEGREE_FOUND || 0, other = rs.RESUME_NO_STEM_DEGREE || 0;
    const meter = (parts, total) => '<span class="meter">' + parts.map(p => '<i class="' + p[1] + '" style="width:' + (p[0] / total * 100).toFixed(2) + '%"></i>').join('') + '</span>';
    const step = (n, name, ask, text, file, fig, cls) => '<li class="hs' + (cls ? ' ' + cls : '') + '"><span class="hs__n">' + n + '</span><div class="hs__body"><h2>' + name + '</h2><p class="hs__ask">' + ask + '</p><p>' + text + '</p><p class="hs__file">' + file + '</p></div><div class="hs__fig">' + fig + '</div></li>';
    const first = S.byId['5U24TR004111-04'] || S.projects.filter(p => p.computational && !p.yours)[0];
    P().innerHTML = '<div class="how"><header class="hh"><h1>How it ranks</h1><p>A project is the query and the resumes are the documents. Five steps turn one into a ranked list of the other.</p></header>' +
      '<ol class="hsteps">' +
      step(1, 'Project gate', 'Does the description name computational work?', 'Reads the title, abstract and terms for nine kinds of computational work. A project that names none is stopped here, and nothing is ranked for it.', 'src/HardLayer/ProjectGate.py',
        meter([[o.computational, 'on']], o.projects) + '<p><b>' + fmt(o.computational) + '</b> of ' + fmt(o.projects) + ' projects pass</p>') +
      step(2, 'Degree gate', 'Does the resume state a computing degree?', 'Looks in each resume’s education section for a degree paired with a computing field. Resumes that state a different degree are left out. Those with no degree stated are included unless you leave them out.', 'src/HardLayer/ResumeGate.py',
        meter([[pass, 'on'], [none, 'half']], o.resumes) + '<p><b>' + fmt(pass) + '</b> state a computing degree, <b>' + fmt(none) + '</b> state none, <b>' + fmt(other) + '</b> state another</p>') +
      step(3, '<i class="sw sw--e"></i>Exact terms', 'Which of the project’s terms does the resume contain?', 'Finds the project’s terms written whole in each resume and scores them with BM25, so a rare term counts for more than a common one.', 'src/Search/BM25RetrievalModel.py, src/Indexing/',
        meter([[o.index.terms, 'e']], o.index.vocabulary) + '<p><b>' + fmt(o.index.terms) + '</b> of ' + fmt(o.index.vocabulary) + ' project terms appear in some resume</p>', 'hs--e') +
      step(4, '<i class="sw sw--m"></i>Meaning', 'How close is the whole resume to the description?', 'Turns the description and each whole resume into a list of 768 numbers with a language model (' + esc(o.model) + '), then measures how closely the two point the same way.', 'src/Search/EmbeddingRetrievalModel.py',
        '<p><b>' + fmt(o.vectors.resumes) + '</b> resume vectors and <b>' + fmt(o.vectors.projects) + '</b> project vectors</p>', 'hs--m') +
      step(5, 'Blend', 'Mix the two scores and sort.', 'Scales each score from 0 to 1 within the project, then mixes the two. The default is the mix that scored best below.', 'src/Search/HybridRetrievalModel.py',
        '<span class="bar bar--lg"><i class="bar__e" style="width:25%"></i><i class="bar__m" style="width:75%"></i></span><p><b>25%</b> exact terms, <b>75%</b> meaning</p>') +
      '</ol>' +
      '<section class="eval" id="eval"><h2>Does it rank well?</h2><p class="eval__say">Mean nDCG@5 over the ' + fmt(o.computational) + ' projects that pass the gate, for each way of ranking. Higher is better; 1 would put the best five resumes first for every project.</p>' +
        '<div class="bars">' + NDCG.map((b, i) => '<div class="nbar"' + (i === 3 ? ' data-best' : '') + '><span class="nbar__name">' + b[0] + '</span><span class="nbar__track" role="img" aria-label="' + b[1] + '"><span class="nbar__fill" style="width:' + (b[1] * 100) + '%"><i class="bar__e" style="width:' + (b[2] * 100) + '%"></i><i class="bar__m" style="width:' + ((1 - b[2]) * 100) + '%"></i></span></span><span class="num">' + b[1].toFixed(2) + '</span><span class="nbar__d">' + (i === 3 ? 'Best' : '') + '</span></div>').join('') +
        '<div class="nbar nbar--axis"><span></span><span class="nbar__axis"><i>0</i><i>0.5</i><i>1</i></span><span></span><span></span></div></div>' +
        '<details class="fine"><summary>How this was measured, and what it does not show</summary><ul class="prose">' +
        '<li>Mean nDCG@5 across the 1,116 projects that pass the gate. 63,312 project and resume pairs were graded 3, 1 or 0 by an AI judge that could not see which method had ranked them.</li>' +
        '<li>Three people also graded three projects. They agreed with each other only moderately (ordinal Krippendorff’s alpha 0.45) and with the AI judge less (0.34), so the AI grades are not yet shown to be reliable.</li>' +
        '<li>The mix was chosen and scored on the same projects, so 25 / 75 being best is a first look, not a proven result.</li>' +
        '<li>The resumes are general job seekers from a public dataset. Few were written for research work, so even a top match can be a loose fit.</li>' +
        '<li>A pasted description is matched on project terms found word for word in it. NIH projects carry terms assigned by NIH, which is a richer signal.</li></ul></details>' +
        (first ? '<p class="eval__go"><a class="btn" href="' + href(first.id) + '">Try the mixes on ' + esc(first.title.split(':')[0]) + '</a></p>' : '') + '</section></div>';
  }

  /* ---------- events ---------- */
  // A step's setting, open in place under it.
  function closePop(focusBack) {
    const open = document.querySelector('.pop:not([hidden])'); if (!open) return;
    open.hidden = true;
    const b = document.querySelector('[data-pop="' + open.id.slice(4) + '"]');
    if (b) { b.setAttribute('aria-expanded', 'false'); if (focusBack) b.focus(); }
  }
  function togglePop(b) {
    const p = $('pop-' + b.dataset.pop), opening = p.hidden;
    closePop(false);
    if (!opening) return;
    p.hidden = false; b.setAttribute('aria-expanded', 'true');
    const on = p.querySelector('[aria-checked="true"]'); if (on) on.focus();
  }
  document.addEventListener('click', e => {
    const inPop = e.target.closest('.pop, [data-pop]');
    if (!inPop) closePop(false);
    const t = e.target.closest('[data-pop],[data-jump],[data-jump-close],[data-jo],[data-choose],[data-unfile],[data-remove],[data-readd],[data-forget],[data-activate],[data-more],[data-nums],[data-pick],[data-fittext],[data-area],[data-clear],[data-keep],[data-eg],[data-drop],[data-hit],[data-retry],[data-include],#a-go,#copy,[data-seg] > button');
    if (!t) return;
    if (t.dataset.pop) { togglePop(t); return; }
    if (t.dataset.jump !== undefined) { openJump(''); return; }
    if (t.dataset.jumpClose !== undefined) { if (t.tagName !== 'A') e.preventDefault(); closeJump(); return; }
    if (t.dataset.jo !== undefined) { closeJump(); return; }
    if (t.dataset.choose) { S.chooseKind = t.dataset.choose; $('file').value = ''; $('file').click(); return; }
    if (t.dataset.unfile !== undefined) { const d = S.draft[route.kind]; if (d.file && !d.error) { $('a-text').value = ''; d.text = ''; } d.file = null; d.error = ''; drawFilebar(); reading(true); return; }
    if (t.dataset.remove) { t.disabled = true; removeItem(t.dataset.remove); return; }
    if (t.dataset.readd !== undefined) { t.disabled = true; readd(t.dataset.readd ? [t.dataset.readd] : lostItems().map(m => m.id)); return; }
    if (t.dataset.forget !== undefined) { S.mine = S.mine.filter(m => isHeld(m.id)); saveMine(); if (S.active && !isHeld(S.active)) { S.active = null; store('rm.active', null); } route = { view: null }; render(); return; }
    if (t.dataset.activate) { activate(t.dataset.activate); return; }
    if (t.dataset.include !== undefined) { S.prefs.mode = 'allow_unknown'; savePrefs(); rerank(); return; }
    if (t.dataset.more) { const box = $(t.dataset.more); if (box) { box.hidden = false; box.classList.add('fresh'); } t.remove(); return; }
    if (t.dataset.nums !== undefined) {
      const open = t.getAttribute('aria-expanded') !== 'true'; t.setAttribute('aria-expanded', open); t.textContent = open ? 'Hide the numbers' : 'Show the numbers';
      $$($('band'), '.part__more,.score__src').forEach(m => { m.hidden = !open; }); return;
    }
    if (t.dataset.pick) { W.pick = +t.dataset.pick; const doc = $('s-doc'); $$(doc, '.ev').forEach(r => { r.hidden = r.dataset.ev !== t.dataset.pick; }); $$(doc, '[data-pick]').forEach(b => b.setAttribute('aria-pressed', b === t)); $$(doc, '.map__hit').forEach(h => h.classList.toggle('on', h.dataset.term === t.dataset.pick)); return; }
    if (t.dataset.fittext !== undefined) { showFitText(t); return; }
    if (t.matches('[data-seg] > button')) {
      const group = t.parentNode, name = group.dataset.seg, value = t.dataset.v;
      if (group.closest('.pop')) closePop(true);
      if (t.getAttribute('aria-checked') === 'true') return;
      $$(group, 'button').forEach(b => b.setAttribute('aria-checked', b === t));
      if (name === 'kind') { location.hash = '#/add/' + value; return; }
      if (name === 'scope') { S.browse.scope = value; S.browse.area = ''; drawBrowse(); return; }
      if (name === 'sort') { S.browse.sort = value; drawBrowseList(); return; }
      if (name === 'tab') { W.tab = value; $('s-doc').innerHTML = docHTML(W.detail); return; }
      if (name === 'ptop') { S.prefs.ptop = Number(value); savePrefs(); loadPlaced(); return; }
      S.prefs[name] = name === 'mode' ? value : Number(value); savePrefs(); rerank();
      return;
    }
    if (t.dataset.area !== undefined) { S.browse.area = t.dataset.area; $$(document, '.kf').forEach(b => b.setAttribute('aria-pressed', b === t)); drawBrowseList(); return; }
    if (t.dataset.clear !== undefined) { S.browse.q = ''; S.browse.area = ''; drawBrowse(); return; }
    if (t.dataset.keep) { toggleKeep(t.dataset.keep); return; }
    if (t.dataset.eg) { const egs = route.kind === 'resume' ? RESUMES : EXAMPLES; $('a-text').value = egs[t.dataset.eg][2]; S.draft[route.kind].text = $('a-text').value; S.draft[route.kind].file = null; S.draft[route.kind].error = ''; drawFilebar(); $$(document, '.eg').forEach(b => b.setAttribute('aria-pressed', b === t)); reading(true); return; }
    if (t.id === 'a-go') { addItem(); return; }
    if (t.id === 'copy') { copyShort(); return; }
    if (t.dataset.drop) { const p = t.dataset.drop.split('|'); delete S.kept[p[0]].items[p[1]]; if (!Object.keys(S.kept[p[0]].items).length) delete S.kept[p[0]]; store('rm.kept', S.kept); drawShort(); drawRail(); return; }
    if (t.dataset.hit) {
      // A mark on the map opens the full text at that place.
      if (W.tab !== 'full') { W.tab = 'full'; $$($('pane-sheet'), '[data-seg="tab"] button').forEach(b => b.setAttribute('aria-checked', b.dataset.v === 'full')); $('s-doc').innerHTML = docHTML(W.detail); }
      const hit = $('s-doc').querySelector('mark[data-s="' + t.dataset.hit + '"]'); if (hit) { hit.scrollIntoView({ block: 'center', behavior: 'smooth' }); hit.classList.remove('flash'); void hit.offsetWidth; hit.classList.add('flash'); }
      return;
    }
    if (t.dataset.retry !== undefined) { route = { view: null }; render(); }
  });
  document.addEventListener('input', e => {
    if (e.target.id === 'b-q') { S.browse.q = e.target.value; drawBrowseList(); }
    if (e.target.id === 'a-text') { S.draft[route.kind].text = e.target.value; if ($('a-go')) $('a-go').disabled = !e.target.value.trim(); $$(document, '.eg').forEach(b => b.removeAttribute('aria-pressed')); reading(); }
    if (e.target.id === 'j-q') { J.q = e.target.value; J.sel = 0; drawJump(); $('j-list').scrollTop = 0; }
  });
  document.addEventListener('change', e => {
    if (e.target.id === 'file' && e.target.files && e.target.files[0]) takeFile(e.target.files[0], S.chooseKind);
  });
  document.addEventListener('keydown', e => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;
    if (J) {
      if (e.key === 'Escape') { e.preventDefault(); closeJump(); return; }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); moveJump(e.key === 'ArrowDown' ? 1 : -1); return; }
      if (e.key === 'Enter' && J.items.length) { e.preventDefault(); const p = J.items[J.sel]; closeJump(); location.hash = href(p.id); return; }
      if (e.key === 'Tab') { e.preventDefault(); $('j-q').focus(); }
      return;
    }
    if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey)) { e.preventDefault(); openJump(''); return; }
    if (document.querySelector('.pop:not([hidden])')) {
      if (e.key === 'Escape') { e.preventDefault(); closePop(true); return; }
      // In an open setting, the arrows move between its choices and Enter takes one.
      if (e.target.closest && e.target.closest('.pop') && /^Arrow(Up|Down)$/.test(e.key)) {
        const buttons = $$(e.target.closest('.pop'), '[role="radio"]'), i = (buttons.indexOf(e.target) + (e.key === 'ArrowDown' ? 1 : buttons.length - 1)) % buttons.length;
        buttons[i].focus(); e.preventDefault(); return;
      }
      if (e.target.closest && e.target.closest('.pop')) return;
    }
    if (e.target.matches && e.target.matches('.seg button') && /^Arrow(Left|Right)$/.test(e.key)) {
      const buttons = $$(e.target.parentNode, 'button'), i = (buttons.indexOf(e.target) + (e.key === 'ArrowRight' ? 1 : buttons.length - 1)) % buttons.length;
      buttons[i].focus(); buttons[i].click(); e.preventDefault(); return;
    }
    if (route.view !== 'project' || !W || !W.rank || typing || e.metaKey || e.ctrlKey || e.altKey) return;
    const list = rows(), at = list.map(r => r.id).indexOf(W.rid);
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && list.length) { const to = e.key === 'ArrowDown' ? Math.min(list.length - 1, at + 1) : Math.max(0, at - 1); location.hash = href(W.id, list[at < 0 ? 0 : to].id); e.preventDefault(); }
    else if ((e.key === 'k' || e.key === 'K') && W.rid) toggleKeep(W.rid);
    else if (e.key === 'Escape' && (W.rid || route.cmp)) location.hash = href(W.id);
  });
  document.addEventListener('mouseover', e => {
    // In the three lists, pointing at a resume picks it out in all of them.
    const cmp = $('cmp');
    if (cmp) { const row = e.target.closest ? e.target.closest('.cmp__row') : null, lit = row ? row.dataset.id : null; cmp.toggleAttribute('data-lit', !!lit); $$(cmp, '.cmp__row, path').forEach(el => el.classList.toggle('on', lit !== null && el.dataset.id === lit)); }
    const map = $('map'); if (!map) return;
    const over = e.target.closest ? e.target.closest('[data-term]') : null, term = over ? over.dataset.term : null;
    $$(map, '.map__hit').forEach(h => h.classList.toggle('dim', term !== null && h.dataset.term !== term));
  });
  // A file dragged anywhere over the page: drop it on one half to add it as a resume, on the other as a project.
  let dragDepth = 0;
  const hasFiles = e => e.dataTransfer && Array.from(e.dataTransfer.types || []).indexOf('Files') >= 0;
  function showVeil() {
    const v = $('veil'); if (!v.hidden) return;
    v.hidden = false;
    v.innerHTML = '<div class="veil__half" data-veil="resume">' + icon('user') + '<b>Drop to add it as a resume</b><span>and see where it would rank in every project’s list</span></div><div class="veil__half" data-veil="project">' + icon('doc') + '<b>Drop to add it as a project description</b><span>and rank the resumes for it</span></div>';
  }
  function hideVeil() { dragDepth = 0; $('veil').hidden = true; $('veil').innerHTML = ''; }
  window.addEventListener('dragenter', e => { if (!hasFiles(e) || !S.overview) return; e.preventDefault(); dragDepth++; showVeil(); });
  window.addEventListener('dragover', e => {
    if (!hasFiles(e)) return; e.preventDefault();
    const half = e.target.closest && e.target.closest('[data-veil]');
    $$($('veil'), '.veil__half').forEach(h => h.classList.toggle('on', h === half));
  });
  window.addEventListener('dragleave', () => { dragDepth = Math.max(0, dragDepth - 1); if (!dragDepth) hideVeil(); });
  window.addEventListener('drop', e => {
    if (!hasFiles(e)) return; e.preventDefault();
    const half = e.target.closest && e.target.closest('[data-veil]'), kind = half ? half.dataset.veil : route.view === 'add' ? route.kind : 'resume';
    hideVeil();
    const f = e.dataTransfer.files && e.dataTransfer.files[0];
    if (f) takeFile(f, kind);
  });
  window.addEventListener('hashchange', render);
  window.addEventListener('resize', () => drawLinks());
  // Coming back to the tab: has the server been restarted since, and lost what this browser added?
  window.addEventListener('focus', () => {
    if (!S.overview || !S.mine.length) return;
    checkMine().then(changed => { if (!changed) return; drawRail(); drawBanner(); if (route.view === 'home') drawHome(); });
  });

  /* ---------- start ---------- */
  function boot() {
    $('main').innerHTML = '<div id="banner"></div><div id="page"></div>';
    $('rail').innerHTML = '<span class="brand"><span class="brand__mark" aria-hidden="true"><i></i><i></i></span>Resume Matcher</span>';
    P().innerHTML = '<div class="boot"><h1>Resume Matcher</h1><p class="meta">Loading the resumes and projects.</p><i class="sk"></i><i class="sk"></i><i class="sk" style="width:60%"></i></div>';
    const wait = () => {
      api('status').then(s => {
        if (!s.ready) { setTimeout(wait, 400); return; }
        return Promise.all([api('overview'), api('projects'), checkMine()]).then(got => {
          S.overview = got[0]; setProjects(got[1]);
          route = { view: null }; render();
          ensureFit();
        });
      }).catch(e => { P().innerHTML = '<div class="boot"><h1>Resume Matcher</h1>' + failure(e) + '<p class="meta">Start it from the project folder with <span class="pid">python -B -m app.server</span>, then reload this page.</p></div>'; });
    };
    wait();
  }
  boot();
})();
