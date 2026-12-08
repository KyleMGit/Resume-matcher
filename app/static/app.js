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
  // A hand grade is a small circle, full, half or empty, so it cannot be read as a rank or a count.
  const GRADE = { 3: 'relevant', 1: 'partly relevant', 0: 'not relevant' };
  const gradeMark = g => g == null ? '' : '<span class="gr gr--' + g + '" role="img" aria-label="Graded ' + GRADE[g] + ' by hand" title="Graded ' + GRADE[g] + ' by hand"></span>';
  const keepMark = on => '<svg class="i bm' + (on ? ' bm--on' : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + G.kept + '</svg>';
  const P = () => $('page');
  // Where your resume would rank, as a plain figure; a top-five place is marked in your colour.
  const yrTag = (rank, year) => '<span class="yr' + (rank <= 5 ? ' yr--top' : '') + '" title="Where your resume would rank' + (year ? ', fiscal ' + year : '') + '">' + ord(rank) + (year ? '<small>' + year + '</small>' : '') + '</span>';
  // NIH lists a grant once per fiscal year, and supplements apart: 5U24TR004111-04 and -05 are one grant, two years.
  // A grant is its institute and serial number: a two-phase award keeps the serial when its activity code changes
  // (5U01MH136020-02, then 4UF1MH136020-03), so that is one grant too.
  const NIH = /^\d([A-Z0-9]{3})([A-Z]{2}\d{6})-\d{2}(?:A\d)?(S\w+)?$/;
  const grantKey = id => { const m = NIH.exec(id); return m ? m[2] : id; };
  const awardOf = id => { const m = NIH.exec(id); return m ? m[1] + m[2] : id; };
  const activityOf = id => { const m = NIH.exec(id); return m ? m[1] : ''; };
  const isSupp = id => { const m = NIH.exec(id); return !!(m && m[3]); };
  // Where a grant's listings differ in activity code, each year is named with its code: "2025 U01", "2026 UF1".
  const phased = items => new Set(items.map(p => activityOf(p.id))).size > 1;
  const byYear = (a, b) => (a.year || 0) - (b.year || 0) || (isSupp(a.id) ? 1 : 0) - (isSupp(b.id) ? 1 : 0) || a.id.localeCompare(b.id);
  // The listing a grant opens on: the hand-graded one, else the latest year's own listing.
  const mainOf = items => items.filter(p => S.gradedIds[p.id])[0] || items.filter(p => !isSupp(p.id) && p.computational).pop() || items.filter(p => !isSupp(p.id)).pop() || items[items.length - 1];
  // A list of listings folded into one row per grant, in the order the first of each came.
  function fold(list) {
    const by = {}, out = [];
    list.forEach(p => { const k = p.yours ? p.id : grantKey(p.id); if (!by[k]) { by[k] = { key: k, items: [] }; out.push(by[k]); } by[k].items.push(p); });
    out.forEach(g => { g.items.sort(byYear); g.main = mainOf(g.items); });
    return out;
  }
  // "2025 · 2026", "2025 U01 · 2026 UF1", "2026 · 2026 supplement" or "2025 · 12 supplements".
  function yearsOf(items) {
    const code = phased(items);
    const own = items.filter(p => !isSupp(p.id) && p.year).map(p => p.year + (code ? ' ' + activityOf(p.id) : '')), n = items.length - own.length;
    return own.join(' · ') + (n ? (own.length ? ' · ' : '') + (n === 1 ? (items.filter(p => isSupp(p.id))[0].year || '') + ' supplement' : many(n, 'supplement')) : '');
  }
  // A grant's best place for your resume among its listings: { rank, id, year }.
  function bestOf(items, ranks) {
    let best = null;
    items.forEach(p => { const r = ranks && ranks[p.id]; if (r && (!best || r < best.rank)) best = { rank: r, id: p.id, year: p.year }; });
    return best;
  }
  const yearLabel = p => (p.year || '') + (isSupp(p.id) ? ' supplement' : '') + (!p.yours && S.grants && phased(twins(p.id)) ? ' ' + activityOf(p.id) : '');
  // Titles sort on their words: "(2/2) Randomized…" and "2025 Pittsburgh…" go under R and P.
  const sortKey = t => norm(t).replace(/^(\d+ \d+ |\d{4} )+/, '');

  function api(path, body) {
    const options = body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {};
    return fetch('/api/' + path, options).then(reply => reply.json().then(data => {
      if (reply.status === 401 && data.signin) { location.href = '/login'; throw new Error('Sign in first.'); }
      if (!reply.ok) { const e = new Error(data.error || 'The request failed.'); e.missing = data.missing; e.loading = data.loading; throw e; }
      return data;
    }), () => { throw new Error('The server did not answer. Check that it is still running, then reload the page.'); });
  }
  const failure = (e, retry) => '<div class="note note--err" role="alert">' + icon('alert') + '<div><b>That did not work.</b> ' + esc(e.message) + '</div>' + (retry ? '<button type="button" class="btn btn--sm" data-retry>Try again</button>' : '') + '</div>';

  // What the degree gate read, whole: every level and every field. The gate stores them apart,
  // so two degrees are named as two ("Master's and bachelor's degrees in …"), never paired up.
  function degreeLine(r) {
    if (r.degrees && r.degrees.length) {
      const levels = ['doctorate', 'masters', 'bachelors', 'associates'].filter(k => r.degrees.indexOf(k) >= 0);
      const fields = (r.fields || []).map(f => f.replace(/_/g, ' '));
      const named = levels.length > 1 ? andList(levels.map((k, i) => i ? DEGREE[k].toLowerCase().replace(' degree', '') : DEGREE[k].replace(' degree', ''))) + ' degrees' : DEGREE[levels[0]] || 'Degree';
      return named + (fields.length ? ' in ' + andList(fields) : '');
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
    browse: { q: '', scope: 'computational', area: '', sort: (store('rm.prefs') || {}).sort || 'institute', scroll: 0 },
    grants: {},                            // grant number -> every listing of it, by fiscal year
    gradedIds: {},                         // listings with hand grades
    removed: store('rm.removed') || [],    // ids this browser removed, so a stale address can say so
    list: null,                            // the last list a project was opened from: { label, back, ids }, for stepping through it
    found: {},                             // the finder's description matches, by query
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
    S.byId = {}; S.grants = {}; S.gradedIds = {}; S._grantTotal = null;
    ((S.overview && S.overview.graded) || []).forEach(g => { S.gradedIds[g.id] = true; });
    S.projects.forEach(p => {
      if (p.yours && headLine(p.id)) p.title = headLine(p.id);
      S.byId[p.id] = p;
      p._t = norm(p.title);
      p._k = sortKey(p.title);
      p._h = norm([p.title, p.dept, p.agency, INST[p.agency] || '', p.id, p.year].join(' '));
      if (!p.yours) (S.grants[grantKey(p.id)] = S.grants[grantKey(p.id)] || []).push(p);
    });
    Object.keys(S.grants).forEach(k => S.grants[k].sort(byYear));
    // Two titles belong to two NIH awards with different serial numbers (the CTSI's UL1 then UM1); those rows carry the award number.
    const byTitle = {}; S.sharedTitle = {};
    Object.keys(S.grants).forEach(k => { const t = S.grants[k][0]._t; byTitle[t] = (byTitle[t] || 0) + 1; if (byTitle[t] > 1) S.sharedTitle[t] = true; });
  }
  // Every listing of the grant a listing belongs to, by fiscal year.
  const twins = id => S.grants[grantKey(id)] || (S.byId[id] ? [S.byId[id]] : []);
  const awardNo = p => S.sharedTitle && S.sharedTitle[p._t] ? awardOf(p.id) : '';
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
    // One entry per grant: opening another fiscal year of it replaces the first.
    S.recent = [id].concat(S.recent.filter(x => grantKey(x) !== grantKey(id))).slice(0, 8);
    store('rm.recent', S.recent);
  }
  // Your resume's places, each grant counted once at its better year.
  function grantCounts(ranks) {
    const c = { first: 0, top5: 0, top20: 0, top100: 0, listed: 0, best: null, rows: [] };
    Object.keys(S.grants).forEach(k => {
      const b = bestOf(S.grants[k], ranks); if (!b) return;
      c.listed++; c.rows.push(b);
      if (b.rank === 1) c.first++;
      if (b.rank <= 5) c.top5++;
      if (b.rank <= 20) c.top20++;
      if (b.rank <= 100) c.top100++;
      if (!c.best || b.rank < c.best.rank) c.best = b;
    });
    return c;
  }
  // Grants by where the resume ranks; ties go strongest score first (scores come with its best 50).
  function byPlace(rows, fit) {
    const score = {}; ((fit && fit.results) || []).forEach(p => { score[p.id] = p.score; });
    return rows.slice().sort((a, b) => a.rank - b.rank || (score[b.id] || 0) - (score[a.id] || 0) || (S.byId[a.id].title > S.byId[b.id].title ? 1 : -1));
  }
  // "First in 4 projects, top 5 in 33 and top 20 in 120", or the best place when there is no top five.
  function placesLine(c) {
    if (!c.top5) return 'Its best place is ' + ord(c.best.rank) + (c.top20 ? '; top 20 in ' + many(c.top20, 'project') : '');
    return (c.first ? 'First in ' + many(c.first, 'project') + ', top 5 in ' + fmt(c.top5) : 'Top 5 in ' + many(c.top5, 'project')) + ' and top 20 in ' + fmt(c.top20);
  }

  /* ---------- the rail: what is yours, recent projects, the way in ---------- */
  function drawRail() {
    const v = route.view, o = S.overview;
    const resumes = mineOf('resume'), projects = mineOf('project'), act = activeId();
    const item = m => {
      const lost = S.held && !S.held[m.id], resume = m.kind === 'resume', on = resume && m.id === act;
      const here = (resume && v === 'placed' && route.id === m.id) || (!resume && v === 'project' && route.id === m.id);
      const title = resume ? m.name : (S.byId[m.id] ? S.byId[m.id].title : m.name);
      // One line that stays put: what the resume states, or what kind of thing it is.
      const sub = lost ? 'Gone after a server restart' : resume ? (resumeLabel(m) || 'Resume') : S.byId[m.id] && !S.byId[m.id].computational ? 'Project, stopped at the gate' : 'Your project';
      const mark = '<span class="yi__mark' + (on ? ' yi__mark--on' : '') + '"' + (on ? ' title="Shown in every project’s list"' : '') + '>' + icon(resume ? 'user' : 'doc') + '</span>';
      return lost ? '<div class="yi yi--lost">' + mark + '<span class="yi__body"><b>' + esc(title) + '</b><small>' + sub + '</small></span></div>'
        : '<a class="yi' + (on ? ' yi--on' : '') + '" href="' + (resume ? '#/r/' + enc(m.id) : href(m.id)) + '"' + (here ? ' aria-current="page"' : '') + '>' + mark + '<span class="yi__body"><b>' + esc(title) + '</b><small>' + esc(sub) + '</small></span></a>';
    };
    const recent = S.recent.filter(id => S.byId[id] && !S.byId[id].yours).slice(0, 5);
    const n = keptCount();
    const link = (to, label, here, extra) => '<a class="rl-link" href="' + to + '"' + (here ? ' aria-current="page"' : '') + '>' + label + (extra || '') + '</a>';
    // A recent project with more than one fiscal year says which one was open.
    const recentLabel = id => esc(S.byId[id].title) + (twins(id).length > 1 ? '<small>' + esc(yearLabel(S.byId[id])) + '</small>' : '');
    $('rail').innerHTML =
      '<a class="brand" href="#/"><span class="brand__mark" aria-hidden="true"><i></i><i></i></span>Resume Matcher</a>' +
      '<button type="button" class="find" data-jump title="Find a project (press /)"><span class="find__l">' + icon('search') + 'Find a project</span></button>' +
      '<a class="addb" href="#/add/' + (resumes.length ? 'project' : 'resume') + '" data-drop-kind="resume">' + icon('upload') + '<span>Add a resume or project</span></a>' +
      '<nav class="rnav" aria-label="Pages">' +
        link('#/', 'Yours', v === 'home' && S.mine.length, S.mine.length ? '<span class="count">' + S.mine.length + '</span>' : '').replace('rl-link"', 'rl-link rl-link--yours"') +
        link('#/projects', 'All projects', v === 'browse') +
        link('#/shortlist', 'Shortlist', v === 'short', n ? '<span class="count" id="badge">' + n + '</span>' : '') +
        link('#/how', 'How it ranks', v === 'how') + '</nav>' +
      '<nav class="rgroup" aria-label="Yours"><h2 class="rgroup__h"><a href="#/"' + (v === 'home' && S.mine.length ? ' aria-current="page"' : '') + '>Yours</a></h2>' +
        (S.mine.length ? resumes.concat(projects).map(item).join('') : '<p class="rgroup__none">Nothing added yet</p>') + '</nav>' +
      (recent.length ? '<nav class="rgroup" aria-label="Recent projects"><h2 class="rgroup__h">Recent</h2>' + recent.map(id => '<a class="ri" href="' + href(id) + '"' + (v === 'project' && grantKey(route.id || '') === grantKey(id) ? ' aria-current="page"' : '') + '>' + recentLabel(id) + '</a>').join('') + '</nav>' : '') +
      (o && o.hosted ? '<div class="rfoot"><p class="rfoot__note">Private course demo. Resume text is scrubbed, not anonymous: do not copy or share it.</p><form method="post" action="/logout"><button type="submit" class="rl-link rl-link--btn">Sign out</button></form></div>' : '');
  }
  function drawBanner() {
    const gone = lostItems();
    const again = gone.filter(m => m.text);
    $('banner').innerHTML = gone.length ? '<div class="banner" role="status">' + icon('alert') + '<p><b>The server was restarted and no longer holds ' + (gone.length === 1 ? 'your ' + (gone[0].kind === 'resume' ? 'resume' : 'project') + ' “' + esc(gone[0].name) + '”' : many(gone.length, 'of your items', 'of your items')) + '.</b> ' +
      (gone.length === 1 ? 'It is not in any list until it is added again.' : 'They are not in any list until they are added again.') + '</p>' +
      // Its buttons are plain: the band already stands out, and the page keeps its one ink action.
      (again.length ? '<button type="button" class="btn btn--sm" data-readd>' + icon('redo') + 'Add ' + (gone.length === 1 ? 'it' : 'them') + ' again</button>' : '') +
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
    const o = S.overview, by = S.byId, n = grantTotal();
    const graded = (o.graded || []).filter(g => by[g.id]);
    P().innerHTML = '<div class="home">' +
      '<header class="home__head"><h1>Where would your resume rank in Pitt’s research projects?</h1>' +
      '<p>Add a resume to see its place in each of ' + fmt(n) + ' computational NIH projects at Pitt, ranked against the ' + fmt(o.resumes) + ' resumes on file. Or add a project description to see which resumes fit it.</p></header>' +
      '<section class="bring" data-drop-kind="resume" aria-label="Add your own">' +
        '<div class="bring__acts"><button type="button" class="btn btn--ink btn--lg" data-choose="resume">' + icon('upload') + 'Choose a resume</button>' +
          '<button type="button" class="btn btn--lg" data-choose="project">Choose a project description</button>' +
          '<a class="link" href="#/add/resume">or paste text</a></div>' +
        '<p class="bring__fine">' + fileKinds() + ', or drop the file anywhere on this page. It is read on this server, never sent elsewhere, and you can remove it.</p>' +
      '</section>' +
      '<section class="home__more"><h2>Or look around first</h2>' +
        '<p class="home__say">Every project already has its resumes ranked, so nothing needs adding to see how it works. People graded the top resumes by hand for these three, so you can check the ranking against them:</p>' +
        (graded.length ? '<ul class="starts">' + graded.map(g => { const p = by[g.id]; return '<li><a class="start" href="' + href(g.id) + '"><b>' + esc(p.title) + '</b><small>' + esc([instLabel(p.agency), 'fiscal ' + p.year, twins(p.id).length > 1 ? 'also listed for ' + twins(p.id).filter(x => x.id !== p.id).map(yearLabel).join(', ') : ''].filter(Boolean).join(' · ')) + '</small></a></li>'; }).join('') + '</ul>' : '') +
        '<p class="home__links"><a class="more" href="#/projects">Browse all ' + fmt(n) + ' projects' + icon('arrow') + '</a><span>or press <kbd>/</kbd> to search them by title, topic or grant number</span></p>' +
      '</section></div>';
  }
  // The kinds of file this server reads.
  const fileKinds = () => S.overview && S.overview.pdf ? 'A .pdf, .docx or .txt file' : 'A .docx or .txt file';
  // How many computational projects there are, each grant once however many fiscal years NIH lists it for.
  function grantTotal() {
    if (S._grantTotal == null) S._grantTotal = Object.keys(S.grants).filter(k => S.grants[k].some(p => p.computational)).length;
    return S._grantTotal;
  }
  function drawDesk() {
    const resumes = mineOf('resume'), projects = mineOf('project'), act = activeId();
    const fit = S.fit && act && S.fit.key === fitKey(act) ? S.fit : null;
    const lostNote = '<p class="mi__lost">Gone after a server restart</p>';
    const counted = fit && fit.counts && fit.ranks ? grantCounts(fit.ranks) : null;
    const rrow = m => {
      const held = isHeld(m.id), on = m.id === act, label = resumeLabel(m);
      return '<li class="mi' + (held ? '' : ' mi--lost') + (on ? ' mi--on' : '') + '"><div class="mi__body">' +
        '<div class="mi__top">' + (held ? '<a class="mi__name" href="#/r/' + enc(m.id) + '">' + esc(m.name) + '</a>' : '<span class="mi__name">' + esc(m.name) + '</span>') +
          '<span class="mi__acts">' + (held ? (on ? '<span class="mi__state">Shown in every project’s list</span>' : '<button type="button" class="btn btn--sm" data-activate="' + esc(m.id) + '">Show it in project lists</button>') : (m.text ? '<button type="button" class="btn btn--sm" data-readd="' + esc(m.id) + '">' + icon('redo') + 'Add again</button>' : '')) +
          '<button type="button" class="btn btn--sm btn--quiet" data-remove="' + esc(m.id) + '" aria-label="Remove ' + esc(m.name) + '">Remove</button></span></div>' +
        (held ? '<p class="mi__sub">' + esc(label) + ' · ' + many(S.held[m.id].words, 'word') + '</p>' : lostNote) +
        (on && counted && counted.best ? '<p class="mi__fit">' + placesLine(counted) + ', of ' + fmt(counted.listed) + ' projects. <a class="link" href="#/r/' + enc(m.id) + '">See its place in every list</a></p>'
          : on && held && fit && !fit.counts ? '<p class="mi__fit">Not ranked for any project: ' + esc(gateSays(fit.reading.reasons[fit.mode]).toLowerCase()) + '</p>' : '') +
        '</div></li>';
    };
    const prow = m => {
      const held = isHeld(m.id), p = S.byId[m.id];
      return '<li class="mi' + (held ? '' : ' mi--lost') + '"><div class="mi__body">' +
        '<div class="mi__top">' + (held && p ? '<a class="mi__name" href="' + href(m.id) + '">' + esc(p.title) + '</a>' : '<span class="mi__name">' + esc(m.name) + '</span>') +
          '<span class="mi__acts">' + (!held && m.text ? '<button type="button" class="btn btn--sm" data-readd="' + esc(m.id) + '">' + icon('redo') + 'Add again</button>' : '') +
          '<button type="button" class="btn btn--sm btn--quiet" data-remove="' + esc(m.id) + '" aria-label="Remove ' + esc(m.name) + '">Remove</button></span></div>' +
        (held && p ? '<p class="mi__sub">' + esc(m.source || m.name) + ' · ' + (p.computational ? 'names ' + andList((p.signals || []).map(k => AREAS[k].toLowerCase())) : 'stopped at the project gate, nothing ranked') + '</p>' : lostNote) +
        '</div></li>';
    };
    // Beside the lists: where the resume shown in project lists ranks best, one row per project.
    const am = act ? findMine(act) : null;
    const best = counted ? byPlace(counted.rows, fit).slice(0, 8) : [];
    const side = am && best.length ? '<aside class="dside"><h2>Where ' + esc(am.name) + ' ranks best</h2><ol class="glist">' + best.map(b => grantRow(b, act)).join('') + '</ol>' +
        '<a class="more" href="#/projects" data-sort-rank>All projects by its rank' + icon('arrow') + '</a></aside>'
      : am && !fit ? '<aside class="dside"><h2>Where ' + esc(am.name) + ' ranks best</h2><i class="sk"></i><i class="sk"></i><i class="sk" style="width:60%"></i></aside>' : '';
    P().innerHTML = '<div class="desk' + (side ? ' desk--two' : '') + '">' +
      '<header class="desk__head"><h1>Yours</h1><div class="desk__add"><button type="button" class="btn btn--ink" data-choose="resume">' + icon('upload') + 'Add a resume</button><button type="button" class="btn" data-choose="project">Add a project</button><a class="link" href="#/add/resume">or paste text</a></div></header>' +
      '<div class="desk__main"><section class="dsec"><h2>Resumes</h2>' + (resumes.length ? '<ul class="mlist">' + resumes.slice().reverse().map(rrow).join('') + '</ul>' : '<p class="dsec__none">None yet. <a class="link" href="#/add/resume">Add a resume</a> to see where it would rank in every project’s list.</p>') + '</section>' +
      '<section class="dsec"><h2>Projects</h2>' + (projects.length ? '<ul class="mlist">' + projects.slice().reverse().map(prow).join('') + '</ul>' : '<p class="dsec__none">None yet. <a class="link" href="#/add/project">Add a project description</a> to rank the resumes for it.</p>') + '</section></div>' +
      side + '</div>';
    if (act && !fit) ensureFit().then(f => { if (f && route.view === 'home') drawDesk(); });
  }
  // One project in a list of your places: its best rank for your resume, and every fiscal year it is listed for.
  function grantRow(b, rid) {
    const p = S.byId[b.id], all = twins(b.id), ranks = S.fit && S.fit.ranks ? S.fit.ranks : {};
    const years = all.length > 1 ? all.map(x => yearLabel(x) + (ranks[x.id] ? ' ' + ord(ranks[x.id]) : '')).join(' · ') : 'fiscal ' + p.year;
    return '<li><a class="grow" href="' + href(b.id, rid) + '"><span class="grow__rank' + (b.rank <= 5 ? ' grow__rank--top' : '') + '">' + ord(b.rank) + '</span>' +
      '<span class="grow__body"><b>' + esc(p.title) + '</b><small>' + esc([instLabel(p.agency), years, awardNo(p)].filter(Boolean).join(' · ')) + '</small></span></a></li>';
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
    // The word count is given once, under "What gets read", where the gates count it.
    $('filebar').innerHTML = f ? '<span class="filebar__f">' + icon('doc') + '<span><b>' + esc(f.name) + '</b><small>' + (f.reading ? 'Reading the file' : d.error ? 'Not read' : (f.kind === 'docx' ? 'Word document' : f.kind === 'pdf' ? 'PDF' : 'Text file') + ', its text below') + '</small></span></span>' +
        '<span class="filebar__acts"><button type="button" class="btn btn--sm" data-choose="' + kind + '">Choose another file</button><button type="button" class="btn btn--sm btn--quiet" data-unfile>Clear</button></span>' +
        (d.error ? '<p class="filebar__err" role="alert">' + esc(d.error) + '</p>' : '')
      : '<button type="button" class="btn btn--ink" data-choose="' + kind + '">' + icon('upload') + 'Choose a file</button><span class="filebar__hint">' + fileKinds() + ', or drop it on this page</span>';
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
        row('Length', empty ? dash : many(got.words, 'word') + (got.removed ? ', ' + many(got.removed, 'contact detail') + ' removed' : ''));
    } else {
      // Your resume, when one is shown in project lists and passes, is ranked for this project too.
      const act = activeId(), mineIn = act && S.held[act] && S.held[act].passes[mode], pool = S.overview.pools[mode];
      rows = row('Project gate', empty ? dash : got.computational ? '<b class="ok">' + icon('check') + 'Passes</b> ' + (mineIn ? 'It will rank ' + fmt(pool + 1) + ' resumes: the ' + fmt(pool) + ' on file that pass the degree gate, and yours.' : 'It will rank the ' + fmt(pool) + ' resumes on file that pass the degree gate.') : '<b class="stop">' + icon('x') + 'Stopped</b> Name the methods, tools or data the work involves.', empty || got.computational ? '' : 'rd--stop') +
        row('Kinds of work', empty || !got.signals.length ? dash : got.signals.map(k => '<span title="Found in: ' + esc((got.evidence[k] || []).join(', ')) + '">' + AREAS[k] + '</span>').join('<span class="sep">·</span>')) +
        row('<i class="sw sw--e"></i>Exact terms', empty ? dash : got.terms.length ? '<button type="button" class="link" data-more="more-read">' + many(got.terms.length, 'known term') + '</button><span id="more-read" class="chips" hidden>' + got.terms.map(t => '<span class="chip' + (got.usable.indexOf(t) < 0 ? ' chip--miss" title="In no resume' : '') + '">' + esc(t) + '</span>').join('') + '</span>' : 'None. It would be ranked on meaning alone.');
    }
    const blocked = !empty && (res ? !got.passes[mode] : !got.computational);
    $('a-read').innerHTML = '<h2>What gets read</h2><dl class="rds">' + rows + '</dl>' +
      '<div class="add__go"><button type="button" class="btn btn--ink btn--lg" id="a-go"' + (empty ? ' disabled' : '') + '>' + (res ? 'Add and place it' : 'Add and rank resumes') + '</button>' +
      '<p class="add__fine">' + (blocked ? (res ? 'It can still be added; it will not be ranked for any project at this setting.' : 'It can still be added; nothing will be ranked for it.') + ' ' : '') +
        (res ? 'Emails, phone numbers and street addresses are removed before it is read; names are not. ' : '') + 'The server holds it until it restarts. This browser keeps a copy of the text so it can be added again after a restart; Remove deletes both.</p><div id="a-fail"></div></div>';
  }
  // A pasted item is named by its first line when that reads as a name or title.
  function firstLine(text, kind) {
    const line = (text.split('\n').map(l => l.trim()).filter(Boolean)[0] || '').replace(/\s+/g, ' ');
    return line.length >= 4 && line.length <= 60 && !/[.!?;,]$/.test(line) ? line : kind === 'resume' ? 'Pasted resume' : 'Pasted project';
  }
  function addItem() {
    const kind = route.kind, text = $('a-text').value, button = $('a-go'), d = S.draft[kind];
    const egText = (kind === 'resume' ? RESUMES : EXAMPLES).filter(e => e[2] === text)[0];
    const name = d.file && !d.error && !d.file.reading ? d.file.name : egText ? egText[0] + (kind === 'resume' ? ' (example)' : '') : firstLine(text, kind);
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
    const wasActive = S.active === id;
    const gone = () => {
      S.mine = S.mine.filter(x => x.id !== id); saveMine();
      S.removed = [id].concat(S.removed.filter(x => x !== id)).slice(0, 40); store('rm.removed', S.removed);
      if (S.active === id) { const next = mineOf('resume').filter(x => isHeld(x.id)).pop(); S.active = next ? next.id : null; store('rm.active', S.active); S.fit = null; }
      if (S.held) delete S.held[id];
      if (m.text) toast('Removed “' + esc(m.name) + '”.', 'Undo', () => undoRemove(m, wasActive));
    };
    return api(m.kind === 'resume' ? 'resume-remove' : 'match-remove', { id: id }).catch(() => {}).then(() => { gone(); return api('projects'); }).then(rows => setProjects(rows), () => {}).then(() => {
      if ((route.view === 'placed' || route.view === 'project') && route.id === id) location.hash = '#/';
      else if (route.view === 'project' && W && W.extra === id) { W = null; route = { view: null }; render(); }
      else { drawRail(); drawBanner(); if (route.view === 'home') drawHome(); }
    });
  }
  // A short note at the foot of the page, with one action; it goes after a few seconds.
  let toastTimer = 0, toastDo = null;
  function toast(html, action, fn) {
    const el = $('toast'); clearTimeout(toastTimer); toastDo = fn || null;
    el.innerHTML = '<p>' + html + '</p>' + (action ? '<button type="button" class="btn btn--sm" data-toast>' + action + '</button>' : '');
    el.hidden = false;
    toastTimer = setTimeout(() => { el.hidden = true; toastDo = null; }, 9000);
  }
  // Removing is undone by adding the same text again; the server numbers a text by its content, so the address comes back too.
  function undoRemove(m, wasActive) {
    return api(m.kind === 'resume' ? 'resume-add' : 'match', { text: m.text }).then(r => {
      S.mine = S.mine.concat([Object.assign({}, m, { id: r.id })]); saveMine();
      S.removed = S.removed.filter(x => x !== m.id); store('rm.removed', S.removed);
      if (wasActive || (m.kind === 'resume' && !activeId())) { S.active = r.id; store('rm.active', r.id); S.fit = null; }
      return checkMine().then(() => api('projects')).then(rows => {
        setProjects(rows); toast('“' + esc(m.name) + '” is back.');
        route = { view: null }; render(); ensureFit();
      });
    }).catch(e => toast('It could not be added again: ' + esc(e.message)));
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
    $('plh').innerHTML = '<div class="plh__main"><h1 id="pl-name">' + esc(m ? m.name : 'Your resume') + '</h1>' + (m ? '<button type="button" class="link plh__rename" data-rename="' + esc(id) + '">Rename</button>' : '') +
      '<p class="meta">' + esc(degreeLine({ degrees: g.degrees, fields: g.fields, reason: g.reasons[f.mode] })) + ' · ' + many(g.words, 'word') + (g.removed ? ' · ' + many(g.removed, 'contact detail') + ' removed' : '') + '</p></div>' +
      '<div class="plh__acts">' + (act ? '<span class="mi__state">Shown in every project’s list</span>' : '<button type="button" class="btn" data-activate="' + esc(id) + '">Show it in project lists</button>') +
      (m ? '<button type="button" class="btn btn--quiet" data-remove="' + esc(id) + '">Remove</button>' : '') + '</div>';
  }
  // The two settings, as the same menus the project page opens from its steps.
  const caret = '<svg class="i st__caret" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  function pop(name, label, options, value, foot) {
    return '<div class="pop" id="pop-' + name + '" role="dialog" aria-label="' + esc(label) + '" hidden><p class="pop__h">' + label + '</p>' +
      '<div class="pop__opts" role="radiogroup" aria-label="' + esc(label) + '" data-seg="' + name + '">' + options.map(o => '<button type="button" role="radio" aria-checked="' + (String(o[0]) === String(value)) + '" data-v="' + o[0] + '"><span class="pop__dot" aria-hidden="true"></span><span class="pop__name">' + o[1] + '</span><span class="pop__fig">' + o[2] + '</span></button>').join('') + '</div>' +
      (foot ? '<p class="pop__foot">' + foot + '</p>' : '') + '</div>';
  }
  const mixName = w => w === 1 ? 'Exact terms only' : w === 0 ? 'Meaning only' : pct(w) + ' exact, ' + pct(1 - w) + ' meaning';
  // The degree setting's menu; a choice's count includes your resume when it passes at that setting.
  function modePop(value, extraPasses) {
    const pools = S.overview.pools, n = k => fmt(pools[k] + (extraPasses && extraPasses[k] ? 1 : 0)) + ' pass';
    return pop('mode', 'Resumes that state no degree', [['allow_unknown', 'Include them', n('allow_unknown')], ['strict', 'Leave them out', n('strict')]], value,
      'Resumes that state a degree outside computing are always left out.' + (extraPasses ? ' The counts include yours.' : ''));
  }
  function mixPop(value) {
    const best = Math.max.apply(null, MIXES.map(m => SCORED[m[0]]));
    return pop('w', 'Score mix, exact terms to meaning', MIXES.map(m => [m[0], mixName(m[0]), SCORED[m[0]].toFixed(2) + (SCORED[m[0]] === best ? ' <b>best</b>' : '')]), value,
      'Mean nDCG@5 over every project: how near the top each mix puts the resumes graded relevant.');
  }
  function settingsHTML(extraPasses) {
    return '<div class="sets"><span class="sets__item"><span class="sets__l">Resumes with no degree stated</span><span class="sets__pop"><button type="button" class="st__btn" data-pop="mode" aria-expanded="false" aria-controls="pop-mode">' + (S.prefs.mode === 'strict' ? 'Left out' : 'Included') + caret + '</button>' + modePop(S.prefs.mode, extraPasses) + '</span></span>' +
      '<span class="sets__item"><span class="sets__l">Score mix</span><span class="sets__pop"><button type="button" class="st__btn" data-pop="w" aria-expanded="false" aria-controls="pop-w">' + mixName(S.prefs.w) + caret + '</button>' + mixPop(S.prefs.w) + '</span></span></div>';
  }
  function loadPlaced() {
    const id = route.id;
    api('fit?id=' + enc(id) + '&top=50&mode=' + S.prefs.mode + '&w=' + S.prefs.w + '&all=1').then(f => {
      if (route.view !== 'placed' || route.id !== id) return;
      lastFit = f;
      if (id === activeId()) { S.fit = Object.assign(f, { key: fitKey(id) }); drawRail(); }
      drawPlacedHead();
      const g = f.reading, c = f.counts, w = f.weight, pass = g.passes[f.mode];
      $('pl-set').innerHTML = settingsHTML(g.passes);
      if (!pass) {
        $('pl-body').innerHTML = '<div class="note note--stop">' + icon('x') + '<div><b>It was not ranked for any project.</b> ' + gateSays(g.reasons[f.mode]) + ' Resumes like this are left out before anything is scored.</div>' +
          (f.mode === 'strict' && g.passes.allow_unknown ? '<button type="button" class="btn btn--sm" data-include>Include resumes with no degree stated</button>' : '') + '</div>' + readHTML(f);
        return;
      }
      // Each project once, at the fiscal year where it ranks better.
      const top = S.prefs.ptop || 10, k = grantCounts(f.ranks), detail = {};
      f.results.forEach(p => { detail[p.id] = p; });
      const rows = byPlace(k.rows, f).slice(0, top);
      S.list = { label: 'Where ' + ((findMine(id) || {}).name || 'your resume') + ' ranks best', back: '#/r/' + enc(id), ids: rows.map(b => grantKey(b.id)), hrefs: rows.map(b => href(b.id, id)) };
      $('pl-body').innerHTML =
        '<section class="tally" aria-label="Where it would rank">' +
          '<p class="tally__say"><b>' + placesLine(k) + '</b>, of the ' + fmt(k.listed) + ' computational projects.</p>' +
          '<p class="tally__of">In each project’s list it is one of ' + fmt(c.pool) + ' resumes: the ' + fmt(c.pool - 1) + ' on file that pass the degree gate, and yours. Open any project and it is there, marked as yours. A grant NIH lists for two fiscal years is counted once, at the year where it ranks better.</p>' +
          bandsHTML(k) +
        '</section>' +
        '<section class="pls"><div class="pls__head"><h2>Where it ranks best <small>each rank out of ' + fmt(c.pool) + '</small></h2>' + seg('ptop', [[10, '10'], [20, '20'], [50, '50']], top, 'Projects shown') + '</div>' +
        '<ol class="plist">' + rows.map(b => {
          const p = S.byId[b.id], d = detail[b.id], all = twins(b.id);
          const years = all.length > 1 ? all.map(x => yearLabel(x) + (f.ranks[x.id] ? ' ' + ord(f.ranks[x.id]) : '')).join(' · ') : 'fiscal ' + p.year;
          const sub = [instLabel(p.agency), years, awardNo(p)].filter(Boolean).join(' · ');
          return '<li><a class="prow" href="' + href(b.id, f.id) + '"><span class="prow__rank' + (b.rank <= 5 ? ' prow__rank--top' : '') + '">' + ord(b.rank) + '</span>' +
            '<span class="prow__body"><b>' + esc(p.title) + '</b><small>' + esc(sub) + '</small>' + (d ? '<small class="prow__terms">' + (d.top_terms && d.top_terms.length ? 'Shares ' + many(d.found, 'of its terms', 'of its terms') + ', led by ' + esc(d.top_terms.join(', ')) : 'Shares none of its terms; placed on meaning') + '</small>' : '') + '</span>' +
            '<span class="prow__score">' + (d ? bar(w * d.exact, (1 - w) * d.meaning) + '<span class="num">' + d.score.toFixed(2) + '</span>' : '') + '</span></a></li>';
        }).join('') + '</ol></section>' + readHTML(f);
    }).catch(e => {
      if (route.view !== 'placed' || route.id !== id) return;
      const removed = S.removed.indexOf(id) >= 0;
      $('plh').innerHTML = e.missing ? '<div class="plh__main"><h1>' + esc((findMine(id) || {}).name || (removed ? 'Resume removed' : 'Resume not found')) + '</h1><p class="meta">' + (removed ? 'You removed this resume. <a class="link" href="#/">Back to yours</a>' : 'The server no longer holds this resume; it was restarted since it was added.') + '</p></div>' +
        (findMine(id) && findMine(id).text ? '<div class="plh__acts"><button type="button" class="btn btn--ink" data-readd="' + esc(id) + '">' + icon('redo') + 'Add it again</button></div>' : '') : failure(e, true);
      if (e.missing) checkMine().then(() => { drawRail(); drawBanner(); });
    });
  }
  // How many projects put it at each depth of the list, as one bar read left to right.
  function bandsHTML(k) {
    const n = k.listed || 1, bands = [[k.first, '1st', 'b1'], [k.top5 - k.first, '2nd to 5th', 'b2'], [k.top20 - k.top5, '6th to 20th', 'b3'], [k.top100 - k.top20, '21st to 100th', 'b4'], [k.listed - k.top100, 'Below 100th', 'b5']];
    return '<figure class="bands"><div class="bands__bar" role="img" aria-label="' + esc(bands.map(b => b[1] + ': ' + b[0]).join(', ')) + '">' +
      bands.map(b => b[0] ? '<i class="' + b[2] + '" style="flex-grow:' + b[0] + '"></i>' : '').join('') + '</div>' +
      '<figcaption>' + bands.map(b => '<span class="bands__k"><i class="' + b[2] + '"></i>' + b[1] + ' <b class="num">' + fmt(b[0]) + '</b></span>').join('') + '</figcaption></figure>';
  }
  function readHTML(f) {
    const g = f.reading;
    return '<details class="fine"><summary>What was read from it</summary><ul class="prose">' +
      '<li>' + (g.degrees.length ? esc(degreeLine({ degrees: g.degrees, fields: g.fields })) + ', read in its ' + (g.scope === 'education_section' ? 'education section' : 'text') + '.' : 'No degree was found in it.') + '</li>' +
      '<li>' + many(g.terms, 'known project term') + ' in ' + many(g.words, 'word') + '.</li>' +
      '<li>' + (g.removed ? many(g.removed, 'contact detail') + ' removed before anything else.' : 'No email address, phone number or street address was found to remove.') + ' Names are not removed.</li></ul>' +
      '<p><button type="button" class="btn btn--sm" data-fittext="' + esc(f.id) + '">Show the text as it was read</button></p><div id="fit-text"></div></details>';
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
      '<div class="pbar" id="pbar" aria-hidden="true" hidden></div>' +
      '<header class="ph" id="ph"><i class="sk sk--title"></i><i class="sk" style="width:40%"></i></header>' +
      '<div class="strip" id="strip"></div>' +
      '<div class="pgrid" id="pgrid"><section class="listcol" id="listcol" aria-label="Ranked resumes">' +
        '<div class="lh"><h2>Ranked resumes</h2>' + seg('top', [[5, '5'], [10, '10'], [20, '20']], S.prefs.top, 'Resumes shown') + '</div>' +
        '<div id="you"></div><div id="grades"></div><ol class="rl" id="rl"></ol></section>' +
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
          const removed = S.removed.indexOf(id) >= 0;
          $('proj').innerHTML = '<div class="ph"><div class="ph__main">' + (e.missing ? '<h1 class="ph__title">' + (removed ? 'Project removed' : 'Project not found') + '</h1><p class="ph__meta">' + (removed ? 'You removed this project description.' : /^m-/.test(id) ? 'It was added before the server restarted, and the server no longer holds it.' : 'There is no project with the number ' + esc(id) + '.') + ' <a class="link" href="#/">Back to the start</a></p>' : failure(e, true)) + '</div></div>';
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
        watchHead();
      });
    }
  }
  // While a resume is read further down, a slim line at the top keeps the project's name in view.
  let headWatch = null;
  function watchHead() {
    if (headWatch) headWatch.disconnect();
    if (!window.IntersectionObserver || !$('ph')) return;
    headWatch = new IntersectionObserver(seen => {
      const bar = $('pbar'); if (!bar || !W || !W.subject) return;
      bar.hidden = seen[0].isIntersecting;
      $('proj').classList.toggle('proj--bar', !bar.hidden);
    }, { root: $('main'), threshold: 0 });
    headWatch.observe($('ph'));
  }
  function drawPbar() {
    const s = W.subject, open = W.rid ? rows().filter(x => x.id === W.rid)[0] : null;
    $('pbar').innerHTML = '<a href="' + href(W.id) + '"><b>' + esc(s.title) + '</b>' + (s.yours ? '' : '<span>' + esc(yearLabel(S.byId[W.id] || s)) + '</span>') + '</a>' +
      (open ? '<span class="pbar__r">' + (open.yours ? 'Your resume' : 'Resume ' + esc(open.id)) + ', ' + ord(open.rank) + ' of ' + fmt(W.rank.counts.pool) + '</span>' : '');
  }
  // The listings of this project's grant, one per fiscal year: the open one, the graded one, and your rank in each.
  function yearsHTML() {
    const s = W.subject, all = twins(W.id);
    if (s.yours || all.length < 2) return '';
    const fit = S.fit && W.extra && W.extra === activeId() && S.fit.key === fitKey(W.extra) ? S.fit : null;
    // The open year's rank is the list's own, so the tab and the list always agree; the other years wait for the placement.
    const mine = W.extra && W.extra === activeId() ? rows().filter(x => x.yours)[0] : null;
    return '<div class="years" role="group" aria-label="Fiscal years this grant is listed for"><span class="years__l">Listed for</span>' + all.map(p => {
      const here = p.id === W.id, r = here && mine ? mine.rank : fit && fit.ranks ? fit.ranks[p.id] : null;
      return '<a class="years__y" href="' + href(p.id) + '"' + (here ? ' aria-current="page"' : '') + ' title="' + esc(p.id) + '"><b>' + esc(yearLabel(p)) + '</b>' +
        (S.gradedIds[p.id] ? '<small>graded by hand</small>' : '') + (!p.computational ? '<small>stopped at the gate</small>' : r ? '<small class="years__you">yours ' + ord(r) + '</small>' : '') + '</a>';
    }).join('') + '</div>';
  }
  // Where this project sits in the list it was opened from, with the one before and after.
  function stepHTML() {
    const L = S.list; if (!L || !S.listOn) return '';
    const at = L.ids.indexOf(grantKey(W.id)); if (at < 0) return '';
    const go = (i, label, cls) => i >= 0 && i < L.ids.length ? '<a class="step__a ' + cls + '" href="' + L.hrefs[i] + '">' + label + '</a>' : '<span class="step__a ' + cls + '" aria-disabled="true">' + label + '</span>';
    return '<nav class="step" aria-label="' + esc(L.label) + '"><a class="step__back" href="' + L.back + '">' + esc(L.label) + '</a><span class="step__n">' + fmt(at + 1) + ' of ' + fmt(L.ids.length) + '</span>' +
      go(at - 1, 'Previous', 'step__prev') + go(at + 1, 'Next', 'step__next') + '</nav>';
  }
  function rankRequest(include) {
    return api('rank?id=' + enc(W.id) + '&top=' + S.prefs.top + '&mode=' + S.prefs.mode + '&w=' + S.prefs.w +
      (include && !/^r-/.test(include) ? '&include=' + enc(include) : '') + (W.extra ? '&extra=' + enc(W.extra) : ''));
  }
  // Every resume the list holds: the ones shown, then any opened or yours that ranks below them.
  const rows = () => W.rank.results.concat(W.rank.also || [], W.rank.mine || []);
  function drawHead() {
    const s = W.subject, m = findMine(s.id), p = S.byId[s.id] || {}, several = twins(s.id).length > 1;
    const meta = s.yours ? ['Your project', m ? 'from ' + esc(m.name) : ''] : [esc(instLabel(s.agency)), esc(deptOf(s.dept)), '<span class="pid">' + esc(s.id) + '</span>' + (several ? '' : ' · fiscal ' + esc(p.year || '')), !several && s.graded ? 'Graded by hand' : ''];
    $('ph').innerHTML = stepHTML() + '<div class="ph__row"><div class="ph__main"><h1 class="ph__title">' + esc(s.title) + '</h1><p class="ph__meta">' + (s.yours ? '<span class="youtag">Yours</span>' : '') + meta.filter(Boolean).join('<span class="sep">·</span>') + '</p>' + yearsHTML() + '</div>' +
      '<div class="ph__acts">' + (s.yours ? '<button type="button" class="btn btn--quiet" data-remove="' + esc(s.id) + '">Remove</button>' : '') +
      (W.rank.computational ? '<a class="btn" href="' + href(W.id) + '/compare"' + (route.cmp ? ' aria-current="page"' : '') + '>Compare the three rankers</a>' : '') + '</div></div>';
    drawPbar();
    // Your rank in the grant's other years comes from the placement in every list, once it is in.
    if (several && W.extra && W.extra === activeId() && !(S.fit && S.fit.key === fitKey(W.extra))) ensureFit().then(f => { if (f && W && W.subject === s) drawHead(); });
  }
  // The five steps on one line, each with the one number it produced; the two with a setting carry it.
  function drawStrip() {
    const s = W.subject, r = W.rank, c = r.counts, w = r.weight;
    const step = (name, body, cls, tip) => '<li class="st' + (cls ? ' ' + cls : '') + '"' + (tip ? ' title="' + esc(tip) + '"' : '') + '><span class="st__n">' + name + '</span><span class="st__v">' + body + '</span></li>';
    $('pgrid').classList.toggle('pgrid--solo', !r.computational);
    if (!r.computational) {
      $('strip').innerHTML = '<p class="stopped">The project gate stopped it: the description names no computational work, so no resumes were ranked for it.' + (s.yours ? ' Say what the work involves (methods, tools, data) and add it again.' : '') + '</p>';
      return;
    }
    const kinds = s.signals.map(k => AREAS[k]), held = W.extra && S.held ? S.held[W.extra] : null;
    const mixNow = w === 1 ? 'Exact terms only' : w === 0 ? 'Meaning only' : '<i class="sw sw--e"></i>' + pct(w) + ' <i class="sw sw--m"></i>' + pct(1 - w);
    // With your resume in the list, it is counted among the resumes on file and among those that pass.
    const total = c.collection + (W.extra ? 1 : 0);
    $('strip').innerHTML = '<ol class="steps">' +
      step('Project gate', '<b>Passes</b><span>' + many(s.signals.length, 'kind', 'kinds') + '<span class="st__wide"> of work</span></span>', '', kinds.join(', ')) +
      step('Degree gate', '<b>' + fmt(c.pool) + '</b><span><span class="st__wide">of ' + fmt(total) + ' </span>pass</span><button type="button" class="st__btn" data-pop="mode" aria-expanded="false" aria-controls="pop-mode">' + (r.mode === 'strict' ? 'No degree stated: left out' : 'No degree stated: included') + caret + '</button>' +
        modePop(r.mode, held && held.passes), '', W.extra ? 'Counting yours' : '') +
      step('<i class="sw sw--e"></i>Exact terms', w === 0 ? 'Not used' : '<b>' + fmt(c.exact) + '</b> share a term', w === 0 ? 'st--off' : '', c.terms_in_resumes + ' of the project’s ' + c.terms + ' terms appear in some resume') +
      step('<i class="sw sw--m"></i>Meaning', w === 1 ? 'Not used' : '<b>' + fmt(c.meaning) + '</b><span>compared<span class="st__wide">, top similarity ' + (r.best_cosine == null ? '–' : r.best_cosine.toFixed(2)) + '</span></span>', w === 1 ? 'st--off' : '', 'Every resume that passed is compared with the description as a whole. The closest has a cosine of ' + (r.best_cosine == null ? '–' : r.best_cosine.toFixed(2)) + ' (1 would mean the same direction).') +
      step('Blend', '<button type="button" class="st__btn st__btn--mix" data-pop="w" aria-expanded="false" aria-controls="pop-w">' + mixNow + caret + '</button>' + mixPop(w), 'st--blend') +
      '</ol>';
    drawGrades();
  }
  // The hand grades' score for this list. With your resume in the top five it has no grade, so the
  // score is given for the list without it.
  function drawGrades() {
    const r = W.rank, g = r.graded, el = $('grades'); if (!el) return;
    if (!g) { el.innerHTML = ''; return; }
    const key = '<span class="grades__key">' + gradeMark(3) + 'relevant ' + gradeMark(1) + 'partly ' + gradeMark(0) + 'not, as graded by hand</span>';
    const line = say => { el.innerHTML = '<p class="grades"><span>' + say + '</span>' + key + '</p>'; };
    if (g.ndcg5 != null) { line('nDCG@5 <b class="num">' + g.ndcg5.toFixed(2) + '</b> on the hand grades'); return; }
    const mineTop = r.results.slice(0, 5).some(x => x.yours);
    if (!mineTop) { line('No nDCG@5: ' + many(g.ungraded, 'resume') + ' in the top five ' + (g.ungraded === 1 ? 'has' : 'have') + ' no hand grade'); return; }
    const want = W.id + '|' + r.mode + '|' + r.weight;
    const fill = v => line(v == null ? 'No nDCG@5 for this list' : 'nDCG@5 <b class="num">' + v.toFixed(2) + '</b> on the hand grades, with yours left out (it has no grade)');
    if (W.plain && W.plain.key === want) { fill(W.plain.v); return; }
    line('nDCG@5 on the hand grades, with yours left out …');
    api('rank?id=' + enc(W.id) + '&top=5&mode=' + r.mode + '&w=' + r.weight).then(plain => {
      if (!W || W.id + '|' + W.rank.mode + '|' + W.rank.weight !== want) return;
      W.plain = { key: want, v: plain.graded ? plain.graded.ndcg5 : null }; fill(W.plain.v);
    }, () => fill(null));
  }
  // Your resume's place in this list, said once above it.
  // Your resume's place in this list, said once in words above it, with a way to show another of yours.
  function drawYou() {
    const r = W.rank, el = $('you');
    if (!r.computational) { el.innerHTML = ''; return; }
    if (!W.extra) {
      el.innerHTML = S.mine.some(m => m.kind === 'resume') ? '' : '<p class="you you--none"><a class="link" href="#/add/resume">Add a resume</a> to see where it would rank in this list.</p>';
      return;
    }
    const m = findMine(W.extra), name = m ? m.name : 'your resume', row = rows().filter(x => x.yours)[0];
    const mine = mineOf('resume').filter(x => isHeld(x.id));
    const pick = mine.length > 1 ? '<label class="you__pick"><span>Show</span><select id="you-pick" aria-label="Which of your resumes to show in the list">' + mine.map(x => '<option value="' + esc(x.id) + '"' + (x.id === W.extra ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('') + '</select></label>' : '';
    el.innerHTML = '<div class="you" role="note"><p>' + (row
      ? 'Your resume <b>' + esc(name) + '</b> is ranked here with the ' + fmt(r.counts.pool - 1) + ' resumes on file that pass: <a class="you__go" href="' + href(W.id, row.id) + '">it would be ' + ord(row.rank) + ' of ' + fmt(r.counts.pool) + '</a>.'
      : 'Your resume <b>' + esc(name) + '</b> is not ranked here. ' + gateSays(r.mine_out)) + '</p>' + pick + '</div>';
  }
  function rowHTML(x) {
    const w = W.rank.weight, on = W.rid === x.id, m = x.yours ? findMine(x.id) : null;
    const t = W.trail; let trail = '';
    if (t && x.rank <= t.top && !x.yours) {
      const was = t.ranks[x.id];
      if (was === undefined) trail = '<span class="was">new to the top ' + t.top + '</span>';
      else if (was !== x.rank) trail = '<span class="was">' + (was > x.rank ? 'up from ' : 'down from ') + ord(was) + '</span>';
    }
    // The first line is why it is here (the project terms it shares); the second is what it is.
    const terms = x.top_terms && x.top_terms.length ? x.top_terms.map(tt => esc(tt.term)).join(' · ') : 'None of the project’s terms; placed on meaning';
    const who = x.yours ? '<b class="row__yours">Yours</b>' + (m ? esc(m.name) : 'your resume') : esc(degreeLine(x)) + '<span class="row__id">' + esc(x.id) + '</span>';
    // While two resumes are compared, a row picks the one to compare with.
    const to = route.vs && W.rid && x.id !== W.rid ? href(W.id, W.rid) + '/vs/' + enc(x.id) : href(W.id, x.id);
    return '<li class="row' + (x.yours ? ' row--you' : '') + (x.rank > 999 ? ' row--wide' : '') + '" data-id="' + esc(x.id) + '"' + (on ? ' data-on' : '') + (route.vs === x.id ? ' data-vs' : '') + '>' +
      '<a class="row__a" href="' + to + '" aria-label="' + (x.yours ? 'Your resume' : 'Resume ' + esc(x.id)) + ', ranked ' + x.rank + '">' +
        '<span class="row__rank">' + fmt(x.rank) + '</span>' +
        '<span class="row__body"><span class="row__terms">' + trail + terms + '</span><span class="row__who">' + who + gradeMark(x.grade) + '</span></span>' +
        '<span class="row__score">' + bar(w * x.exact, (1 - w) * x.meaning) + '<span class="num">' + x.score.toFixed(2) + '</span></span></a>' +
      (x.yours ? '<span class="row__k"></span>' : '<button type="button" class="keep" data-keep="' + esc(x.id) + '" aria-pressed="' + isKept(W.id, x.id) + '" aria-label="Keep resume ' + esc(x.id) + '" title="Keep (K)">' + keepMark(isKept(W.id, x.id)) + '</button>') + '</li>';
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
      // The year tabs and the bar carry ranks too, so the head is drawn again for the new setting (showDetail draws it).
      if (route.cmp) { drawHead(); showCompare(); } else if (W.rid) showDetail(true); else drawHead();
    }).catch(e => { $('strip').insertAdjacentHTML('beforeend', failure(e)); });
  }
  function briefHTML() {
    const s = W.subject, r = W.rank, body = sentences(s.abstract), lead = body.splice(0, 2).join(' '), paras = [];
    for (let i = 0; i < body.length; i += 4) paras.push('<p>' + esc(body.slice(i, i + 4).join(' ').trim()) + '</p>');
    const stopped = !r.computational && s.yours ? '<p class="bsec"><a class="btn btn--sm" href="#/add/project">Write another description</a></p>' : '';
    const nolex = r.computational && s.yours && !s.terms.length ? '<p class="bsec bsec--say">Ranked on meaning only: no known project term appears word for word in this text.</p>' : '';
    const all = s.terms_in_resumes, first = all.slice(0, 12), more = all.slice(12), n = s.terms.length;
    const kinds = s.signals.length ? '<section class="bsec"><h3>Kinds of computing work it names</h3><dl class="kindlist">' + s.signals.map(k => '<div><dt>' + AREAS[k] + '</dt><dd>' + esc((s.evidence[k] || []).join(', ')) + '</dd></div>').join('') + '</dl></section>' : '';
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
    // For your own resume: project terms that the resumes ranked above it share and it lacks.
    const found = {}; d.found.forEach(f => { found[f.term] = true; });
    // Counted over the resumes above it in the list shown, by how many have the term and how much it gave them.
    const above = rows().filter(x => !x.yours && x.rank < r.rank), tally = {}, gave = {};
    above.forEach(x => (x.top_terms || []).forEach(tt => { if (!found[tt.term]) { tally[tt.term] = (tally[tt.term] || 0) + 1; gave[tt.term] = (gave[tt.term] || 0) + (tt.weight || 0); } }));
    const lackAbove = Object.keys(tally).sort((a, b) => tally[b] - tally[a] || gave[b] - gave[a]).slice(0, 3);
    const lack = d.yours && w && r.rank > 1 ? part('part--lack', icon('plus', 'part__ok'), 'What would move it up', lackAbove.length
      ? 'Of the project’s terms it lacks, ' + (above.length === r.rank - 1 ? 'the ' + many(above.length, 'resume') + ' above it' : 'the top ' + fmt(above.length) + ' resumes') + ' most often have ' + andList(lackAbove.map((t, i) => '<b>' + esc(t) + '</b> (' + (i ? '' : 'in ') + tally[t] + (i ? '' : ' of ' + above.length) + ')')) + '. Where one is true of you, naming it would raise the exact-terms part.'
      : 'The resumes above it have no project term it lacks among their strongest; they are ahead on meaning, which reads the whole text.', '', null) : '';
    // The row just above in the list, or the one below the first, to set this resume beside.
    const shown = rows(), at = shown.map(x => x.id).indexOf(d.id), other = shown[at > 0 ? at - 1 : 1];
    const near = 1 - w ? '<section class="near" id="near"><h3><i class="sw sw--m"></i>Closest passages</h3><div id="near-body"><i class="sk"></i><i class="sk" style="width:70%"></i></div></section>' : '';
    const line = esc(degreeLine({ degrees: g.degrees, fields: g.fields, reason: g.reason }));
    const who = (d.yours ? 'Your resume' : 'Resume <span class="pid">' + esc(d.id) + '</span>') + ', ' + ord(r.rank) + ' of ' + fmt(c.pool);
    const sub = [d.yours && mine ? esc(mine.name) : '', line, 'chosen ' + (m >= e ? 'mostly on meaning' : 'mostly on exact terms'), r.grade == null ? '' : gradeMark(r.grade) + 'graded ' + GRADE[r.grade] + ' by hand'].filter(Boolean).join('<span class="sep">·</span>');
    return '<article class="why' + (d.yours ? ' why--you' : '') + '" id="pane-sheet" aria-label="Why this resume ranked where it did" tabindex="-1">' +
      '<header class="wh"><div class="wh__id"><h2>' + who + '</h2><p>' + sub + '</p></div>' +
        '<div class="wh__acts">' + (other ? '<a class="btn btn--sm" id="s-vs" href="' + href(W.id, d.id) + '/vs/' + enc(other.id) + '">Compare with ' + ord(other.rank) + '</a>' : '') +
          (d.yours ? '' : '<button type="button" class="btn btn--sm" id="s-keep" data-keep="' + esc(d.id) + '" aria-pressed="' + kept + '">' + keepMark(kept) + (kept ? 'Kept' : 'Keep') + '</button>') +
          '<a class="iconbtn" href="' + href(W.id) + '" aria-label="Close resume" title="Close (Esc)">' + icon('x') + '</a></div></header>' +
      '<section class="score" id="band"><div class="score__head"><h3>Why it ranked here</h3><span class="score__total">Score <b class="num">' + r.score.toFixed(2) + '</b></span></div>' +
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
    // The three rankers take the whole width: the list beside them would repeat the blend's column.
    $('proj').classList.toggle('proj--cmp', !!route.cmp);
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
    // Comparing changes what a row in the list does (it picks the other resume), so the list is redrawn.
    const vsNow = rid && route.vs ? route.vs : null;
    if ((W.listVs || null) !== vsNow) { W.listVs = vsNow; drawList(false); }
    drawPbar();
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
        }).join('') + '<p class="near__note">The ' + got.passages.length + ' of its ' + got.pieces + ' passages nearest the description, by cosine. The score reads the whole resume' + (r && r.cosine != null ? ' (cosine ' + r.cosine.toFixed(2) + ')' : '') + '.</p>'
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
    const col = (d, r, e, m, mine) => '<section class="vs__col' + (d.yours ? ' vs__col--you' : '') + '"><a class="vs__head" href="' + href(W.id, d.id) + '"><span class="vs__rank">' + ord(r.rank) + '</span><span class="vs__id"><b>' + (d.yours ? 'Your resume' : esc(degreeLine({ degrees: d.gate.degrees, fields: d.gate.fields, reason: d.gate.reason }))) + '</b>' +
        '<small>' + (d.yours ? '' : 'Resume ' + esc(d.id) + ' · ') + 'score ' + r.score.toFixed(3) + (r.grade == null ? '' : ' · graded ' + GRADE[r.grade] + ' by hand') + '</small></span></a>' +
      '<div class="score__bar">' + bar(e, m) + '</div>' +
      '<dl class="facts facts--vs"><div><dt><i class="sw sw--m"></i>Meaning</dt><dd>+' + m.toFixed(2) + (r.meaning_rank ? ', ' + ord(r.meaning_rank) + ' closest of ' + fmt(c.meaning) : '') + '</dd></div>' +
      '<div><dt><i class="sw sw--e"></i>Exact terms</dt><dd>+' + e.toFixed(2) + ', ' + many(d.found.length, 'term') + (r.exact_rank ? ', ' + ord(r.exact_rank) + ' of ' + fmt(c.exact) : '') + '</dd></div></dl>' +
      '<h4>Terms only this one has</h4>' + chips(mine, ' chip--hit') + '</section>';
    return '<article class="why" id="pane-sheet" aria-label="Two resumes compared" tabindex="-1">' +
      '<header class="wh wh--plain"><div class="wh__id"><h2>Why ' + ord(rA.rank) + ' ranks above ' + ord(rB.rank) + '</h2><p>' + say + '</p><p class="wh__hint">Pick any other resume in the list to compare with it instead.</p></div>' +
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
      '<p>The top ' + n + ' by exact terms alone, by the blend, and by meaning alone. <span id="cmp-say">Point at a resume to pick it out in all three.</span></p></div>' +
      '<div class="wh__acts"><a class="iconbtn" href="' + href(W.id) + '" aria-label="Close" title="Close">' + icon('x') + '</a></div></header>' +
      '<div class="cmp" id="cmp"><svg class="cmp__lines" id="cmp-lines" aria-hidden="true"></svg>' + got.map((r, i) => {
        const g = r.graded, all5 = SCORED[r.weight], mineIn = r.results.slice(0, 5).some(x => x.yours);
        const fig = g && g.ndcg5 != null ? '<b class="num">' + g.ndcg5.toFixed(2) + '</b> nDCG@5 on this project’s hand grades'
          : g && mineIn ? 'No nDCG@5: your resume is in its top 5 and has no hand grade'
          : g && g.ungraded ? 'No nDCG@5: ' + many(g.ungraded, 'resume') + ' in its top 5 ' + (g.ungraded === 1 ? 'has' : 'have') + ' no hand grade'
          : all5 != null && r.mode === 'allow_unknown' ? '<b class="num">' + all5.toFixed(2) + '</b> mean nDCG@5 over all projects' : '&nbsp;';
        return '<section class="cmp__col" data-col="' + i + '"><h3 class="cmp__name">' + (i === 0 ? '<i class="sw sw--e"></i>' : i === 2 ? '<i class="sw sw--m"></i>' : '<i class="sw sw--e"></i><i class="sw sw--m"></i>') + names[i] + '</h3>' +
          '<p class="cmp__fig">' + fig + '</p>' +
          '<ol class="cmp__list">' + r.results.map(x => '<li class="cmp__row' + (x.yours ? ' cmp__row--you' : '') + '" data-id="' + esc(x.id) + '"><a href="' + href(W.id, x.id) + '"><span class="cmp__rank">' + x.rank + '</span><span class="cmp__who"><b>' + (x.yours ? 'Your resume' : esc(degreeLine(x))) + '</b><small>' + (x.yours ? esc((findMine(x.id) || {}).name || '') : esc(x.id)) + '</small></span>' + gradeMark(x.grade) + '</a></li>').join('') + '</ol></section>';
      }).join('') + '</div></article>';
  }
  // The lines between the three lists: one for each resume that is in two neighbouring lists.
  function drawLinks() {
    const box = $('cmp'), svgEl = $('cmp-lines'); if (!box || !svgEl) return;
    const frame = box.getBoundingClientRect(), cols = $$(box, '.cmp__col'); let out = '';
    // Side by side, lines join each resume across the lists; stacked on a narrow screen, none are drawn.
    const across = cols.length > 1 && cols[1].getBoundingClientRect().top < cols[0].getBoundingClientRect().bottom - 4;
    if ($('cmp-say')) $('cmp-say').textContent = across ? 'A line joins the same resume from one list to the next; point at one to pick it out in all three.' : 'Point at a resume to pick it out in all three.';
    for (let i = 0; across && i + 1 < cols.length; i++) {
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
    const b = S.browse, act = activeId();
    // Counted by project: a grant listed for two fiscal years is one project.
    const grants = Object.keys(S.grants).map(k => S.grants[k]);
    const comp = grants.filter(g => g.some(p => p.computational)), stopped = grants.filter(g => g.some(p => !p.computational));
    const counts = {}; comp.forEach(g => { const seen = {}; g.forEach(p => (p.signals || []).forEach(k => { seen[k] = true; })); Object.keys(seen).forEach(k => { counts[k] = (counts[k] || 0) + 1; }); });
    const graded = comp.filter(g => g.some(p => S.gradedIds[p.id])).length;
    if ((!act || b.scope === 'stopped') && b.sort === 'rank') b.sort = 'institute';
    const sorts = [['institute', 'By institute'], ['title', 'By title']].concat(act && b.scope === 'computational' ? [['rank', 'By your rank']] : []);
    P().innerHTML = '<div class="browse"><header class="bh"><h1>All projects</h1>' +
      seg('scope', [['computational', 'Computational <span class="seg__n">' + fmt(comp.length) + '</span>'], ['stopped', 'Stopped at the gate <span class="seg__n">' + fmt(stopped.length) + '</span>']], b.scope, 'Which projects') + '</header>' +
      '<p class="bh__say">' + (b.scope === 'computational' ? 'Each has its resumes ranked. NIH lists most grants once per fiscal year; a grant listed for 2025 and 2026 is one row here, and opens on the year with hand grades or the latest.' : 'The project gate found no computational work in these, so no resumes are ranked for them.') + '</p>' +
      '<div class="bf"><label class="filter">' + icon('search') + '<input id="b-q" type="search" placeholder="Filter by title, topic, department, institute or grant number" autocomplete="off" spellcheck="false" aria-label="Filter projects" value="' + esc(b.q) + '"></label>' +
        '<span class="bf__sort"><span class="bf__l">Order</span>' + seg('sort', sorts, b.sort, 'Order projects') + '</span></div>' +
      (b.scope === 'computational' ? '<div class="kindf" role="group" aria-label="Narrow the list"><button type="button" class="kf" data-area="" aria-pressed="' + !b.area + '">All kinds</button>' +
        '<button type="button" class="kf" data-area="graded" aria-pressed="' + (b.area === 'graded') + '">Graded by hand<span class="kf__n">' + fmt(graded) + '</span></button>' +
        Object.keys(AREAS).sort((x, y) => (counts[y] || 0) - (counts[x] || 0)).map(k => '<button type="button" class="kf" data-area="' + k + '" aria-pressed="' + (b.area === k) + '">' + AREAS[k] + '<span class="kf__n">' + fmt(counts[k] || 0) + '</span></button>').join('') + '</div>' : '') +
      '<div id="b-list"></div></div>';
    drawBrowseList();
    if (b.q) findText(b.q);
    if (act) ensureFit().then(f => { if (f && route.view === 'browse') drawBrowseList(); });
  }
  // Projects whose description or NIH terms hold the words, from the server, kept by query.
  let findTimer = 0;
  function findText(q) {
    q = q.trim(); clearTimeout(findTimer);
    if (norm(q).replace(/ /g, '').length < 3 || S.found[q]) return;
    findTimer = setTimeout(() => {
      api('find?q=' + enc(q)).then(got => {
        const by = {}; got.forEach(x => { by[x.id] = x; }); S.found[q] = by;
        if (route.view === 'browse' && S.browse.q.trim() === q) drawBrowseList();
        if (J && J.q.trim() === q) drawJump();
      }, () => {});
    }, 220);
  }
  // The listings that pass the filter, folded into one row per grant.
  function browseRows() {
    const b = S.browse, toks = norm(b.q).split(' ').filter(Boolean), found = S.found[b.q.trim()] || {};
    const list = S.projects.filter(p => {
      if (p.yours) return false;
      if (b.scope === 'stopped' ? p.computational : !p.computational) return false;
      if (b.area === 'graded' && b.scope === 'computational' && !twins(p.id).some(x => S.gradedIds[x.id])) return false;
      if (b.area && b.area !== 'graded' && b.scope === 'computational' && p.signals.indexOf(b.area) < 0) return false;
      p._why = null;
      if (toks.every(t => p._h.indexOf(t) >= 0)) return true;
      if (found[p.id]) { p._why = found[p.id]; return true; }
      return false;
    });
    return fold(list);
  }
  function drawBrowseList() {
    const b = S.browse, groupsAll = browseRows(), fit = S.fit && activeId() && S.fit.key === fitKey(activeId()) ? S.fit : null;
    // Stopped projects rank nobody, so that list has no column of your ranks.
    const ranks = fit && fit.ranks && b.scope !== 'stopped' ? fit.ranks : null, q = b.q.trim();
    const yours = mineOf('project').map(m => S.byId[m.id]).filter(p => p && (b.scope === 'stopped' ? !p.computational : p.computational) && (!q || p._h.indexOf(norm(q)) >= 0));
    const rowB = g => {
      const p = g.main, best = ranks ? bestOf(g.items, ranks) : null;
      const kept = g.items.reduce((n, x) => n + (S.kept[x.id] ? Object.keys(S.kept[x.id].items).length : 0), 0);
      const why = g.items.map(x => x._why).filter(Boolean)[0];
      const meta = [deptOf(p.dept), g.items.length > 1 ? yearsOf(g.items) : 'fiscal ' + p.year, awardNo(p)].filter(Boolean).join(' · ');
      return '<li><a class="brow" href="' + href(p.id) + '"><span class="brow__main"><span class="brow__t">' + (q ? highlight(p.title, q) : esc(p.title)) + '</span>' +
        '<span class="brow__d">' + esc(meta) + (g.items.some(x => S.gradedIds[x.id]) ? '<span class="brow__g">graded by hand</span>' : '') + (kept ? '<span class="brow__k">' + keepMark(true) + kept + ' kept</span>' : '') + '</span>' +
        (why ? '<span class="brow__s">' + (why.in === 'terms' ? 'NIH term: ' : '') + highlight(why.snippet, q) + '</span>' : '') + '</span>' +
        '<span class="brow__r">' + (best ? yrTag(best.rank, g.items.length > 1 ? best.year : null) : '') + '</span></a></li>';
    };
    const yourRow = p => '<li><a class="brow brow--yours" href="' + href(p.id) + '"><span class="brow__main"><span class="brow__t">' + esc(p.title) + '</span><span class="brow__d">Your project</span></span><span class="brow__r"></span></a></li>';
    const head = ranks ? '<span class="bl__h">Your rank</span>' : '';
    let html = yours.length ? '<section class="bg"><h2 class="bg__h"><span>Yours</span><span class="bg__n">' + fmt(yours.length) + '</span></h2><ul class="bl">' + yours.map(yourRow).join('') + '</ul></section>' : '';
    let order = [];
    if (!groupsAll.length) html += '<p class="bempty">No project matches. <button type="button" class="link" data-clear>Clear the filter</button></p>';
    else if (b.sort === 'rank' && ranks) {
      // The same order as the resume's own page: by rank, ties strongest score first.
      const score = {}; ((fit && fit.results) || []).forEach(p => { score[p.id] = p.score; });
      const ranked = groupsAll.map(g => ({ g: g, best: bestOf(g.items, ranks) })).filter(x => x.best).sort((x, y) => x.best.rank - y.best.rank || (score[y.best.id] || 0) - (score[x.best.id] || 0) || (x.g.main._k > y.g.main._k ? 1 : -1)).map(x => x.g);
      order = ranked;
      html += '<p class="bcount">' + many(ranked.length, 'project') + ', where your resume ranks best first</p><div class="bl__top">' + head + '</div><ol class="bl">' + ranked.map(rowB).join('') + '</ol>';
    } else if (b.sort === 'title') {
      order = groupsAll.slice().sort((x, y) => x.main._k > y.main._k ? 1 : x.main._k < y.main._k ? -1 : 0);
      html += '<p class="bcount">' + many(order.length, 'project') + ', by title</p><div class="bl__top">' + head + '</div><ul class="bl">' + order.map(rowB).join('') + '</ul>';
    } else {
      const groups = {};
      groupsAll.forEach(g => { const k = g.main.agency || 'Other'; (groups[k] = groups[k] || []).push(g); });
      const keys = Object.keys(groups).sort((x, y) => groups[y].length - groups[x].length || x.localeCompare(y));
      keys.forEach(k => groups[k].sort((x, y) => x.main._k > y.main._k ? 1 : x.main._k < y.main._k ? -1 : 0));
      keys.forEach(k => { order = order.concat(groups[k]); });
      html += '<p class="bcount">' + many(groupsAll.length, 'project') + ' from ' + many(keys.length, 'institute') + (ranks ? '; on the right, where your resume ranks in each' : '') + '</p>' +
        keys.map(k => '<section class="bg"><h2 class="bg__h"><span>' + esc(INST[k] || k) + '</span><small>' + esc(INST[k] ? k : '') + '</small><span class="bg__n">' + many(groups[k].length, 'project') + '</span></h2><ul class="bl">' +
          groups[k].map(rowB).join('') + '</ul></section>').join('');
    }
    // The order shown, so a project opened from here can step to the next one.
    S.list = { label: 'All projects', back: '#/projects', ids: order.map(g => g.key), hrefs: order.map(g => href(g.main.id)) };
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
  const findRe = q => {
    const toks = norm(q).split(' ').filter(Boolean).sort((a, b) => b.length - a.length);
    return toks.length ? new RegExp('(' + toks.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'gi') : null;
  };
  function highlight(title, q) {
    const re = findRe(q);
    if (!re) return esc(title);
    return title.split(re).map((part, i) => i % 2 ? '<mark>' + esc(part) + '</mark>' : esc(part)).join('');
  }
  // A long title is cut at the edge of the finder; when every match falls past the cut, the end of the title
  // around the first match is shown under it, so the row says why it is there.
  function showCutMatches(q) {
    const re = findRe(q); if (!re) return;
    $('j-list').querySelectorAll('.jo').forEach(a => {
      const t = a.querySelector('.jo__t'), m = t && t.querySelector('mark'), p = J.items[Number(a.dataset.jo)];
      if (!m || !p || a.querySelector('.jo__s') || m.getBoundingClientRect().right <= t.getBoundingClientRect().right + 1) return;
      const at = p.title.search(re), from = at > 40 ? p.title.lastIndexOf(' ', at - 40) + 1 : 0;
      a.querySelector('.jo__m').insertAdjacentHTML('afterend', '<span class="jo__s jo__s--title">' + (from ? '… ' : '') + highlight(p.title.slice(from), q) + '</span>');
    });
  }
  function drawJump() {
    if (!J) return;
    const q = J.q.trim(), fit = S.fit && activeId() && S.fit.key === fitKey(activeId()) ? S.fit : null, ranks = fit && fit.ranks ? fit.ranks : {};
    const groups = [], one = p => ({ key: p.yours ? p.id : grantKey(p.id), items: p.yours ? [p] : twins(p.id), main: p });
    if (q) {
      // Titles, institutes, departments and numbers first; then descriptions and NIH terms, from the server.
      // A grant matched in one year is listed with all its years, and opens on its main one.
      const whole = g => { if (!g.main.yours) { g.items = twins(g.main.id); g.main = mainOf(g.items); } return g; };
      const named = fold(searchProjects(q)).map(whole), shown = {};
      named.forEach(g => { shown[g.key] = true; });
      const found = S.found[q], more = found ? fold(Object.keys(found).map(id => S.byId[id]).filter(p => p && !shown[grantKey(p.id)])).map(whole) : [];
      more.forEach(g => { g.why = g.items.map(p => found[p.id]).filter(Boolean)[0]; });
      groups.push({ label: named.length ? 'By title, institute, department or number' : '', items: named.slice(0, 30) });
      if (more.length) groups.push({ label: 'In the description or NIH terms', items: more.slice(0, 20) });
      J.total = named.length + more.length;
      findText(q);
    } else {
      const yours = mineOf('project').map(m => S.byId[m.id]).filter(Boolean).map(one);
      const recent = S.recent.map(id => S.byId[id]).filter(p => p && !p.yours).slice(0, 5).map(one);
      const best = fit && fit.ranks ? byPlace(grantCounts(fit.ranks).rows, fit).slice(0, 5).map(b => one(S.byId[b.id])) : [];
      const graded = (S.overview.graded || []).map(g => S.byId[g.id]).filter(Boolean).map(one);
      if (yours.length) groups.push({ label: 'Your projects', items: yours });
      if (recent.length) groups.push({ label: 'Recent', items: recent });
      if (best.length) groups.push({ label: 'Where your resume ranks best', items: best });
      groups.push({ label: 'Graded by hand', items: graded });
      J.total = null;
    }
    J.items = [];
    let html = '';
    groups.forEach(gr => {
      if (!gr.items.length) return;
      html += (gr.label ? '<p class="jg">' + gr.label + '</p>' : '');
      gr.items.forEach(g => {
        const p = g.main, i = J.items.length; J.items.push(p);
        const best = p.yours ? null : bestOf(g.items, ranks);
        const right = p.yours ? '<span class="youtag">Yours</span>' : best ? yrTag(best.rank, g.items.length > 1 ? best.year : null) : !p.computational ? '<span class="jo__stop">Stopped at the gate</span>' : '';
        const years = g.items.length > 1 ? yearsOf(g.items) : p.year ? 'fiscal ' + p.year : '';
        const meta = p.yours ? esc('Your project') : highlight([instLabel(p.agency), years].filter(Boolean).join(' · '), q) + (g.items.some(x => S.gradedIds[x.id]) ? ' · <b class="jo__g">graded by hand</b>' : '') + ' · ' + highlight([deptOf(p.dept), p.id].filter(Boolean).join(' · '), q);
        html += '<a class="jo" role="option" id="jo-' + i + '" href="' + href(p.id) + '" aria-selected="' + (i === J.sel) + '" data-jo="' + i + '"><span class="jo__body"><span class="jo__t">' + highlight(p.title, q) + '</span>' +
          '<span class="jo__m">' + meta + '</span>' + (g.why ? '<span class="jo__s">' + (g.why.in === 'terms' ? 'NIH term: ' : '') + highlight(g.why.snippet, q) + '</span>' : '') + '</span>' + right + '<span class="jo__go" aria-hidden="true">' + icon('enter') + '</span></a>';
      });
    });
    if (!J.items.length) html = '<p class="jempty">' + (q && !S.found[q] && norm(q).length >= 3 ? 'Looking in the descriptions …' : 'No project matches “' + esc(q) + '”. Try fewer words, a department, or a grant number.') + '</p>';
    J.sel = Math.min(J.sel, Math.max(0, J.items.length - 1));
    $('j-list').innerHTML = html;
    if (q) showCutMatches(q);
    $('j-q').setAttribute('aria-activedescendant', J.items.length ? 'jo-' + J.sel : '');
    $('j-foot').innerHTML = '<span>' + (J.total != null ? many(J.total, 'project') + ' match' + (J.total === 1 ? 'es' : '') : 'Press / anywhere to open this') + '</span><a href="#/projects" data-jump-close>Browse all ' + fmt(grantTotal()) + ' projects' + icon('arrow') + '</a>';
  }
  function moveJump(step) {
    if (!J || !J.items.length) return;
    J.sel = (J.sel + step + J.items.length) % J.items.length;
    $$($('j-list'), '.jo').forEach((el, i) => el.setAttribute('aria-selected', i === J.sel));
    const on = $('jo-' + J.sel); if (on) on.scrollIntoView({ block: 'nearest' });
    $('j-q').setAttribute('aria-activedescendant', 'jo-' + J.sel);
  }

  /* ---------- shortlist ---------- */
  // What was kept, one group per grant: a grant listed for two fiscal years is one project, and each kept rank says
  // which year's list it is from, since each year is ranked on its own.
  function keptGroups() {
    const by = {}, out = [];
    Object.keys(S.kept).forEach(id => {
      const p = S.byId[id], k = p && !p.yours ? grantKey(id) : id;
      if (!by[k]) { by[k] = { ids: [] }; out.push(by[k]); }
      by[k].ids.push(id);
    });
    out.forEach(g => {
      g.ids.sort((a, b) => S.byId[a] && S.byId[b] ? byYear(S.byId[a], S.byId[b]) : 0);
      const p = S.byId[g.ids[0]];
      g.all = p && !p.yours ? twins(p.id) : [];
      g.years = g.all.length > 1;
    });
    return out;
  }
  function drawShort() {
    const groups = keptGroups(), n = keptCount();
    let html = '<div class="short"><header class="sh"><div><h1>Shortlist</h1>' + (n ? '<p class="sh__say">' + many(n, 'resume') + ' kept from ' + many(groups.length, 'project') + ', kept in this browser. Each shows its rank when it was kept.</p>' : '') + '</div>' + (n ? '<button type="button" class="btn" id="copy">' + icon('copy') + 'Copy as text</button>' : '') + '</header>';
    if (!n) html += '<div class="empty"><h2>Nothing kept yet</h2><p>Open a project, then press Keep on a resume (or K while it is open). It is listed here under its project.</p>' + (S.recent.length && S.byId[S.recent[0]] ? '<p><a class="link" href="' + href(S.recent[0]) + '">Back to ' + esc(S.byId[S.recent[0]].title) + '</a></p>' : '<p><a class="link" href="#/projects">Browse the projects</a></p>') + '</div>';
    groups.forEach(g => {
      const id0 = g.ids[0], p = S.byId[id0], to = g.years ? mainOf(g.all).id : id0;
      const sub = p && !p.yours ? [instLabel(p.agency), g.years ? 'listed for ' + yearsOf(g.all) : 'fiscal ' + yearLabel(p)] : [];
      html += '<section class="ss"><h2><a href="' + href(to) + '">' + esc(S.kept[id0].title) + '</a>' + (sub.length ? '<small>' + esc(sub.join(' · ')) + '</small>' : '') + '</h2><ol class="sl">' +
        g.ids.map(id => {
          const items = S.kept[id].items, yr = g.years && S.byId[id] ? '<small class="srow__yr" title="Ranked in the fiscal ' + esc(yearLabel(S.byId[id])) + ' list">' + esc(S.byId[id].year || '') + '</small>' : '';
          return Object.keys(items).sort((a, b) => items[a].rank - items[b].rank).map(rid => {
            const k = items[rid];
            return '<li class="srow"><a class="srow__a" href="' + href(id, rid) + '"><span class="row__rank">' + fmt(k.rank) + yr + '</span><span class="srow__body"><b>' + esc(k.line) + '<span class="row__id">' + esc(rid) + '</span>' + gradeMark(k.grade) + '</b><small>' + esc((k.terms || []).join(' · ')) + '</small></span>' +
              '<span class="row__score">' + bar(k.w * k.exact, (1 - k.w) * k.meaning) + '<span class="num">' + k.score.toFixed(2) + '</span></span><span class="srow__go" aria-hidden="true">' + icon('arrow') + '</span></a>' +
              '<button type="button" class="iconbtn" data-drop="' + esc(id) + '|' + esc(rid) + '" aria-label="Remove from shortlist" title="Remove">' + icon('x') + '</button></li>';
          }).join('');
        }).join('') + '</ol></section>';
    });
    P().innerHTML = html + '</div>';
  }
  function copyShort() {
    const lines = [];
    keptGroups().forEach(g => {
      const id0 = g.ids[0];
      lines.push(S.kept[id0].title + (/^m-/.test(id0) ? '' : ' (' + g.ids.map(id => id + (S.byId[id] && S.byId[id].year ? ', fiscal ' + S.byId[id].year : '')).join('; ') + ')'));
      g.ids.forEach(id => {
        const items = S.kept[id].items, yr = g.years && S.byId[id] ? 'fiscal ' + S.byId[id].year + ', ' : '';
        Object.keys(items).sort((a, b) => items[a].rank - items[b].rank).forEach(rid => { lines.push('  ' + yr + 'rank ' + items[rid].rank + '\tresume ' + rid + '\tscore ' + items[rid].score.toFixed(3) + '\t' + items[rid].line); });
      });
      lines.push('');
    });
    const done = () => { const b = $('copy'); if (b) { b.innerHTML = icon('check') + 'Copied'; setTimeout(() => { if ($('copy')) $('copy').innerHTML = icon('copy') + 'Copy as text'; }, 1600); } };
    navigator.clipboard.writeText(lines.join('\n')).then(done, () => { $('copy').textContent = 'Copy is blocked in this browser'; });
  }

  /* ---------- how it ranks ---------- */
  function drawHow() {
    const o = S.overview, rs = o.reasons, pass = rs.PASS || 0, none = rs.RESUME_NO_DEGREE_FOUND || 0, other = rs.RESUME_NO_STEM_DEGREE || 0;
    const meter = (parts, total) => '<span class="meter">' + parts.map(p => '<i class="' + p[1] + '" style="width:' + (p[0] / total * 100).toFixed(2) + '%"></i>').join('') + '</span>';
    const step = (n, name, ask, text, file, fig, cls) => '<li class="hs' + (cls ? ' ' + cls : '') + '"><span class="hs__n">' + n + '</span><div class="hs__body"><h2>' + name + '</h2><p class="hs__ask">' + ask + '</p><p>' + text + '</p><details class="hs__code"><summary>Code</summary><p>' + file + '</p></details></div><div class="hs__fig">' + fig + '</div></li>';
    const first = S.byId['5U24TR004111-04'] || S.projects.filter(p => p.computational && !p.yours)[0];
    P().innerHTML = '<div class="how"><header class="hh"><h1>How it ranks</h1><p>A project is the query and the resumes are the documents. Five steps turn one into a ranked list of the other.</p><p>The counts here are of NIH listings. NIH lists most grants once for each fiscal year, and each listing is ranked and scored on its own, so the ' + fmt(o.computational) + ' computational listings are ' + fmt(grantTotal()) + ' grants.</p></header>' +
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
    // A project opened from a list can step through that list; one opened any other way cannot.
    const link = e.target.closest('a[href^="#/"]');
    if (link) S.listOn = !!link.closest('#b-list, .plist, .step') || (S.listOn && /^#\/p\//.test(link.getAttribute('href')) && route.view === 'project' && !link.closest('.rail, .jump'));
    const inPop = e.target.closest('.pop, [data-pop]');
    if (!inPop) closePop(false);
    const t = e.target.closest('[data-pop],[data-jump],[data-jump-close],[data-jo],[data-choose],[data-unfile],[data-remove],[data-readd],[data-forget],[data-activate],[data-more],[data-nums],[data-pick],[data-fittext],[data-area],[data-clear],[data-keep],[data-eg],[data-drop],[data-hit],[data-retry],[data-include],[data-toast],[data-rename],[data-sort-rank],#a-go,#copy,[data-seg] > button');
    if (!t) return;
    if (t.dataset.pop) { togglePop(t); return; }
    if (t.dataset.toast !== undefined) { const fn = toastDo; $('toast').hidden = true; toastDo = null; if (fn) fn(); return; }
    if (t.dataset.sortRank !== undefined) { S.browse.sort = 'rank'; S.browse.scope = 'computational'; S.prefs.sort = 'rank'; savePrefs(); return; }
    if (t.dataset.rename) { rename(t.dataset.rename); return; }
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
      if (name === 'sort') { S.browse.sort = value; S.prefs.sort = value; savePrefs(); drawBrowseList(); return; }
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
  // Your resume's name, changed in place on its page.
  function rename(id) {
    const m = findMine(id), h = $('pl-name'); if (!m || !h) return;
    h.innerHTML = '<input id="pl-rename" class="rename" type="text" maxlength="80" aria-label="Name" value="' + esc(m.name) + '">';
    const input = $('pl-rename'); input.focus(); input.select();
    let done = false;
    const save = keep => {
      if (done) return; done = true;
      const v = input.value.trim(); if (keep && v) { m.name = v; saveMine(); }
      // The page may have changed under the box (a link followed while it was open).
      if (document.contains(input)) drawPlacedHead();
      drawRail();
    };
    input.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); save(true); } else if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); save(false); } });
    input.addEventListener('blur', () => save(true));
  }
  document.addEventListener('input', e => {
    if (e.target.id === 'b-q') { S.browse.q = e.target.value; drawBrowseList(); findText(S.browse.q); }
    if (e.target.id === 'a-text') { S.draft[route.kind].text = e.target.value; if ($('a-go')) $('a-go').disabled = !e.target.value.trim(); $$(document, '.eg').forEach(b => b.removeAttribute('aria-pressed')); reading(); }
    if (e.target.id === 'j-q') { J.q = e.target.value; J.sel = 0; drawJump(); $('j-list').scrollTop = 0; }
  });
  document.addEventListener('change', e => {
    if (e.target.id === 'file' && e.target.files && e.target.files[0]) takeFile(e.target.files[0], S.chooseKind);
    // Another of your resumes, shown in this project's list in place of the one there; it becomes the one shown everywhere.
    if (e.target.id === 'you-pick' && W && W.rank) {
      const id = e.target.value; S.active = id; store('rm.active', id); S.fit = null; W.extra = id; W.plain = null;
      drawRail();
      const reading = /^r-/.test(route.rid || '') ? null : W.rid, pid = W.id;
      if (!reading && route.rid) location.hash = href(pid);
      rankRequest(reading).then(rank => { if (!W || W.id !== pid) return; W.rank = rank; drawHead(); drawStrip(); drawYou(); drawList(false); }).then(() => ensureFit());
    }
  });
  document.addEventListener('keydown', e => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;
    if (J) {
      if (e.key === 'Escape') { e.preventDefault(); closeJump(); return; }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); moveJump(e.key === 'ArrowDown' ? 1 : -1); return; }
      if (e.key === 'Enter' && J.items.length) { e.preventDefault(); const p = J.items[J.sel]; closeJump(); S.listOn = false; location.hash = href(p.id); return; }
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
  // A file dragged over the page: on the add page it is read as what that page adds; anywhere else,
  // drop it on one half to read it as a resume, on the other as a project description.
  let dragDepth = 0;
  const hasFiles = e => e.dataTransfer && Array.from(e.dataTransfer.types || []).indexOf('Files') >= 0;
  function showVeil() {
    const v = $('veil'); if (!v.hidden) return;
    v.hidden = false;
    if (route.view === 'add') {
      const res = route.kind === 'resume';
      v.innerHTML = '<div class="veil__half veil__half--one on" data-veil="' + route.kind + '">' + icon(res ? 'user' : 'doc') + '<b>Drop to read it as ' + (res ? 'a resume' : 'a project description') + '</b><span>Its text is shown for checking before anything is added</span></div>';
      return;
    }
    v.innerHTML = '<div class="veil__half" data-veil="resume">' + icon('user') + '<b>Drop to read it as a resume</b><span>and see where it would rank in every project’s list</span></div><div class="veil__half" data-veil="project">' + icon('doc') + '<b>Drop to read it as a project description</b><span>and rank the resumes for it</span></div>';
  }
  function hideVeil() { dragDepth = 0; $('veil').hidden = true; $('veil').innerHTML = ''; }
  window.addEventListener('dragenter', e => { if (!hasFiles(e) || !S.overview) return; e.preventDefault(); dragDepth++; showVeil(); });
  window.addEventListener('dragover', e => {
    if (!hasFiles(e)) return; e.preventDefault();
    const half = e.target.closest && e.target.closest('[data-veil]');
    if (route.view !== 'add') $$($('veil'), '.veil__half').forEach(h => h.classList.toggle('on', h === half));
  });
  window.addEventListener('dragleave', () => { dragDepth = Math.max(0, dragDepth - 1); if (!dragDepth) hideVeil(); });
  window.addEventListener('drop', e => {
    if (!hasFiles(e)) return; e.preventDefault();
    const half = e.target.closest && e.target.closest('[data-veil]'), kind = route.view === 'add' ? route.kind : half ? half.dataset.veil : 'resume';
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
          // Offer only the kinds of file this server can read.
          $('file').accept = '.docx,.txt,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document' + (S.overview.pdf ? ',.pdf,application/pdf' : '');
          route = { view: null }; render();
          ensureFit();
        });
      }).catch(e => { P().innerHTML = '<div class="boot"><h1>Resume Matcher</h1>' + failure(e) + '<p class="meta">Start it from the project folder with <span class="pid">python -B -m app.server</span>, then reload this page.</p></div>'; });
    };
    wait();
  }
  boot();
})();
