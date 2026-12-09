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
    panel: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18"/>',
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
  // Invented project descriptions, named as projects; the fourth names no computing work, so nothing is ranked for it.
  const EXAMPLES = [
    ['Outcomes research with clinical data', 'A posting for a clinical data analyst','We are hiring a clinical data analyst for our outcomes research group. You will build statistical models and regression analyses on electronic health records, maintain our SQL database and data management pipeline, and write reproducible Python code. Experience with machine learning methods such as random forest is a plus. A degree in statistics, biostatistics or informatics is expected.'],
    ['Single-cell and proteomics analysis', 'A postdoc position in a tumour lab','The lab seeks a postdoctoral fellow to analyse single-cell RNA-seq and proteomics data from tumour samples. The role involves building bioinformatics analysis pipelines, differential expression analysis and statistical models of cohort data, working closely with wet-lab scientists. Familiarity with deep learning for image analysis of histology slides is welcome.'],
    ['MRI segmentation models', 'An engineering role on imaging models','We need an engineer to develop deep learning models for MRI image segmentation. You will own the training data pipeline, write production software in Python, run simulation studies to stress-test models, and work with time-series data from the scanners.'],
    ['Running a café shift', 'No computing work, so it is not ranked','Lead the morning shift at a busy neighbourhood café. You will open the shop, manage a team of four baristas, handle cash, order stock and keep customers happy.'],
    ['Longitudinal cohort study', 'A collaborator for survival analysis and clinical notes','We are looking for a collaborator on a longitudinal cohort study. The work needs survival analysis and mixed-effects regression, data management for a clinical research database, and natural language processing of clinical notes from electronic health records.']
  ];
  // Invented resumes, none of a real person. The third states a degree outside computing, so it is left out.
  const RESUMES = [
    ['Information science student', 'A master’s student who works with clinical data', 'Graduate Student Researcher\n\nSummary\nMaster\'s student in information science with two years of experience building data pipelines and machine learning models on clinical data.\n\nEducation\nMaster of Science, Information Science, University of Pittsburgh, expected 2027\nBachelor of Science, Computer Science, Penn State University, 2024\n\nExperience\nResearch Assistant, Department of Biomedical Informatics, 2025 to present\nBuilt a natural language processing pipeline that extracts medication mentions from clinical notes in electronic health records. Trained and evaluated deep learning and random forest classifiers in Python. Wrote SQL queries against a clinical research database and automated data management for a longitudinal cohort study.\n\nData Engineering Intern, regional health system, summer 2024\nDeveloped reproducible data pipelines and dashboards for patient outcomes. Ran regression analysis and survival analysis on registry data with R.\n\nSkills\nPython, R, SQL, machine learning, natural language processing, statistics, data visualization, Git, Linux, cloud computing'],
    ['Bioinformatics PhD student', 'A doctoral candidate in computational genomics', 'Doctoral Candidate\n\nEducation\nPhD, Bioinformatics, University of Pittsburgh, in progress\nBachelor of Science, Biology, minor in Statistics, 2021\n\nResearch Experience\nGraduate Researcher, computational genomics laboratory, 2021 to present\nAnalysed single-cell RNA-seq and proteomics data from tumor samples. Built bioinformatics analysis pipelines for differential gene expression, sequence alignment and quality control on a high performance computing cluster. Developed statistical models of gene expression and applied machine learning to predict treatment response. Trained a deep learning model for image analysis of histology slides.\n\nTeaching Assistant, introduction to biostatistics, 2022\n\nSkills\nR, Python, Bioconductor, Nextflow, genomics, proteomics, statistics, algorithms, data visualization'],
    ['Marketing graduate', 'A degree outside computing, which is left out','Marketing Coordinator\n\nSummary\nCreative marketing coordinator with four years of experience in brand campaigns, social media and event planning.\n\nEducation\nBachelor of Arts, Marketing, Ohio University, 2020\n\nExperience\nMarketing Coordinator, consumer goods company, 2020 to present\nPlanned and ran seasonal brand campaigns across social media and email. Managed relationships with agencies and vendors, tracked campaign budgets, and reported engagement data to the sales team. Worked with the engineering team on the product launch website.\n\nSkills\nCopywriting, social media, event planning, Excel, customer relationships'],
    ['Self-taught developer', 'No degree stated, included unless you leave those out', 'Software Developer\n\nSummary\nSelf-taught developer with six years of experience building web applications and data tools.\n\nExperience\nSoftware Developer, logistics startup, 2020 to present\nBuilt the backend services and database for a shipment tracking product in Python and SQL. Wrote data pipelines that clean and load sensor time-series data, and a dashboard for data visualization. Added a machine learning model that predicts delivery delays.\n\nFreelance Web Developer, 2018 to 2020\nDesigned and built websites and small web applications for local businesses.\n\nSkills\nPython, JavaScript, SQL, software engineering, databases, machine learning, Linux, Git']
  ];
  const NDCG = [['Exact terms only', 0.5738, 1], ['Meaning only', 0.6766, 0], ['50% exact, 50% meaning', 0.6890, 0.5], ['25% exact, 75% meaning', 0.7199, 0.25]];
  const MIXES = [[1, 'Exact terms only'], [0.5, '50% exact, 50% meaning'], [0.25, '25% exact, 75% meaning'], [0, 'Meaning only']];
  const SCORED = { 1: 0.5738, 0.5: 0.6890, 0.25: 0.7199, 0: 0.6766 };
  const DEFAULTS = { mode: 'allow_unknown', w: 0.25 };   // the settings a list is made with until someone changes them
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
  // The job title a resume opens with, for a heading. The store keeps it in lower case, so it is given a capital
  // and its common abbreviations are set in capitals. It is resume text, so it is masked like the rest.
  const ABBR = /\b(it|vp|svp|avp|evp|hr|qa|rn|lpn|cna|ceo|cfo|cto|coo|cio|mdm|ui|ux|sql|erp|sap|pc|cpa|pmo|crm|bi|etl|ehr|emr|ii|iii|iv)\b/gi;
  const jobTitle = t => t ? mask((t.charAt(0).toUpperCase() + t.slice(1)).replace(ABBR, a => a.toUpperCase()).replace(/\b(sr|jr)\b\.?/g, a => a.charAt(0).toUpperCase() + a.slice(1))) : '';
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
  const bar = (e, m) => '<span class="bar" title="Blue: exact terms. Orange: meaning."><i class="bar__e" style="width:' + (e * 100).toFixed(1) + '%"></i><i class="bar__m" style="width:' + (m * 100).toFixed(1) + '%"></i></span>';
  // A switch between two to four choices, after Sylph's "Slant" control: a bordered track, and one block of ink
  // under the chosen label whose inner edges are cut at a slant and which glides to the next choice as one shape.
  // Thin slanted lines part the choices the ink is not on. An option's third item is its tooltip.
  const seg = (name, options, value, label, cls) => '<span class="seg' + (cls ? ' ' + cls : '') + '" role="radiogroup" aria-label="' + esc(label) + '" data-seg="' + name + '">' +
    options.map(o => '<button type="button" role="radio" aria-checked="' + (String(o[0]) === String(value)) + '" data-v="' + o[0] + '"' + (o[2] ? ' title="' + esc(o[2]) + '"' : '') + '>' + o[1] + '</button>').join('') +
    options.slice(1).map(() => '<i class="seg__cut" aria-hidden="true"></i>').join('') + '<i class="seg__ink" aria-hidden="true"></i></span>';
  // A hand grade is a small circle, full, half or empty, so it cannot be read as a rank or a count.
  const GRADE = { 3: 'relevant', 1: 'partly relevant', 0: 'not relevant' };
  // How the ranking was checked (hand grades, nDCG@5, the comparison of rankers, the code behind each step) is
  // shown only when asked for: a visitor is here for the lists. "How it ranks" has the switch; ?eval in the
  // address turns it on for one visit without it.
  // Said on the first screen and on "How it ranks": who the resumes are is the first thing a visitor gets wrong.
  const SOURCE_SAY = 'The resumes are a public set of job seekers’ resumes, not Pitt students or applicants.';
  const EVAL_URL = /[?&]eval\b/.test(location.search);
  const evalOn = () => EVAL_URL || !!S.prefs.ev;
  const gradeMark = g => g == null || !evalOn() ? '' : '<span class="gr gr--' + g + '" role="img" aria-label="Graded ' + GRADE[g] + ' by hand" title="Graded ' + GRADE[g] + ' by hand"></span>';
  const keepMark = on => '<svg class="i bm' + (on ? ' bm--on' : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + G.kept + '</svg>';
  const P = () => $('page');
  // Where your resume would rank, as a plain figure in one style everywhere; a top-five place is marked in your colour.
  const yrTag = rank => '<span class="yr' + (rank <= 5 ? ' yr--top' : '') + '">' + ord(rank) + '</span>';
  // A project in any list: its title, then "institute · department" (one of the two where the list is grouped by the other).
  const projSub = (p, grouped) => [grouped === 'institute' ? '' : instLabel(p.agency), deptOf(p.dept)].filter(Boolean).join(' · ');
  // The score mix in words, so each figure says what it is: "25% exact, 75% meaning".
  const mixShort = w => w === 1 ? 'exact terms only' : w === 0 ? 'meaning only' : Math.round(w * 100) + '% exact, ' + Math.round((1 - w) * 100) + '% meaning';
  const atDefaults = () => S.prefs.mode === DEFAULTS.mode && S.prefs.w === DEFAULTS.w;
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
  // A grant's best place for your resume among its listings: { rank, id, year }.
  function bestOf(items, ranks) {
    let best = null;
    items.forEach(p => { const r = ranks && ranks[p.id]; if (r && (!best || r < best.rank)) best = { rank: r, id: p.id, year: p.year }; });
    return best;
  }
  const yearLabel = p => (p.year || '') + (isSupp(p.id) ? ' supplement' : '') + (!p.yours && S.grants && phased(twins(p.id)) ? ' ' + activityOf(p.id) : '');
  // Titles sort on their words: "(2/2) Randomized…" and "2025 Pittsburgh…" go under R and P.
  const sortKey = t => norm(t).replace(/^(\d+ \d+ |\d{4} )+/, '');

  let serverRun = '';
  function api(path, body) {
    const options = body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {};
    return fetch('/api/' + path, options).then(reply => reply.json().then(data => {
      // Each answer names the run of the server it came from. A new name means a restart: what this browser
      // added is gone from it, and the page says so now, not at the next reload.
      const run = reply.headers.get('X-Started');
      if (run && serverRun && run !== serverRun) { serverRun = run; setTimeout(recheck, 0); }
      else if (run) serverRun = run;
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
      // "Master’s and bachelor’s in computer science"; the word "degrees" only where no field follows.
      const named = levels.length > 1 ? andList(levels.map((k, i) => i ? DEGREE[k].toLowerCase().replace(' degree', '') : DEGREE[k].replace(' degree', ''))) + (fields.length ? '' : ' degrees') : DEGREE[levels[0]] || 'Degree';
      return named + (fields.length ? ' in ' + andList(fields) : '');
    }
    if (r.reason === 'PASS_DEGREE_UNKNOWN' || r.reason === 'RESUME_NO_DEGREE_FOUND') return 'No degree stated';
    if (r.reason === 'PASS_SKILL_EVIDENCE') return 'No computing degree; tools listed';
    if (r.reason === 'PASS' || r.reason == null) return 'No degree stated';
    return 'Degree outside computing';
  }
  // Why a resume is left out of every list, in a sentence.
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
    browse: { q: '', scope: 'computational', area: '', graded: false, sort: (store('rm.prefs') || {}).sort || 'institute', scroll: 0 },
    grants: {},                            // grant number -> every listing of it, by fiscal year
    gradedIds: {},                         // listings with hand grades
    removed: store('rm.removed') || [],    // ids this browser removed, so a stale address can say so
    list: null,                            // the last list a project was opened from: { label, back, ids }, for stepping through it
    found: {},                             // what the server found for a typed query, by query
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
  // The resume shown in every list. While the chosen one is lost to the server, the latest one still held stands in.
  const activeId = () => {
    if (S.active && isHeld(S.active)) return S.active;
    const r = S.held ? mineOf('resume').filter(m => S.held[m.id]).pop() : null;
    return r ? r.id : null;
  };
  const isKept = (id, rid) => !!(S.kept[id] && S.kept[id].items[rid]);
  const keptCount = () => Object.keys(S.kept).reduce((n, k) => n + Object.keys(S.kept[k].items).length, 0);
  const fitKey = id => id + '|' + S.prefs.mode + '|' + S.prefs.w;
  const savePrefs = () => store('rm.prefs', S.prefs);
  function resumeLabel(m, held) {
    const h = held || (S.held && S.held[m.id]);
    return h ? degreeLine({ degrees: h.degrees, fields: h.fields, reason: h.passes && h.passes.allow_unknown ? 'PASS' : 'RESUME_NO_STEM_DEGREE' }) : '';
  }

  // A pasted project's title is the start of its text; when its first line reads as a title, that line is shown instead.
  function titleLine(text) {
    const line = text ? (text.split('\n').map(l => l.trim()).filter(Boolean)[0] || '') : '';
    return line.length >= 12 && line.length <= 150 && !/[.!?:;,]$/.test(line) ? line : '';
  }
  const headLine = id => { const m = findMine(id); return m ? titleLine(m.text) : ''; };
  // What an added item is called on the page: a resume by its name, a project by its title.
  const shownName = m => m.kind === 'project' ? titleLine(m.text) || (S.byId[m.id] && S.byId[m.id].title) || m.name : m.name;
  // What the rail calls it: a resume by its name; a project by its title while the server holds it, else by the
  // short name it was added under (its file name), as its greyed row on Yours does.
  const railName = m => m.kind === 'resume' ? m.name : S.byId[m.id] && !(S.held && !S.held[m.id]) ? S.byId[m.id].title : m.name || shownName(m);
  // In a band or a note, that short name, on one line; the whole title shows on hover.
  const nm = m => '<span class="nm" title="' + esc(shownName(m)) + '">' + esc(m.name || shownName(m)) + '</span>';
  // This browser's own random token. The server counts who holds a pasted text, so that two people who added
  // the same text (the examples are the same for everyone) each keep it until they remove it themselves.
  let holderToken = '';
  function holder() {
    if (!holderToken) holderToken = store('rm.holder') || '';
    if (!/^[A-Za-z0-9_-]{8,64}$/.test(holderToken)) {
      const bytes = new Uint8Array(16);
      if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(bytes); else for (let i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256);
      holderToken = Array.from(bytes).map(b => ('0' + b.toString(16)).slice(-2)).join('');
      store('rm.holder', holderToken);
    }
    return holderToken;
  }
  function setProjects(rows) {
    // A hosted server holds everyone's pasted projects; show only the ones this browser added.
    const mine = {}; S.mine.forEach(m => { mine[m.id] = m; });
    S.projects = rows.filter(p => !p.yours || mine[p.id]);
    S.byId = {}; S.grants = {}; S.gradedIds = {}; S._grantTotal = null; S.found = {};
    ((S.overview && S.overview.graded) || []).forEach(g => { S.gradedIds[g.id] = true; });
    S.projects.forEach(p => {
      if (p.yours && headLine(p.id)) p.title = headLine(p.id);
      S.byId[p.id] = p;
      p._t = norm(p.title);
      p._k = sortKey(p.title);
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
    return api('mine?ids=' + ids.map(enc).join(',') + '&holder=' + holder()).then(list => {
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
    const of = fmt(c.listed) + ' projects';
    if (!c.top5) return (c.top20 ? 'Top 20 in ' + fmt(c.top20) + ' of ' + of : 'Outside the top 20 in all ' + of) + '; its best place is ' + ord(c.best.rank);
    return (c.first ? 'First in ' + many(c.first, 'project') + ', top 5 in ' + fmt(c.top5) : 'Top 5 in ' + many(c.top5, 'project')) + ' and top 20 in ' + fmt(c.top20) + ', of ' + of;
  }

  /* ---------- the rail: the way in, the pages, what is yours, recent projects ---------- */
  function drawRail() {
    const v = route.view, o = S.overview;
    const resumes = mineOf('resume'), projects = mineOf('project'), act = activeId();
    const item = m => {
      const lost = S.held && !S.held[m.id], resume = m.kind === 'resume', on = resume && m.id === act;
      const here = (resume && v === 'placed' && route.id === m.id) || (!resume && v === 'project' && route.id === m.id);
      const title = railName(m);
      // A held resume is its name alone (its degree line was cut past use here; its own page has it whole).
      // Under anything else, one line that stays put: that it is lost, or what kind of thing it is.
      const sub = lost ? 'No longer on the server' : resume ? '' : S.byId[m.id] && !S.byId[m.id].computational ? 'Project, not ranked' : 'Project';
      const mark = '<span class="yi__mark' + (on ? ' yi__mark--on' : '') + '"' + (on && resumes.length > 1 ? ' title="Shown in every project’s list"' : '') + '>' + icon(resume ? 'user' : 'doc') + '</span>';
      // A long title is cut at two lines; the whole of it shows on hover.
      const body = '<span class="yi__body"><b title="' + esc(title) + '">' + esc(title) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span>';
      return lost ? '<div class="yi yi--lost">' + mark + body + '</div>'
        : '<a class="yi' + (on ? ' yi--on' : '') + '" href="' + (resume ? '#/r/' + enc(m.id) : href(m.id)) + '"' + (here ? ' aria-current="page"' : '') + '>' + mark + body + '</a>';
    };
    const recent = S.recent.filter(id => S.byId[id] && !S.byId[id].yours).slice(0, 5);
    const n = keptCount();
    // Folded, the menu is a strip of icons (each named on hover) and the page has the width; wide, it reads as before.
    const slim = !!S.prefs.slim;
    document.documentElement.classList.toggle('slim', slim);
    const link = (to, label, here, extra, ic) => '<a class="rl-link" href="' + to + '"' + (here ? ' aria-current="page"' : '') + (slim ? ' title="' + label + '" aria-label="' + label + '"' : '') + '>' + icon(ic, 'rl-ic') + '<span class="rl-t">' + label + '</span>' + (extra || '') + '</a>';
    $('rail').innerHTML =
      '<div class="rtop"><a class="brand" href="#/"' + (slim ? ' title="Resume Matcher" aria-label="Resume Matcher"' : '') + '><span class="brand__mark" aria-hidden="true"><i></i><i></i></span><span class="rl-t">Resume Matcher</span></a>' +
        '<button type="button" class="iconbtn rfold" data-fold aria-expanded="' + !slim + '" aria-label="' + (slim ? 'Show the menu' : 'Fold the menu away') + '" title="' + (slim ? 'Show the menu' : 'Fold the menu away') + '">' + icon('panel') + '</button></div>' +
      '<button type="button" class="find" data-jump title="Find a project (press /)"' + (slim ? ' aria-label="Find a project"' : '') + '><span class="find__l">' + icon('search') + '<span class="rl-t">Find a project</span></span></button>' +
      '<a class="addb" href="#/add/' + (resumes.length ? 'project' : 'resume') + '" data-drop-kind="resume"' + (slim ? ' title="Add a resume or project" aria-label="Add a resume or project"' : '') + '>' + icon('upload') + '<span class="rl-t">Add a resume or project</span></a>' +
      '<nav class="rnav" aria-label="Pages">' +
        (S.mine.length ? link('#/', 'Yours', v === 'home', '<span class="count">' + S.mine.length + '</span>', 'user').replace('rl-link"', 'rl-link rl-link--yours"') : '') +
        // Unfiltered: the menu's link does not come back to a kind or a filter picked earlier.
        link('#/projects', 'All projects', v === 'browse', '', 'list') +
        link('#/shortlist', 'Shortlist', v === 'short', n ? '<span class="count" id="badge">' + n + '</span>' : '', 'kept') +
        link('#/how', 'How it ranks', v === 'how', '', 'book') + '</nav>' +
      // Yours is a place only once something is in it.
      (S.mine.length ? '<nav class="rgroup" aria-label="Yours"><h2 class="rgroup__h"><a href="#/"' + (v === 'home' ? ' aria-current="page"' : '') + '>Yours</a></h2>' + resumes.concat(projects).map(item).join('') + '</nav>' : '') +
      (recent.length ? '<nav class="rgroup" aria-label="Recent projects"><h2 class="rgroup__h">Recent</h2>' + recent.map(id => '<a class="ri" href="' + href(id) + '"' + (v === 'project' && grantKey(route.id || '') === grantKey(id) ? ' aria-current="page"' : '') + ' title="' + esc(S.byId[id].title) + '"><span>' + esc(S.byId[id].title) + '</span></a>').join('') + '</nav>' : '') +
      (o && o.hosted ? '<div class="rfoot"><p class="rfoot__note">Resume text has contact details removed but is not anonymous. Do not copy or share it.</p><form method="post" action="/logout"><button type="submit" class="rl-link rl-link--btn">Sign out</button></form></div>' : '');
  }
  // What this browser added and the server no longer holds: said once, here, without guessing at the cause.
  function drawBanner() {
    const gone = lostItems();
    const again = gone.filter(m => m.text);
    $('banner').innerHTML = gone.length ? '<div class="banner" role="status">' + icon('alert') + '<p>' + (gone.length === 1 ? '<b>' + nm(gone[0]) + '</b> is no longer on the server.' : '<b>' + many(gone.length, 'of your items', 'of your items') + '</b> are no longer on the server.') + '</p>' +
      // Its buttons are plain: the band already stands out, and the page keeps its one ink action.
      (again.length ? '<button type="button" class="btn btn--sm" data-readd>' + icon('redo') + 'Add ' + (gone.length === 1 ? 'it' : 'them') + ' again</button>' : '') +
      '<button type="button" class="btn btn--sm" data-forget>Remove' + (gone.length === 1 ? '' : ' them') + '</button></div>' : '';
  }

  /* ---------- routes ---------- */
  function parse() {
    const parts = location.hash.replace(/^#\/?/, '').split('/').map(x => { try { return decodeURIComponent(x); } catch (e) { return x; } });
    const a = parts[0], b = parts[1];
    if (a === 'p' && b) return { view: 'project', id: b, rid: parts[2] === 'r' ? parts[3] : null, vs: parts[2] === 'r' && parts[4] === 'vs' ? parts[5] : null, side: parts[2] === 'r' && parts[4] === 'side', cmp: parts[2] === 'compare' };
    if (a === 'add') return { view: 'add', kind: b === 'project' ? 'project' : 'resume' };
    if (a === 'new') return { view: 'add', kind: b === 'resume' ? 'resume' : 'project' };
    if ((a === 'r' || a === 'fit') && b) return { view: 'placed', id: b };
    if (a === 'projects') return { view: 'browse' };
    if (a === 'shortlist') return { view: 'short' };
    if (a === 'how') return { view: 'how', id: b || null };
    return { view: 'home' };
  }
  function render() {
    const next = parse(), prev = route;
    if (prev.view === 'browse') S.browse.scroll = $('main').scrollTop;
    // A file that could not be read is forgotten once the form is left.
    if (prev.view === 'add' && (next.view !== 'add' || next.kind !== prev.kind) && S.draft[prev.kind].error) S.draft[prev.kind] = { text: S.draft[prev.kind].text, file: null, error: '' };
    route = next;
    // The tab says which page it is; a project's own title is added when it has loaded.
    const named = { add: 'Add a resume or project', browse: 'All projects', short: 'Shortlist', how: 'How it ranks', placed: (findMine(next.id) || {}).name }[next.view];
    document.title = (named ? named + ' · ' : '') + 'Resume Matcher';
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
      '<p>Add a resume to see where it ranks among ' + fmt(S.overview.resumes) + ' resumes for ' + fmt(n) + ' NIH projects at Pitt that involve computing, or add a project to see which resumes fit it.</p>' +
      '<p class="home__src">' + SOURCE_SAY + '</p></header>' +
      '<section class="bring" data-drop-kind="resume" aria-label="Add your own">' +
        '<div class="bring__acts"><div class="bring__one"><button type="button" class="btn btn--ink btn--lg" data-choose="resume">' + icon('upload') + 'Choose a resume</button><a class="link link--quiet" href="#/add/resume" aria-label="or paste a resume">or paste</a></div>' +
          '<div class="bring__one"><button type="button" class="btn btn--lg" data-choose="project">Choose a project description</button><a class="link link--quiet" href="#/add/project" aria-label="or paste a project description">or paste</a></div></div>' +
        '<p class="bring__fine">' + fileKinds() + ', or drop a file anywhere on the page. You can remove it at any time.</p>' +
      '</section>' +
      (graded.length ? '<section class="home__more"><h2>' + (evalOn() ? 'Or open one of ' + (['', 'one', 'two', 'three', 'four', 'five'][graded.length] || graded.length) + ' projects whose top resumes were graded by hand:' : 'Or open a project:') + '</h2>' +
        '<ul class="starts">' + graded.map(g => { const p = by[g.id]; return '<li><a class="start" href="' + href(g.id) + '"><b>' + esc(p.title) + '</b><small>' + esc(projSub(p)) + '</small></a></li>'; }).join('') + '</ul></section>' : '') +
      '<p class="home__links"><a class="more" href="#/projects">Browse all ' + fmt(n) + ' projects' + icon('arrow') + '</a></p></div>';
  }
  // The kinds of file this server reads; a copy that cannot read PDFs says so, since most resumes are PDFs.
  const fileKinds = () => S.overview && S.overview.pdf ? '.pdf, .docx or .txt' : '.docx or .txt (PDF not yet)';
  // How many computational projects there are, each grant once however many fiscal years NIH lists it for.
  function grantTotal() {
    if (S._grantTotal == null) S._grantTotal = Object.keys(S.grants).filter(k => S.grants[k].some(p => p.computational)).length;
    return S._grantTotal;
  }
  // Yours: each thing added is its name, one line of what it is, its result in a sentence (the way to the full list), and Remove.
  function drawDesk() {
    const resumes = mineOf('resume'), projects = mineOf('project'), act = activeId();
    const fit = S.fit && act && S.fit.key === fitKey(act) ? S.fit : null;
    const counted = fit && fit.counts && fit.ranks ? grantCounts(fit.ranks) : null;
    const several = resumes.filter(m => isHeld(m.id)).length > 1;
    // Something the server lost is a greyed row with no buttons: the band above has the two that apply.
    const remove = m => '<button type="button" class="btn btn--sm btn--quiet" data-remove="' + esc(m.id) + '" aria-label="Remove ' + esc(m.name) + '">Remove</button>';
    const rrow = m => {
      const held = isHeld(m.id), on = m.id === act, to = '#/r/' + enc(m.id);
      const result = !held ? '' : on && counted && counted.best ? '<a class="mi__fit" href="' + to + '">' + placesLine(counted) + icon('arrow') + '</a>'
        : on && fit && !fit.counts ? '<a class="mi__fit" href="' + to + '">Not ranked for any project' + icon('arrow') + '</a>'
        : on ? '<i class="sk" style="width:340px"></i>' : '<a class="mi__fit" href="' + to + '">See where it ranks' + icon('arrow') + '</a>';
      // With more than one resume held, the one shown in every project's list carries the yellow edge.
      return '<li class="mi' + (held ? '' : ' mi--lost') + (on && several ? ' mi--on' : '') + '"><div class="mi__top"><span class="mi__name">' + esc(m.name) + '</span>' +
          (held ? '<span class="mi__acts">' + (several && !on ? '<button type="button" class="btn btn--sm" data-activate="' + esc(m.id) + '">Show it in project lists</button>' : '') + remove(m) + '</span>' : '') + '</div>' +
        (held ? '<p class="mi__sub">' + esc(resumeLabel(m)) + '</p>' + result : '') + '</li>';
    };
    const prow = m => {
      const held = isHeld(m.id), p = S.byId[m.id], pool = S.overview.pools[S.prefs.mode] + (act && S.held[act] && S.held[act].passes[S.prefs.mode] ? 1 : 0);
      return '<li class="mi' + (held ? '' : ' mi--lost') + '"><div class="mi__top"><span class="mi__name">' + esc(held && p ? p.title : m.name) + '</span>' +
          (held ? '<span class="mi__acts">' + remove(m) + '</span>' : '') + '</div>' +
        (held && p ? '<a class="mi__fit" href="' + href(m.id) + '">' + (p.computational ? fmt(pool) + ' resumes ranked for it' : 'Not ranked: names no computing work') + icon('arrow') + '</a>' : '') + '</li>';
    };
    const none = '<p class="dsec__none">None yet.</p>';
    // Beside the lists: where the resume shown in project lists ranks best. A row is its rank, the title and the institute.
    const am = act ? findMine(act) : null, best = counted ? byPlace(counted.rows, fit).slice(0, 8) : [];
    const sideHead = '<h2>Where ' + (several && am ? esc(am.name) : 'it') + ' ranks best</h2>';
    const side = am && best.length ? '<aside class="dside">' + sideHead + '<ol class="dlist">' + best.map(b => {
        const p = S.byId[b.id];
        return '<li><a class="drow" href="' + href(b.id, act) + '">' + yrTag(b.rank) + '<span class="drow__body"><b>' + esc(p.title) + '</b><small>' + esc([instLabel(p.agency), awardNo(p)].filter(Boolean).join(' · ')) + '</small></span></a></li>';
      }).join('') + '</ol><a class="more" href="#/projects" data-sort-rank>All projects by its rank' + icon('arrow') + '</a></aside>'
      : am && !fit ? '<aside class="dside">' + sideHead + '<i class="sk"></i><i class="sk"></i><i class="sk" style="width:60%"></i></aside>' : '';
    P().innerHTML = '<div class="desk' + (side ? ' desk--two' : '') + '"><h1>Yours</h1><div class="desk__main">' +
      '<section class="dsec"><h2>Resumes</h2>' + (resumes.length ? '<ul class="mlist">' + resumes.slice().reverse().map(rrow).join('') + '</ul>' : none) + '</section>' +
      (projects.length ? '<section class="dsec"><h2>Projects</h2><ul class="mlist">' + projects.slice().reverse().map(prow).join('') + '</ul></section>' : '') + '</div>' + side + '</div>';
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
          // The invented examples, behind one menu; it opens upward, since it sits at the foot of the form.
          '<div class="egs"><button type="button" class="st__btn" data-pop="eg" aria-expanded="false" aria-controls="pop-eg">Try an example' + caret + '</button>' +
            '<div class="pop pop--up" id="pop-eg" role="menu" aria-label="Invented examples" hidden><div class="pop__opts pop__opts--plain">' + egs.map((e, i) => '<button type="button" role="menuitem" class="eg" data-eg="' + i + '"><span class="pop__name">' + esc(e[0]) + '</span><span class="pop__fig">' + esc(e[1]) + '</span></button>').join('') + '</div></div></div>' +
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
    // The form's one filled button is Add once there is text; until then it is this one.
    $('filebar').innerHTML = f ? '<span class="filebar__f">' + icon('doc') + '<b>' + esc(f.name) + '</b></span>' +
        '<span class="filebar__acts"><button type="button" class="btn btn--sm" data-choose="' + kind + '">Replace</button><button type="button" class="btn btn--sm btn--quiet" data-unfile>Clear</button></span>' +
        (d.error ? '<p class="filebar__err" role="alert">' + esc(d.error) + '</p>' : '')
      : '<button type="button" class="btn' + (d.text.trim() ? '' : ' btn--ink') + '" data-choose="' + kind + '">' + icon('upload') + 'Choose a file</button><span class="filebar__hint">' + fileKinds() + ', or drop it here</span>';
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
  // Nothing is shown until there is text; then what was found in it, and the button that adds it.
  function drawReading(got) {
    const el = $('a-read'), res = route.kind === 'resume', mode = S.prefs.mode;
    // Until there is text, one quiet line says what this side is for.
    if (!got || got.empty) { el.innerHTML = '<p class="add__wait">What the ranker reads in the text shows here: ' + (res ? 'the degree it states and the terms it recognises.' : 'the kinds of computing work it names and the terms it recognises.') + '</p>'; return; }
    const row = (name, value) => '<div class="rd"><dt>' + name + '</dt><dd>' + value + '</dd></div>';
    let rows, say = '';
    if (res) {
      const line = degreeLine({ degrees: got.degrees, fields: got.fields, reason: got.reasons[mode] });
      rows = row('Degree', line === 'No degree stated' ? 'None stated' : esc(line)) + row('Terms it shares with some project', fmt(got.terms));
      // A degree outside computing is left out at either setting; no degree stated, only at "left out".
      if (!got.passes[mode]) say = got.reasons[mode] === 'RESUME_NO_STEM_DEGREE' ? gateSays(got.reasons[mode]) + ' It can still be added, but it is not ranked at either setting.' : 'It states no degree, so it is left out at this setting. It can still be added.';
    } else {
      // Your resume, when one is shown in project lists and is ranked, is ranked for this project too.
      const act = activeId(), pool = S.overview.pools[mode] + (act && S.held[act] && S.held[act].passes[mode] ? 1 : 0);
      rows = (got.computational ? row('Will rank', many(pool, 'resume')) : '') +
        row('Kinds of work', got.signals.length ? got.signals.map(k => '<span title="Found in: ' + esc((got.evidence[k] || []).join(', ')) + '">' + AREAS[k] + '</span>').join('<br>') : 'None named') +
        row('Terms found that projects use', got.terms.length ? '<button type="button" class="link" data-more="more-read">' + fmt(got.terms.length) + '</button><span id="more-read" class="chips" hidden>' + got.terms.map(t => '<span class="chip' + (got.usable.indexOf(t) < 0 ? ' chip--miss" title="In no resume' : '') + '">' + esc(t) + '</span>').join('') + '</span>' : 'None; it would be ranked on meaning alone');
      if (!got.computational) say = 'It names no computing work, so no resumes would be ranked for it. Name the methods, tools or data the work involves.';
    }
    el.innerHTML = '<h2>What gets read</h2><dl class="rds">' + rows + '</dl>' + (say ? '<p class="add__say">' + say + '</p>' : '') +
      '<div class="add__go"><button type="button" class="btn btn--ink btn--lg" id="a-go">' + (res ? 'Add this resume' : 'Add this project') + '</button>' +
      '<p class="add__fine">' + (res ? 'Emails, phone numbers and addresses are removed; names are not. ' : '') + 'It is held in this browser and in the site’s memory until you remove it or the site restarts, and it is not listed for other visitors.</p><div id="a-fail"></div></div>';
    const choose = $('filebar') && $('filebar').querySelector('.btn--ink'); if (choose) choose.classList.remove('btn--ink');
  }
  // A pasted item is named by its first line when that reads as a name or title.
  function firstLine(text, kind) {
    const line = (text.split('\n').map(l => l.trim()).filter(Boolean)[0] || '').replace(/\s+/g, ' ');
    return line.length >= 4 && line.length <= 60 && !/[.!?;,]$/.test(line) ? line : kind === 'resume' ? 'Pasted resume' : 'Pasted project';
  }
  // Adds a text as a resume or a project, lists it as this browser's, and opens its result.
  function addText(kind, text, name) {
    const done = id => {
      S.mine = S.mine.filter(m => m.id !== id).concat([{ id: id, kind: kind, name: name, text: text.length <= KEEP_TEXT ? text : '', added: Date.now() }]);
      saveMine();
      S.draft[kind] = { text: '', file: null, error: '' };
    };
    const after = () => checkMine().then(() => api('projects')).then(rows => { setProjects(rows); });
    // An add can be taken straight back: the message that confirms it carries Undo, which removes it again.
    const added = id => { const m = findMine(id); if (m) toast('Added “' + nm(m) + '”.', 'Undo', () => removeItem(id)); };
    return kind === 'resume'
      ? api('resume-add', { text: text, holder: holder() }).then(r => { done(r.id); S.active = r.id; store('rm.active', r.id); S.fit = null; return after().then(() => { location.hash = '#/r/' + enc(r.id); added(r.id); }); })
      : api('match', { text: text, holder: holder() }).then(m => { done(m.id); return after().then(() => { location.hash = href(m.id); added(m.id); }); });
  }
  function addItem() {
    const kind = route.kind, text = $('a-text').value, button = $('a-go'), d = S.draft[kind];
    const egText = (kind === 'resume' ? RESUMES : EXAMPLES).filter(e => e[2] === text)[0];
    const name = d.file && !d.error ? d.file.name : egText ? egText[0] + (kind === 'resume' ? ' (example)' : '') : firstLine(text, kind);
    button.setAttribute('data-busy', ''); button.disabled = true; button.textContent = 'Adding';
    addText(kind, text, name).catch(e => {
      if (!$('a-go')) return;
      button.removeAttribute('data-busy'); button.disabled = false; button.textContent = kind === 'resume' ? 'Add this resume' : 'Add this project';
      $('a-fail').innerHTML = failure(e);
    });
  }
  // A file chosen or dropped goes straight to its result. It stops at the form only when the person has to know
  // something first: the file could not be read, or what was read would not be ranked.
  function takeFile(file, kind) {
    const quiet = () => { if (!toastDo) { clearTimeout(toastTimer); $('toast').hidden = true; } };
    const toForm = draft => {
      S.draft[kind] = draft; quiet();
      if (route.view !== 'add' || route.kind !== kind) location.hash = '#/add/' + kind;
      else { $('a-text').value = draft.text; drawFilebar(); reading(true); }
    };
    const fail = message => toForm({ text: S.draft[kind].text, file: { name: file.name }, error: message });
    if (file.size > 4000000) { fail('That file is too large (4 MB at most).'); return; }
    toast('Reading ' + esc(file.name) + ' …');
    const reader = new FileReader();
    reader.onerror = () => fail('That file could not be opened.');
    reader.onload = () => {
      const data = String(reader.result).split(',')[1] || '';
      api('extract', { name: file.name, data: data }).then(got => api(kind === 'resume' ? 'resume-read' : 'read', { text: got.text }).then(read => {
        if (read.empty) { fail('No text could be read from that file.'); return; }
        if (!(kind === 'resume' ? read.passes[S.prefs.mode] : read.computational)) { toForm({ text: got.text, file: { name: got.name }, error: '' }); return; }
        return addText(kind, got.text, got.name).then(quiet);
      })).catch(e => fail(e.message));
    };
    reader.readAsDataURL(file);
  }
  function removeItem(id) {
    const m = findMine(id); if (!m) return Promise.resolve();
    const wasActive = S.active === id, keptWas = S.kept[id];
    const gone = () => {
      S.mine = S.mine.filter(x => x.id !== id); saveMine();
      // A removed project takes its shortlist with it; undoing the removal brings both back.
      if (keptWas) { delete S.kept[id]; store('rm.kept', S.kept); }
      S.removed = [id].concat(S.removed.filter(x => x !== id)).slice(0, 40); store('rm.removed', S.removed);
      if (S.active === id) { const next = mineOf('resume').filter(x => isHeld(x.id)).pop(); S.active = next ? next.id : null; store('rm.active', S.active); S.fit = null; }
      if (S.held) delete S.held[id];
      if (m.text) toast('Removed “' + nm(m) + '”.', 'Undo', () => { if (keptWas) { S.kept[id] = keptWas; store('rm.kept', S.kept); } return undoRemove(m, wasActive); });
    };
    return api(m.kind === 'resume' ? 'resume-remove' : 'match-remove', { id: id, holder: holder() }).catch(() => {}).then(() => { gone(); return api('projects'); }).then(rows => setProjects(rows), () => {}).then(() => {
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
    return api(m.kind === 'resume' ? 'resume-add' : 'match', { text: m.text, holder: holder() }).then(r => {
      S.mine = S.mine.concat([Object.assign({}, m, { id: r.id })]); saveMine();
      S.removed = S.removed.filter(x => x !== m.id); store('rm.removed', S.removed);
      if (wasActive || (m.kind === 'resume' && !activeId())) { S.active = r.id; store('rm.active', r.id); S.fit = null; }
      return checkMine().then(() => api('projects')).then(rows => {
        setProjects(rows); toast('“' + nm(m) + '” is back.');
        route = { view: null }; render(); ensureFit();
      });
    }).catch(e => toast('It could not be added again: ' + esc(e.message)));
  }
  function readd(ids) {
    const items = S.mine.filter(m => ids.indexOf(m.id) >= 0 && m.text);
    return Promise.all(items.map(m => api(m.kind === 'resume' ? 'resume-add' : 'match', { text: m.text, holder: holder() }).then(r => {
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
    P().innerHTML = '<div class="placed" id="placed"><header class="plh" id="plh"><i class="sk sk--title"></i></header><div id="pl-body"></div></div>';
    loadPlaced();
  }
  // The file's name in a small line, and under it the answer as the page's heading.
  function drawPlacedHead() {
    const f = lastFit, id = route.id, m = findMine(id), c = f.counts && f.ranks ? grantCounts(f.ranks) : null;
    // Which resume is shown in project lists only needs saying when there is more than one.
    const several = mineOf('resume').filter(x => isHeld(x.id)).length > 1;
    $('plh').innerHTML = '<div class="plh__main"><p class="plh__name"><span id="pl-name">' + esc(m ? m.name : 'Your resume') + '</span>' + (m ? '<button type="button" class="link link--quiet" data-rename="' + esc(id) + '">Rename</button>' : '') + '</p>' +
      '<h1>' + (c && c.best ? placesLine(c) : 'Not ranked for any project') + '</h1></div>' +
      '<div class="plh__acts">' + (!several ? '' : activeId() === id ? '<span class="mi__state">Shown in every project’s list</span>' : '<button type="button" class="btn" data-activate="' + esc(id) + '">Show it in project lists</button>') +
      (m ? '<button type="button" class="btn btn--sm" data-remove="' + esc(id) + '">Remove this resume</button>' : '') + '</div>';
  }
  // A setting's menu, open in place under its button. figs names the column of figures, when it needs a name.
  const caret = '<svg class="i st__caret" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  // bare: the menu's button already says what it is, so it has no heading of its own.
  function pop(name, label, options, value, figs, bare, lead) {
    return '<div class="pop" id="pop-' + name + '" role="dialog" aria-label="' + esc(label) + '" hidden>' + (lead || '') + (bare && !figs ? '' : '<p class="pop__h"><span>' + (bare ? '' : label) + '</span>' + (figs ? '<small>' + figs + '</small>' : '') + '</p>') +
      '<div class="pop__opts" role="radiogroup" aria-label="' + esc(label) + '" data-seg="' + name + '">' + options.map(o => '<button type="button" role="radio" aria-checked="' + (String(o[0]) === String(value)) + '" data-v="' + o[0] + '"><span class="pop__dot" aria-hidden="true"></span><span class="pop__name">' + o[1] + '</span><span class="pop__fig">' + o[2] + '</span></button>').join('') + '</div></div>';
  }
  const mixName = w => w === 1 ? 'Exact terms only' : w === 0 ? 'Meaning only' : pct(w) + ' exact, ' + pct(1 - w) + ' meaning';
  // The degree setting's menu; a choice's count includes your resume when it passes at that setting.
  function modePop(value, extraPasses) {
    const pools = S.overview.pools, n = k => fmt(pools[k] + (extraPasses && extraPasses[k] ? 1 : 0)) + ' ranked';
    // Leaving them out moves the others too, which reads as a fault unless the menu says why.
    return pop('mode', 'Resumes that state no degree', [['allow_unknown', 'Included', n('allow_unknown')], ['strict', 'Left out', n('strict')]], value, '', true,
      '<p class="pop__say">Resumes that state no degree at all. Leaving them out can reorder the rest: how rare a term is, and the scale each score is put on, are worked out on the resumes that remain.</p>');
  }
  function mixPop(value) {
    const best = Math.max.apply(null, MIXES.map(m => SCORED[m[0]]));
    // Above the four measured mixes, the same setting as a slider: the list re-ranks while it is dragged.
    const at = Math.round(value * 100);
    const slider = '<div class="mixs"><input type="range" id="mix-range" class="mixs__r" min="0" max="100" step="5" value="' + at + '" style="--n:' + value + '" aria-label="Share of the score given to exact terms" aria-valuetext="' + mixName(value) + '">' +
      // Each end carries its colour: blue grows from the left as the thumb moves toward exact terms, as in a row's bar.
      '<p class="mixs__ends" aria-hidden="true"><span><i class="sw sw--m"></i>Meaning only</span><span>Exact terms only<i class="sw sw--e"></i></span></p></div>';
    // The four measured mixes run in the slider's order, meaning only first.
    return pop('w', 'Score mix', MIXES.slice().reverse().map(m => [m[0], mixName(m[0]), evalOn() ? SCORED[m[0]].toFixed(2) + (SCORED[m[0]] === best ? ' <b>best</b>' : '') : '']), value, evalOn() ? 'mean nDCG@5' : '', true, slider);
  }
  // The two settings, the same on a project and on a resume's page: each opens the menu it always did,
  // and says Reset only while it is not the default.
  function setsHTML(extraPasses) {
    const reset = k => S.prefs[k] === DEFAULTS[k] ? '' : '<button type="button" class="link link--quiet" data-reset="' + k + '">Reset</button>';
    // Each setting is on the page as the control itself, nothing to open first. The mix is a slider that re-ranks
    // while it is dragged; its track is the score's own bar, exact terms then meaning, and each end says its share.
    const pools = S.overview.pools, n = k => fmt(pools[k] + (extraPasses && extraPasses[k] ? 1 : 0)) + ' resumes ranked', w = S.prefs.w;
    return '<div class="knob knob--mix"><span class="knob__k" title="How much of the score comes from each side">Score mix</span>' +
        '<span class="mixs" data-mixfig title="' + mixFig(w) + '"><span class="mixs__end mixs__end--e"><i class="sw sw--e"></i>exact terms <b data-mixe>' + pct(w) + '</b></span>' +
        '<input type="range" id="mix-range" class="mixs__r" min="0" max="100" step="5" value="' + Math.round(w * 100) + '" style="--n:' + w + '" aria-label="Share of the score given to exact terms" aria-valuetext="' + mixName(w) + '">' +
        '<span class="mixs__end mixs__end--m"><b data-mixm>' + pct(1 - w) + '</b> meaning<i class="sw sw--m"></i></span></span>' + reset('w') + '</div>' +
      '<div class="knob"><span class="knob__k" title="Whether resumes that state no degree are ranked">No degree stated</span>' +
        seg('mode', [['allow_unknown', 'Included', n('allow_unknown')], ['strict', 'Left out', n('strict')]], S.prefs.mode, 'Resumes that state no degree') + reset('mode') + '</div>';
  }
  // The mix's mean score over every listing, where it is one of the four that were measured: the slider's tooltip.
  function mixFig(w) {
    if (!evalOn() || SCORED[w] === undefined) return '';
    const best = Math.max.apply(null, MIXES.map(m => SCORED[m[0]]));
    return 'Mean nDCG@5 over every graded listing: ' + SCORED[w].toFixed(2) + (SCORED[w] === best ? ', the best of the four mixes measured' : '');
  }
  // Every switch's ink is cut to the chosen label once the switch is on the page. `moved` is the switch just
  // pressed: its ink glides there, 220 ms on the page's easing, as one shape (the clip path is animated).
  const SLANT = 5;
  function placeSegs(moved) {
    $$(document, '.seg').forEach(g => {
      const ink = g.querySelector('.seg__ink'), bs = $$(g, 'button'), at = bs.findIndex(b => b.getAttribute('aria-checked') === 'true');
      if (!ink || !ink.offsetWidth) return;
      if (at < 0) { g.classList.remove('is-placed'); delete g.dataset.shape; return; }
      const wide = ink.offsetWidth, high = ink.offsetHeight, l = bs[at].offsetLeft, r = l + bs[at].offsetWidth, k = SLANT * high / 30;
      // Straight at the two ends of the track, slanted everywhere else.
      const fl = Math.min(1, Math.max(0, l / (2 * SLANT))), fr = Math.min(1, Math.max(0, (wide - r) / (2 * SLANT)));
      const next = 'polygon(' + (l + k * fl) + 'px 0px, ' + (r + k * fr) + 'px 0px, ' + (r - k * fr) + 'px ' + high + 'px, ' + (l - k * fl) + 'px ' + high + 'px)';
      const from = g.dataset.shape;
      if (from === next) return;
      g.dataset.shape = next; ink.style.clipPath = next; g.classList.add('is-placed');
      $$(g, '.seg__cut').forEach((c, i) => { c.style.left = (bs[i].offsetLeft + bs[i].offsetWidth - 0.5) + 'px'; c.style.opacity = i === at || i === at - 1 ? 0 : 1; });
      if (g !== moved || !from || !ink.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      ink.getAnimations().forEach(x => x.cancel());
      ink.animate([{ clipPath: from }, { clipPath: next }], { duration: 220, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
    });
  }
  // "Show 10 · 20" at the foot of a list: the other lengths it can be shown at.
  const showHTML = (name, sizes, now) => '<p class="showmore">Showing ' + now + '<span class="sep">·</span>Show ' + sizes.filter(n => n !== now).map(n => '<button type="button" class="link link--quiet" data-show="' + name + '" data-n="' + n + '">' + n + '</button>').join('<span class="sep">·</span>') + '</p>';
  // An added item this browser removed stays removed here, though the server may still hold its text for
  // another browser that added the same (everyone is offered the same examples).
  const dropped = id => !findMine(id) && S.removed.indexOf(id) >= 0;
  const gone = () => { const e = new Error('Removed.'); e.missing = true; return Promise.reject(e); };
  function loadPlaced() {
    const id = route.id;
    (dropped(id) ? gone() : api('fit?id=' + enc(id) + '&top=50&mode=' + S.prefs.mode + '&w=' + S.prefs.w + '&all=1')).then(f => {
      if (route.view !== 'placed' || route.id !== id) return;
      lastFit = f;
      if (id === activeId()) { S.fit = Object.assign(f, { key: fitKey(id) }); drawRail(); }
      drawPlacedHead();
      const g = f.reading, sets = '<div class="sets">' + setsHTML(g.passes) + '</div>';
      if (!g.passes[f.mode]) {
        $('pl-body').innerHTML = '<p class="pl__say">' + gateSays(g.reasons[f.mode]) + ' Resumes like this are left out before anything is scored.</p>' + sets + readHTML(f);
        return;
      }
      // Each project once, at the year where it ranks better; opening a row opens that year.
      const top = S.prefs.ptop || 10, k = grantCounts(f.ranks), detail = {};
      f.results.forEach(p => { detail[p.id] = p; });
      const rows = byPlace(k.rows, f).slice(0, top);
      S.list = { label: 'Where ' + ((findMine(id) || {}).name || 'your resume') + ' ranks best', back: '#/r/' + enc(id), ids: rows.map(b => grantKey(b.id)), hrefs: rows.map(b => href(b.id, id)) };
      $('pl-body').innerHTML = bandsHTML(k) + sets +
        '<section class="pls"><h2>Where it ranks best</h2>' +
        '<ol class="plist">' + rows.map(b => {
          const p = S.byId[b.id], d = detail[b.id];
          const shares = d ? (d.top_terms && d.top_terms.length ? 'shares ' + d.top_terms.join(', ') : 'shares none of its terms') : '';
          return '<li><a class="prow" href="' + href(b.id, f.id) + '"><span class="prow__body"><b>' + esc(p.title) + '</b><small>' + esc([instLabel(p.agency), awardNo(p), shares].filter(Boolean).join(' · ')) + '</small></span>' + yrTag(b.rank) + '</a></li>';
        }).join('') + '</ol>' + showHTML('ptop', [10, 20, 50], top) + '</section>' + readHTML(f);
    }).catch(e => {
      if (route.view !== 'placed' || route.id !== id) return;
      const removed = !findMine(id) && S.removed.indexOf(id) >= 0;
      $('plh').innerHTML = e.missing ? '<div class="plh__main"><h1>' + esc((findMine(id) || {}).name || (removed ? 'Resume removed' : 'Resume not found')) + '</h1><p class="meta">' + (removed ? 'You removed this resume.' : 'It may have been removed, or the address may be wrong.') + ' <a class="link" href="#/">Back to the start</a></p></div>' : failure(e, true);
      if (e.missing) checkMine().then(() => { drawRail(); drawBanner(); });
    });
  }
  // How many projects put it at each depth of the list, as one bar read left to right.
  function bandsHTML(k) {
    const n = k.listed || 1, bands = [[k.first, '1st', 'b1'], [k.top5 - k.first, '2nd to 5th', 'b2'], [k.top20 - k.top5, '6th to 20th', 'b3'], [k.top100 - k.top20, '21st to 100th', 'b4'], [k.listed - k.top100, 'Below 100th', 'b5']];
    return '<figure class="bands"><div class="bands__bar" role="img" aria-label="' + esc(bands.map(b => b[1] + ': ' + b[0]).join(', ')) + '">' +
      // The bar stands alone under the heading that counts the same projects; each part says what it is on hover.
      bands.map(b => b[0] ? '<i class="' + b[2] + '" style="flex-grow:' + b[0] + '" title="' + b[1] + ': ' + many(b[0], 'project') + '"></i>' : '').join('') + '</div>' +
      // The same in words, for a reader who cannot hover: its place in every project, in bands.
      '<figcaption class="bands__key">Its place in each of the ' + fmt(k.listed) + ' projects: ' + bands.filter(b => b[0]).map(b => '<span><i class="' + b[2] + '"></i>' + b[1].replace(/^B/, 'b') + ', ' + fmt(b[0]) + '</span>').join('') + '</figcaption></figure>';
  }
  function readHTML(f) {
    const g = f.reading;
    return '<details class="fine"><summary>What was read from it</summary><ul class="prose">' +
      '<li>' + (g.degrees.length ? esc(degreeLine({ degrees: g.degrees, fields: g.fields })) + ', read in its ' + (g.scope === 'education_section' ? 'education section' : 'text') + '.' : 'No degree was found in it.') + '</li>' +
      '<li>' + many(g.terms, 'recognised term') + ' in ' + many(g.words, 'word') + '.</li>' +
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
      // Nothing between the heading and the first row; the grades' key and the list lengths come after the last.
      '<div class="pgrid" id="pgrid"><section class="listcol" id="listcol" aria-label="Ranked resumes">' +
        // The list's head and foot stay put; only the rows between them scroll.
        '<div class="lkey" id="lkey" hidden></div>' +
        '<div class="lscroll" id="lscroll"><div id="you"></div><ol class="rl" id="rl"></ol></div><div class="lfoot" id="lfoot"></div></section>' +
      '<section class="detail" id="detail" aria-live="polite"></section></div></div>';
    load();
    function load() {
      Promise.allSettled([dropped(id) ? gone() : api('subject?id=' + enc(id)), rankRequest(route.rid), baseRequest()]).then(got => {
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
          // One this browser still lists is lost, not removed: the page says what the band says, and the band has the way back.
          const lost = findMine(id), removed = !lost && S.removed.indexOf(id) >= 0;
          $('proj').innerHTML = '<div class="ph"><div class="ph__row"><div class="ph__main">' + (e.missing ? '<h1 class="ph__title">' + (lost ? esc(shownName(lost)) : removed ? 'Project removed' : 'Project not found') + '</h1><p class="ph__meta ph__meta--say">' +
            (lost ? 'This project is no longer on the server.' : (removed ? 'You removed this project description.' : /^m-/.test(id) ? 'It is no longer on the server.' : 'There is no project with the number ' + esc(id) + '.') + ' <a class="link" href="#/">Back to the start</a>') + '</p>' : failure(e, true)) + '</div></div></div>';
          if (e.missing && lost) checkMine().then(() => { drawRail(); drawBanner(); });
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
        drawHead(); drawYou(); drawList(false); drawRail();
        showDetail(true);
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
    headWatch.observe($('ph').querySelector('.ph__title') || $('ph'));
  }
  function drawPbar() {
    const s = W.subject, open = W.rid ? rows().filter(x => x.id === W.rid)[0] : null;
    $('pbar').innerHTML = '<a href="' + href(W.id) + '"><b>' + esc(s.title) + '</b>' + (s.yours ? '' : '<span>' + esc(yearLabel(S.byId[W.id] || s)) + '</span>') + '</a>' +
      (open ? '<span class="pbar__r">' + (open.yours ? 'Your resume' : 'Resume ' + esc(open.id)) + ', ' + ord(open.rank) + ' of ' + fmt(W.rank.counts.pool) + '</span>' : '');
  }
  // The year, on the meta line. A grant listed for more than one year gets a small switch: the open year,
  // the graded one, and your rank in each.
  function yearsHTML() {
    const s = W.subject, all = twins(W.id);
    if (s.yours) return '';
    if (all.length < 2) { const y = (S.byId[W.id] || {}).year; return y ? '<span title="The fiscal year NIH lists this grant for">NIH listing ' + esc(String(y)) + '</span>' : ''; }
    const fit = S.fit && W.extra && W.extra === activeId() && S.fit.key === fitKey(W.extra) ? S.fit : null;
    // The open year's rank is the list's own, so the switch and the list always agree; the other years wait for the placement.
    const mine = W.extra && W.extra === activeId() ? rows().filter(x => x.yours)[0] : null;
    // Two listings with the same words (two supplements of one year) are numbered, so the chips can be told apart.
    const labels = all.map(yearLabel), names = labels.map((l, i) => labels.filter(x => x === l).length > 1 ? l + ' ' + (labels.slice(0, i).filter(x => x === l).length + 1) : l);
    const why = 'NIH lists a grant once for each fiscal year, and a supplement (an extra award on the same grant) apart. Each listing is ranked on its own, from its own abstract and terms, so the list can differ between them.';
    return '<span class="years__lab" title="' + why + '">NIH listing</span><span class="years" role="group" aria-label="NIH’s listings of this grant, by fiscal year">' + all.map((p, i) => {
      const here = p.id === W.id, r = here && mine ? mine.rank : fit && fit.ranks ? fit.ranks[p.id] : null;
      return '<a class="years__y" href="' + href(p.id) + '"' + (here ? ' aria-current="page"' : '') + ' title="' + esc(p.id) + '. ' + why + '">' + esc(names[i]) +
        // A year that ranks nobody says so only from a year that does; on that year's own page the line below says it once.
        (S.gradedIds[p.id] && evalOn() ? '<small>graded by hand</small>' : '') + (!p.computational ? (W.rank.computational ? '<small>not ranked</small>' : '') : r ? '<small class="years__you" title="Your resume’s rank">' + ord(r) + '</small>' : '') + '</a>';
    }).join('') + '</span>';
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
  // The same list at the default settings, fetched once a setting differs: a changed list says where each resume was.
  function baseRequest() {
    if (atDefaults()) return Promise.resolve();
    const key = W.id + '|' + (W.extra || '');
    if (W.base && W.base.key === key) return Promise.resolve();
    return api('rank?id=' + enc(W.id) + '&top=20&mode=' + DEFAULTS.mode + '&w=' + DEFAULTS.w + (W.extra ? '&extra=' + enc(W.extra) : '')).then(base => {
      if (!W || W.id + '|' + (W.extra || '') !== key) return;
      const ranks = {}; (base.results || []).forEach(x => { ranks[x.id] = x.rank; });
      W.base = { key: key, ranks: ranks, top: 20 };
    }, () => {});
  }
  // The heading, one line of what the project is, and one quiet line of how its list was made.
  function drawHead() {
    const s = W.subject, m = findMine(s.id), several = twins(s.id).length > 1;
    // The head is drawn again when a slide of the score mix ends: its menu stays open, with the slider still in hand.
    const sliding = document.activeElement && document.activeElement.id === 'mix-range';
    // The heading and, beside it, the way to the three rankers. What the project is (institute, department, grant
    // number) is the heading's tooltip and the first line of its description, not a line of its own here.
    const meta = s.yours ? '<p class="ph__meta dots"><span class="dots__in"><span><span class="youtag">Yours</span></span>' + (m ? '<span>' + esc(m.name) + '</span>' : '') + '</span></p>' : '';
    $('ph').innerHTML = stepHTML() + '<div class="ph__row"><div class="ph__main"><h1 class="ph__title" title="' + esc(aboutLine().join(' · ')) + '">' + esc(s.title) + '</h1>' + meta + '</div>' +
      // A grant listed in more than one year carries the switch between its listings at the heading's right.
      '<div class="ph__acts">' + (several && !s.yours ? yearsHTML() : '') + cmpLink() + (s.yours ? '<button type="button" class="btn btn--sm" data-remove="' + esc(s.id) + '">Remove this project</button>' : '') + '</div></div>' + setLine();
    $('pgrid').classList.toggle('pgrid--solo', !W.rank.computational);
    const key = $('lkey'); if (key) { key.hidden = !W.rank.computational; key.innerHTML = W.rank.computational ? keyHTML() : ''; }
    drawPbar(); watchHead();
    document.title = (s.yours && m ? m.name : s.title) + ' · Resume Matcher';
    if (sliding && $('mix-range')) $('mix-range').focus();
    placeSegs();
    // Your rank in the grant's other years comes from the placement in every list, once it is in.
    if (several && W.extra && W.extra === activeId() && !(S.fit && S.fit.key === fitKey(W.extra))) ensureFit().then(f => { if (f && W && W.subject === s) drawHead(); });
  }
  // How many resumes are ranked, the two settings, and the way to the five steps and to the three rankers.
  function setLine() {
    const s = W.subject, r = W.rank;
    if (!r.computational) return '<p class="sets sets--none">Not ranked: the description names no computing work.' + (s.yours ? ' Name the methods, tools or data the work involves and add it again.' : '') + ' <a class="link link--quiet sets__why" href="#/how/' + enc(W.id) + '">See the nine kinds of computing work' + icon('arrow') + '</a></p>';
    const held = W.extra && S.held ? S.held[W.extra] : null;
    // One row: the two settings.
    return '<div class="sets" id="sets">' + setsHTML(held && held.passes) + '</div>';
  }
  // The list's own head, which stays put while the rows scroll: what the list is (its count, and a question mark
  // that opens the five steps) and how many rows it shows.
  function keyHTML() {
    const r = W.rank;
    return '<div class="knob--n"><span class="sets__n"><b>' + fmt(r.counts.pool) + '</b> of ' + fmt(r.counts.collection + (W.extra ? 1 : 0)) + ' resumes ranked</span>' +
        '<button type="button" class="qb" data-made aria-expanded="' + !!W.made + '" aria-controls="made" aria-label="How this list was made" title="How this list was made">?</button>' +
        '<div class="made" id="made" role="dialog" aria-label="How this list was made"' + (W.made ? '' : ' hidden') + '><h3 class="made__h">How this list was made</h3>' + madeHTML() + '</div></div>' +
      '<div class="lkey__show"><span class="knob__k">Show</span>' + seg('top', [[5, '5'], [10, '10'], [20, '20']], S.prefs.top, 'How many resumes to show') + '</div>';
  }
  // What the project is, in one quiet line: its institute, department, grant number and, for a single listing, its year.
  // It heads the description, and is the heading's tooltip.
  function aboutLine() {
    const s = W.subject; if (s.yours) return [];
    return [instLabel(s.agency), deptOf(s.dept), s.id].concat(twins(s.id).length > 1 ? [] : (S.byId[W.id] || {}).year ? ['NIH listing ' + (S.byId[W.id] || {}).year] : []).filter(Boolean);
  }
  // The way to the three rankers side by side: a button of its own beside the project's line, in the rankers' colours.
  const cmpLink = () => W.rank.computational && (evalOn() || route.cmp) ? '<a class="cmpb" href="' + href(W.id) + '/compare"' + (route.cmp ? ' aria-current="page"' : '') + ' title="Compare the three rankers: exact terms only, the score mix, and meaning only"><span class="cmpb__g" aria-hidden="true"><i></i><i></i><i></i></span>Compare 3 rankers' + icon('arrow') + '</a>' : '';
  // The five steps, with what each did for this project. Closed until asked for.
  function madeHTML() {
    const s = W.subject, r = W.rank, c = r.counts, w = r.weight, total = c.collection + (W.extra ? 1 : 0);
    const li = (name, text) => '<li><b>' + name + '</b><span>' + text + '</span></li>';
    return '<ol class="made__steps">' +
      li('The project', 'Names ' + esc(andList(s.signals.map(k => AREAS[k].toLowerCase()))) + ', so resumes are ranked for it.') +
      li('The resumes', fmt(c.pool) + ' of ' + fmt(total) + ' are ranked: those that state a computing degree' + (r.mode === 'strict' ? '.' : ', and those that state no degree.')) +
      li('<i class="sw sw--e"></i>Exact terms', w === 0 ? 'Not used at this mix.' : fmt(c.exact) + ' resumes share a term with the project. ' + fmt(c.terms_in_resumes) + ' of its ' + fmt(c.terms) + ' terms appear in some resume.') +
      li('<i class="sw sw--m"></i>Meaning', w === 1 ? 'Not used at this mix.' : 'All ' + fmt(c.meaning) + ' are compared with the description as a whole' + (r.best_cosine == null ? '.' : '; the closest has a similarity of ' + r.best_cosine.toFixed(2) + '.')) +
      li('Score mix', w === 1 ? 'Exact terms only, then sorted.' : w === 0 ? 'Meaning only, then sorted.' : pct(w) + ' exact terms and ' + pct(1 - w) + ' meaning, then sorted.') +
      '</ol><a class="link link--quiet" href="#/how/' + enc(W.id) + '">Follow this project through each step' + icon('arrow') + '</a>';
  }
  // Under the last row: the hand grades' key and score on one line, the other list lengths, and, with more
  // than one resume held, which of them the list shows. With your resume in the top five it has no grade,
  // so the score is given for the list without it.
  function drawFoot() {
    const r = W.rank, g = evalOn() && r.graded, el = $('lfoot'); if (!el) return;
    if (!r.computational) { el.innerHTML = ''; return; }
    const mine = mineOf('resume').filter(x => isHeld(x.id));
    const pick = W.extra && mine.length > 1 ? '<label class="lfoot__pick"><span>Your resume</span><select id="you-pick" aria-label="Which of your resumes to show in the list">' + mine.map(x => '<option value="' + esc(x.id) + '"' + (x.id === W.extra ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('') + '</select></label>' : '';
    const line = say => {
      // The key is the three marks alone (the year above says "graded by hand"), so the score stays on its line
      // even when it has to say that yours is not counted.
      el.innerHTML = (g ? '<p class="grades"><span class="grades__key" title="Grades given by hand">' + gradeMark(3) + 'relevant ' + gradeMark(1) + 'partly ' + gradeMark(0) + 'not</span><span id="ndcg">' + say + '</span></p>' : '') +
        (pick ? '<div class="lfoot__row">' + pick + '</div>' : '');
    };
    if (!g) { line(''); return; }
    if (g.ndcg5 != null) { line('nDCG@5 ' + g.ndcg5.toFixed(2)); return; }
    const mineTop = r.results.slice(0, 5).some(x => x.yours);
    if (!mineTop) { line('no nDCG@5: ' + many(g.ungraded, 'resume') + ' in the top five ' + (g.ungraded === 1 ? 'has' : 'have') + ' no grade'); return; }
    const want = W.id + '|' + r.mode + '|' + r.weight;
    const fill = v => line(v == null ? 'no nDCG@5 for this list' : 'nDCG@5 ' + v.toFixed(2) + ', yours not counted');
    if (W.plain && W.plain.key === want) { fill(W.plain.v); return; }
    line('nDCG@5 …');
    api('rank?id=' + enc(W.id) + '&top=5&mode=' + r.mode + '&w=' + r.weight).then(plain => {
      if (!W || W.id + '|' + W.rank.mode + '|' + W.rank.weight !== want) return;
      W.plain = { key: want, v: plain.graded ? plain.graded.ndcg5 : null }; fill(W.plain.v);
    }, () => fill(null));
  }
  // The pinned yellow row at its true rank is the statement. Words are needed only when it is not in the list at all.
  function drawYou() {
    const r = W.rank, el = $('you');
    const row = W.extra && r.computational ? rows().filter(x => x.yours)[0] : null;
    if (!W.extra || !r.computational || row) { el.innerHTML = ''; return; }
    const m = findMine(W.extra);
    el.innerHTML = '<p class="you" role="note"><b>' + esc(m ? m.name : 'Your resume') + '</b> is not ranked here. ' + gateSays(r.mine_out) + '</p>';
  }
  // A resume, the same in every list: its rank, the degree it states as the headline, the terms it shares as
  // the quiet second line (which tells apart two rows with the same degree), and its hand grade.
  // Terms with a dot between them; where the line wraps, no dot is left at either end of a line.
  const termsLine = x => dotted((x.top_terms || []).map(tt => tt.term));
  // lead is a note that stands before the terms ("was 3rd", "new").
  const dotted = (terms, lead) => '<span class="dots dots--tight"><span class="dots__in">' + (lead ? '<span class="row__was">' + lead + '</span>' : '') +
    (terms.length ? terms.map(t => '<span>' + esc(t) + '</span>').join('') : '<span>' + (lead ? 'none of the project’s terms' : 'None of the project’s terms; placed on meaning') + '</span>') + '</span></span>';
  function rowHTML(x) {
    const w = W.rank.weight, on = W.rid === x.id, m = x.yours ? findMine(x.id) : null;
    // While a setting differs from its default: where this resume ranks at the defaults, when not here.
    const b = W.base && !atDefaults() && !x.yours && x.rank <= W.base.top ? W.base : null, was = b ? b.ranks[x.id] : null;
    const note = !b ? '' : was === undefined ? 'was 20+' : was !== x.rank ? 'was ' + ord(was) : '';
    // A row reads in three short lines. Which resume it is: the job title it opens with. Why it may be ranked: the
    // degree the gate read. Why it ranks here: the project's terms it contains, in the colour of the exact-terms score.
    const job = x.yours ? '' : jobTitle(x.title), deg = esc(degreeLine(x));
    const who = x.yours ? '<b class="row__yours">Yours</b>' + (m ? esc(m.name) : 'your resume') : job ? esc(job) : deg;
    const terms = (x.top_terms || []).map(tt => '<i class="tchip">' + esc(tt.term) + '</i>').join(''), rest = (x.found || 0) - (x.top_terms || []).length;
    const why = terms ? '<span class="row__lab">shares</span>' + terms + (rest > 0 ? '<span class="row__more" title="' + fmt(x.found) + ' of the project’s terms appear in this resume">+' + fmt(rest) + '</span>' : '')
      : '<span class="row__lab">' + (w === 1 ? 'None of the project’s terms' : 'None of the project’s terms; placed on meaning') + '</span>';
    // While two resumes are compared, a row picks the one to compare with.
    const to = route.vs && W.rid && x.id !== W.rid ? href(W.id, W.rid) + '/vs/' + enc(x.id) : href(W.id, x.id);
    return '<li class="row' + (x.yours ? ' row--you' : '') + '" data-id="' + esc(x.id) + '"' + (on ? ' data-on' : '') + (route.vs === x.id ? ' data-vs' : '') + '>' +
      '<a class="row__a" href="' + to + '" aria-label="' + (x.yours ? 'Your resume' : 'Resume ' + esc(x.id) + (job ? ', ' + esc(job) : '')) + ', ranked ' + x.rank +'">' +
        // Where it was stands first on the quiet line, so the rank column is one width whether or not a setting has changed.
        '<span class="row__rank"><b>' + fmt(x.rank) + '</b>' + (note ? '<small class="row__was" title="Its rank at the default settings">' + note + '</small>' : '') + '</span>' +
        '<span class="row__body"><span class="row__who"' + (x.yours ? '' : ' title="Resume ' + esc(x.id) + '"') + '>' + who + '</span>' +
          (x.yours || job ? '<span class="row__deg" title="' + deg + '">' + deg + '</span>' : '') + '</span>' +
        '<span class="row__score" title="The score, 0 to 1: exact terms, then meaning">' + (W.rank.graded && evalOn() ? '<span class="row__gr">' + gradeMark(x.grade) + '</span>' : '') + bar(w * x.exact, (1 - w) * x.meaning) + '</span>' +
        // The terms run the row's full width, under the score.
        '<span class="row__terms" title="The project’s terms this resume contains; the three that count most">' + why + '</span></a>' +
      (x.yours ? '<span class="row__k"></span>' : '<button type="button" class="keep" data-keep="' + esc(x.id) + '" aria-pressed="' + isKept(W.id, x.id) + '" aria-label="Shortlist resume ' + esc(x.id) + '" title="Add to the shortlist, or take off it (K)">' + keepMark(isKept(W.id, x.id)) + '</button>') + '</li>';
  }
  function drawList(moved) {
    const list = $('rl'), r = W.rank, before = {};
    drawFoot();
    $('lkey').hidden = !r.computational;
    if (!r.computational) { list.innerHTML = ''; return; }
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches, olds = [];
    if (moved) $$(list, '.row').forEach(el => { if (el.classList.contains('row--gone')) return; before[el.dataset.id] = el.getBoundingClientRect().top; olds.push({ id: el.dataset.id, top: el.offsetTop, el: el }); });
    const below = [r.also, r.mine].filter(Boolean).sort((a, b) => a.rank - b.rank);
    // A project's list arrives once, row after row; after that its rows only move.
    const arrives = list.dataset.of !== W.id; list.dataset.of = W.id;
    list.innerHTML = r.results.map(rowHTML).join('') + (below.length ? '<li class="rl__gap" aria-hidden="true"></li>' + below.map(rowHTML).join('') : '');
    const lit = list.querySelector('.row[data-on]'); if (lit && !moved) lit.scrollIntoView({ block: 'nearest' });
    if (still) return;
    if (!moved) { if (arrives) $$(list, '.row').forEach((el, i) => { el.style.setProperty('--i', Math.min(i, 10)); el.classList.add('enter'); }); return; }
    // Rows glide from where they were to where they now rank; a row new to the list rises in after its neighbours
    // have started to move, and a row that left fades out where it stood.
    const here = {}; let fresh = 0;
    $$(list, '.row').forEach(el => {
      here[el.dataset.id] = true;
      const was = before[el.dataset.id];
      if (was === undefined) { el.style.setProperty('--i', Math.min(fresh++, 10)); el.classList.add('fresh'); return; }
      const delta = was - el.getBoundingClientRect().top;
      if (!delta) return;
      el.style.transform = 'translateY(' + delta + 'px)';
      requestAnimationFrame(() => { el.classList.add('flip'); el.style.transform = ''; });
      setTimeout(() => el.classList.remove('flip'), 460);
    });
    olds.filter(o => !here[o.id]).slice(0, 12).forEach(o => {
      const g = o.el; g.classList.remove('flip', 'fresh', 'enter'); g.classList.add('row--gone'); g.style.transform = ''; g.style.top = o.top + 'px'; g.setAttribute('aria-hidden', 'true'); g.removeAttribute('data-on');
      list.appendChild(g); setTimeout(() => g.remove(), 240);
    });
  }
  // The newest ranking asked for; an older answer that arrives after it is dropped.
  let rankSeq = 0;
  // The score mix under the slider's thumb: only the list, its foot and the setting's own words are drawn again,
  // so the menu stays under the hand. One request at a time; the thumb's last place is asked for when it answers.
  const slide = { busy: false, next: null };
  function slideMix(w) {
    S.prefs.w = w; savePrefs(); S.fit = null;
    const range = $('mix-range');
    range.style.setProperty('--n', w); range.setAttribute('aria-valuetext', mixName(w));
    const e = document.querySelector('[data-mixe]'), m = document.querySelector('[data-mixm]'); if (e) e.textContent = pct(w); if (m) m.textContent = pct(1 - w);
    const fig = document.querySelector('[data-mixfig]'); if (fig) fig.title = mixFig(w);
    if (route.view !== 'project' || !W || !W.rank) return;     // a resume's own page is placed in every project again: on release only
    if (slide.busy) { slide.next = w; return; }
    slide.busy = true; slide.next = null;
    const id = W.id, seq = ++rankSeq;
    Promise.all([rankRequest(W.rid), baseRequest()]).then(got => {
      if (W && W.id === id && seq === rankSeq) { W.rank = got[0]; drawYou(); drawList(true); }
    }, () => {}).then(() => {
      slide.busy = false; const next = slide.next; slide.next = null;
      // Let go while this was on its way: the whole page is brought up to date now, at the mix the thumb was left on.
      if (slide.settle) { slide.settle = false; rerank(); } else if (next !== null && next !== w) slideMix(next);
    });
  }
  // The thumb was let go: the head, an opened resume and a comparison follow the list. A ranking still on its
  // way from the slide would be the newer request and hide this one's answer, so this waits for it.
  function settleMix(w) {
    S.prefs.w = w; savePrefs(); slide.next = null;
    if (slide.busy) slide.settle = true; else rerank();
  }
  function rerank() {
    S.fit = null;
    if (route.view === 'placed') { loadPlaced(); return; }
    if (!W || !W.rank) return;
    const id = W.id, seq = ++rankSeq;
    Promise.all([rankRequest(W.rid), baseRequest()]).then(got => {
      if (!W || W.id !== id || seq !== rankSeq) return;
      W.rank = got[0]; drawYou(); drawList(true);
      // The year switch and the settings line carry ranks and counts, so the head is drawn again (showDetail draws it).
      if (route.cmp) { drawHead(); showCompare(); } else if (W.rid) showDetail(true); else drawHead();
    }).catch(e => { $('ph').insertAdjacentHTML('beforeend', failure(e)); });
  }
  function briefHTML() {
    const s = W.subject, r = W.rank, body = sentences(s.abstract), lead = body.splice(0, 2).join(' '), paras = [];
    for (let i = 0; i < body.length; i += 4) paras.push('<p>' + esc(body.slice(i, i + 4).join(' ').trim()) + '</p>');
    const stopped = !r.computational && s.yours ? '<p class="bsec"><a class="btn btn--sm" href="#/add/project">Write another description</a></p>' : '';
    const nolex = r.computational && s.yours && !s.terms.length ? '<p class="bsec bsec--say">Ranked on meaning only: no recognised term appears word for word in this text.</p>' : '';
    const all = s.terms_in_resumes, first = all.slice(0, 12), more = all.slice(12), n = s.terms.length;
    const kinds = s.signals.length ? '<section class="bsec"><h3>Kinds of computing work it names</h3><dl class="kindlist">' + s.signals.map(k => '<div><dt>' + AREAS[k] + '</dt><dd>' + esc((s.evidence[k] || []).join(', ')) + '</dd></div>').join('') + '</dl></section>' : '';
    const terms = r.computational && all.length ? '<section class="bsec"><h3>' + (s.yours ? 'Terms found in it' : 'Terms NIH assigned to it') + ' <small>' + fmt(all.length) + ' of its ' + fmt(n) + ' appear in some resume; the rarest count most</small></h3><div class="chips">' + first.map(t => '<span class="chip">' + esc(t) + '</span>').join('') +
        (more.length ? '<span id="more-terms" class="chips chips--in" hidden>' + more.map(t => '<span class="chip">' + esc(t) + '</span>').join('') + '</span><button type="button" class="chip chip--more" data-more="more-terms">' + fmt(more.length) + ' more</button>' : '') + '</div></section>' : '';
    // The description is what a newcomer reads; what the ranker took from it waits behind one closed line,
    // and one quiet line says that the rows open.
    return '<article class="brief" id="pane-brief">' + stopped + nolex +
      // What to do next comes first; the whole description follows, with nothing to open.
      (r.computational ? '<p class="brief__say">' + icon('arrow') + 'Click a resume to see why it ranked there.</p>' : '') +
      '<section class="bsec"><h3>Description</h3>' + (aboutLine().length ? '<p class="brief__about dots"><span class="dots__in">' + aboutLine().map(x => '<span>' + esc(x) + '</span>').join('') + '</span></p>' : '') + '<p class="lead">' + esc(lead.trim()) + '</p>' + (paras.length ? '<div class="rest" id="more-rest">' + paras.join('') + '</div>' : '') + '</section>' +
      (terms || kinds ? '<details class="fine reads"><summary>What the ranker reads from this project</summary>' + terms + kinds + '</details>' : '') + '</article>';
  }
  // The whole description in paragraphs, as the project's page breaks it: two sentences, then four at a time.
  function descParas() {
    const body = sentences(W.subject.abstract), out = [body.splice(0, 2).join(' ').trim()];
    for (let i = 0; i < body.length; i += 4) out.push(body.slice(i, i + 4).join(' ').trim());
    return out.filter(Boolean);
  }
  // At the top of an opened resume: the description one click away, closed until asked for, and the way to both at once.
  function descStrip(d) {
    return '<div class="pdrow"><details class="fine pdesc" id="pdesc"' + (W.descOpen ? ' open' : '') + '><summary>Project description</summary>' +
      '<div class="pdesc__body">' + descParas().map(p => '<p>' + esc(p) + '</p>').join('') + '</div></details>' +
      '<a class="link link--quiet pdrow__side" href="' + href(W.id, d.id) + '/side" title="The whole description and the whole resume in two columns">Side by side with the resume' + icon('arrow') + '</a></div>';
  }
  // The description and the whole resume in two columns that scroll apart. The terms of the project found in the
  // resume are marked in it, and in the description wherever the same words occur (NIH assigns terms apart from
  // the abstract, so some never do).
  function sideHTML(d, r) {
    const c = W.rank.counts, kept = isKept(W.id, d.id), e = d.education;
    const words = d.found.map(f => f.term).sort((a, b) => b.length - a.length).map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/[\s-]+/g, '[\\s-]+'));
    const re = words.length ? new RegExp('\\b(' + words.join('|') + ')\\b', 'gi') : null;
    let hits = 0;
    const para = p => '<p>' + (re ? p.split(re).map((x, i) => i % 2 ? (hits++, '<mark>' + esc(x) + '</mark>') : esc(x)).join('') : esc(p)) + '</p>';
    const desc = descParas().map(para).join('');
    const n = d.found.length;
    const say = !n ? 'This resume shares none of the project’s terms word for word, so nothing is marked.'
      : '<mark>Marked</mark> in ' + (hits ? 'both columns' : 'the resume') + ': ' + (n === 1 ? 'the one term' : 'the ' + fmt(n) + ' terms') + ' of the project that this resume shares' + (hits ? ', wherever the words occur.' : '. None occurs word for word in the description: NIH assigns a project’s terms apart from its abstract.');
    const who = (d.yours ? 'Your resume' : 'Resume <span class="pid">' + esc(d.id) + '</span>') + ', ' + ord(r.rank) + ' of ' + fmt(c.pool);
    return '<article class="why why--side' + (d.yours ? ' why--you' : '') + '" id="pane-sheet" aria-label="The project description beside the whole resume" tabindex="-1">' +
      '<header class="wh"><div class="wh__id"><h2>' + who + '</h2><p>' + esc(degreeLine({ degrees: d.gate.degrees, fields: d.gate.fields, reason: d.gate.reason })) + '</p></div>' +
        '<div class="wh__acts"><a class="btn btn--sm" href="' + href(W.id, d.id) + '">' + icon('back') + 'Why it ranked here</a>' +
          (d.yours ? '' : '<button type="button" class="btn btn--sm" id="s-keep" data-keep="' + esc(d.id) + '" aria-pressed="' + kept + '" title="K">' + keepMark(kept) + (kept ? 'On shortlist' : 'Shortlist') + '</button>') +
          '<a class="iconbtn" href="' + href(W.id, d.id) + '" aria-label="Close side by side" title="Close (Esc)">' + icon('x') + '</a></div></header>' +
      '<p class="sbs__say">' + say + '</p>' +
      '<div class="sbs" id="sbs"><section class="sbs__col" tabindex="0" aria-label="Project description"><h3>Project description</h3><div class="sbs__desc">' + desc + '</div></section>' +
        '<section class="sbs__col" tabindex="0" aria-label="The whole resume"><h3>' + (d.yours ? 'Your resume' : 'The resume') + ' <small>' + fmt(d.words) + ' words</small></h3><div class="fulltext">' +
          (e ? textHTML(d, 0, e[0]) + '<span class="edu" title="The education section, where the degree was read">' + textHTML(d, e[0], e[1]) + '</span>' + textHTML(d, e[1], d.text.length) : textHTML(d, 0, d.text.length)) + '</div></section></div></article>';
  }
  // The two columns fill what is left of the window, so each scrolls on its own and the page does not.
  function sizeSide() {
    const box = $('sbs'); if (!box) return;
    if (matchMedia('(max-width: 900px)').matches) { box.style.removeProperty('--sbs-h'); return; }
    $('main').scrollTop = 0;
    box.style.setProperty('--sbs-h', Math.max(240, innerHeight - box.getBoundingClientRect().top - 24) + 'px');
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
  // (taller marks weighed more), the education section the degree was read from, and the closest passages.
  function mapHTML(d, pick) {
    const n = d.text.length || 1, most = Math.max.apply(null, d.found.map(f => f.weight).concat(0.0001));
    const at = x => (x / n * 100).toFixed(2) + '%';
    return '<div class="map" title="Where the terms fall, from the start of the resume to the end"><div class="map__track" id="map">' +
      (d.education ? '<span class="map__edu" style="left:' + at(d.education[0]) + ';width:' + at(d.education[1] - d.education[0]) + '" title="The education section, where the degree was read"></span>' : '') +
      (W.near && W.near.id === d.id ? W.near.passages.map(p => '<span class="map__near" style="left:' + at(p[0]) + ';width:' + at(p[1] - p[0]) + '" title="One of the passages closest in meaning to the project"></span>').join('') : '') +
      d.spans.map((s, i) => { const f = d.found[s[2]]; return '<button type="button" class="map__hit' + (pick == null || pick === s[2] ? ' on' : '') + '" data-hit="' + i + '" data-term="' + s[2] + '" style="left:' + at(s[0]) + ';height:' + Math.round(30 + 70 * f.weight / most) + '%" aria-label="' + esc(f.term) + ', open in the full text" title="' + esc(f.term) + '"></button>'; }).join('') +
      '</div><div class="map__ends"><span>Start of the resume</span><span>End</span></div>' +
      // The strip's marks in words: a projector has no hover.
      '<p class="map__key"><span><i class="mk mk--hit"></i>a term of the project (taller counts for more)</span>' +
        (W.near && W.near.id === d.id ? '<span><i class="mk mk--near"></i>a passage closest in meaning</span>' : '') + (d.education ? '<span><i class="mk mk--edu"></i>the education section</span>' : '') + '</p></div>';
  }
  // The project's terms found in the resume: the terms as chips, and for the chosen one how often and
  // how rare it is, with the place it was found. The line of positions belongs to the full text.
  function docHTML(d) {
    const pool = W.rank.counts.pool || 1;
    if (W.tab === 'full') {
      const e = d.education;
      return (d.found.length ? mapHTML(d, null) : '') + '<div class="fulltext">' + (e ? textHTML(d, 0, e[0]) + '<span class="edu" title="The education section, where the degree was read">' + textHTML(d, e[0], e[1]) + '</span>' + textHTML(d, e[1], d.text.length) : textHTML(d, 0, d.text.length)) + '</div>';
    }
    if (!d.found.length && !d.missing.length) return '<p class="side__count">No recognised term appears in this description.</p>';
    const pick = Math.min(W.pick || 0, Math.max(d.found.length - 1, 0));
    const times = n => n === 1 ? 'Once' : n === 2 ? 'Twice' : fmt(n) + ' times';
    const rarity = n => (n <= Math.max(2, pool * 0.01) ? 'rare, ' : n >= pool * 0.25 ? 'common, ' : '') + 'in ' + many(n, 'resume') + ' overall';
    return '<div class="chips">' +
        d.found.map((f, i) => '<button type="button" class="chip chip--hit" data-pick="' + i + '" data-term="' + i + '" aria-pressed="' + (i === pick) + '">' + esc(f.term) + '</button>').join('') +
        (d.missing.length ? '<span id="more-miss" class="chips chips--in" hidden>' + d.missing.map(t => '<span class="chip chip--miss">' + esc(t) + '</span>').join('') + '</span><button type="button" class="chip chip--more" data-more="more-miss">' + d.missing.length + ' not found</button>' : '') + '</div>' +
      (d.found.length ? d.found.map((f, i) => {
        const span = d.spans.filter(x => x[2] === i)[0];
        return '<div class="ev" data-ev="' + i + '"' + (i === pick ? '' : ' hidden') + '><p class="ev__term"><b>' + esc(f.term) + '</b><span>' + times(f.times) + ' in this resume; ' + rarity(f.in_resumes) + '</span></p>' +
          (span ? '<p class="ev__text">' + excerpt(d, span) + '</p>' : '<p class="ev__none">Matched after tool names were normalised.</p>') + '</div>';
      }).join('') : '<p class="side__count">None of the project’s terms. It ranked on meaning alone.</p>');
  }
  function whyHTML(d, r) {
    const w = W.rank.weight, g = d.gate, c = W.rank.counts, total = d.found.length + d.missing.length, kept = isKept(W.id, d.id);
    W.pick = 0;
    const e = w * r.exact, m = (1 - w) * r.meaning, mine = d.yours ? findMine(d.id) : null, nums = W.nums ? '' : ' hidden';
    // A part of the score is one plain sentence and a small figure; its workings wait behind "Show the numbers".
    const part = (cls, mark, name, say, fig, facts) => '<li class="part ' + cls + '">' + mark + '<div class="part__txt"><b>' + name + '</b><p>' + say + '</p></div><span class="part__fig">' + fig + '</span>' +
      // The workings run to the same right edge as the figure above them.
      (facts ? '<dl class="facts nums"' + nums + '>' + facts.filter(Boolean).map(f => '<div><dt>' + f[0] + '</dt><dd>' + f[1] + '</dd></div>').join('') + '</dl>' : '') + '</li>';
    const pM = part('part--m' + (1 - w ? '' : ' part--off'), '<i class="sw sw--m"></i>', 'Meaning', !(1 - w) ? 'Not used at this mix.' : r.meaning_rank ? ord(r.meaning_rank) + ' closest of ' + fmt(c.meaning) + ' to the project description.' : 'Not compared.',
      1 - w ? '+' + m.toFixed(2) : '', [['Similarity (cosine)', r.cosine == null ? 'none' : r.cosine.toFixed(3)], ['Scaled within this project', r.meaning.toFixed(2)]]);
    const pE = part('part--e' + (w ? '' : ' part--off'), '<i class="sw sw--e"></i>', 'Exact terms', !w ? 'Not used at this mix.' : d.found.length ? d.found.length + ' of the project’s ' + total + ' terms' + (r.exact_rank ? ': ' + ord(r.exact_rank) + ' of ' + fmt(c.exact) + ' on these. A rare term counts for more than a common one.' : '.') : 'None of the project’s ' + total + ' terms.',
      w ? '+' + e.toFixed(2) : '', [['BM25', r.bm25.toFixed(2)], ['Scaled within this project', r.exact.toFixed(2)], ['Resumes with at least one of the terms', fmt(c.exact) + ' of ' + fmt(c.pool)], ['Words in the resume (a long one is marked down)', fmt(d.words)]]);
    // Eligibility is said only for the exception: a resume in the list because of the setting.
    const pG = g.reason === 'PASS_DEGREE_UNKNOWN' ? part('part--gate', icon('check', 'part__ok'), 'Eligible', 'No degree stated; included by the setting.', '', null) : '';
    // For your own resume: project terms that the resumes ranked above it share and it lacks.
    const found = {}; d.found.forEach(f => { found[f.term] = true; });
    // Counted over the resumes above it in the list shown, by how many have the term and how much it gave them.
    const above = rows().filter(x => !x.yours && x.rank < r.rank), tally = {}, gave = {};
    above.forEach(x => (x.top_terms || []).forEach(tt => { if (!found[tt.term]) { tally[tt.term] = (tally[tt.term] || 0) + 1; gave[tt.term] = (gave[tt.term] || 0) + (tt.weight || 0); } }));
    const lackAbove = Object.keys(tally).sort((a, b) => tally[b] - tally[a] || gave[b] - gave[a]).slice(0, 3);
    const lack = d.yours && w && r.rank > 1 ? part('part--lack', icon('plus', 'part__ok'), 'What would move it up', lackAbove.length
      ? 'Resumes above it have ' + andList(lackAbove.map(t => '<b>' + esc(t) + '</b>')) + ', which it does not. Where one of these is true of your work, say so in those words.'
      : 'The resumes above it are ahead on meaning, not on a term it lacks.', '', null) : '';
    // The row just above in the list, or the one below the first, to set this resume beside.
    const shown = rows(), at = shown.map(x => x.id).indexOf(d.id), other = shown[at > 0 ? at - 1 : 1];
    const near = 1 - w ? '<section class="near" id="near"><h3>Closest passages</h3><div id="near-body"><i class="sk"></i><i class="sk" style="width:70%"></i></div></section>' : '';
    const line = esc(degreeLine({ degrees: g.degrees, fields: g.fields, reason: g.reason }));
    const who = (d.yours ? 'Your resume' : 'Resume <span class="pid">' + esc(d.id) + '</span>') + ', ' + ord(r.rank) + ' of ' + fmt(c.pool);
    // The pane is headed as its row is: by the job title the resume opens with, where it has one.
    const job = d.yours ? '' : jobTitle(d.title);
    const sub = [d.yours && mine ? esc(mine.name) : '', job ? esc(job) : '', line, r.grade == null || !evalOn() ? '' : '<span class="nb">' + gradeMark(r.grade) + 'graded ' + GRADE[r.grade] + ' by hand</span>'].filter(Boolean).map(x => '<span>' + x + '</span>').join('');
    return '<article class="why' + (d.yours ? ' why--you' : '') + '" id="pane-sheet" aria-label="Why this resume ranked where it did" tabindex="-1">' +
      '<header class="wh"><div class="wh__id"><h2>' + who + '</h2><p class="dots"><span class="dots__in">' + sub + '</span></p></div>' +
        '<div class="wh__acts">' + (other ? '<a class="btn btn--sm" id="s-vs" href="' + href(W.id, d.id) + '/vs/' + enc(other.id) + '">Compare with ' + ord(other.rank) + '</a>' : '') +
          (d.yours ? '' : '<button type="button" class="btn btn--sm" id="s-keep" data-keep="' + esc(d.id) + '" aria-pressed="' + kept + '" title="K">' + keepMark(kept) + (kept ? 'On shortlist' : 'Shortlist') + '</button>') +
          '<a class="iconbtn" href="' + href(W.id) + '" aria-label="Close resume" title="Close (Esc)">' + icon('x') + '</a></div></header>' +
      descStrip(d) +
      '<section class="score" id="band"><div class="score__head"><h3>Why it ranked here</h3><span class="score__total" title="The two parts added together. 1 would be the top of both.">Score ' + r.score.toFixed(2) + ' <small>of 1</small></span></div>' +
        '<div class="score__bar">' + bar(e, m) + '</div>' +
        '<ul class="parts">' + pG + (m >= e ? pM + pE : pE + pM) + lack + '</ul>' +
        // The sum behind the two parts, with the numbers: each scaled score times its share of the mix.
        (w > 0 && w < 1 ? '<p class="score__sum nums"' + nums + '>' + pct(w) + ' × ' + r.exact.toFixed(2) + ' + ' + pct(1 - w) + ' × ' + r.meaning.toFixed(2) + ' = ' + r.score.toFixed(2) + '. Each score is scaled from 0 to 1 within this project, then given its share of the mix.</p>' : '') +
        '<p class="score__foot"><button type="button" class="link link--quiet" data-nums aria-expanded="' + !!W.nums + '">' + (W.nums ? 'Hide the numbers' : 'Show the numbers') + '</button></p></section>' +
      near +
      '<section class="evid"><div class="evid__head"><h3>The resume</h3>' + seg('tab', [['evidence', 'Matched terms'], ['full', 'Full text']], W.tab, 'Resume view') + '</div>' +
        '<div class="doc" id="s-doc">' + docHTML(d) + '</div></section></article>';
  }
  function showDetail(instant) {
    if (!W || !W.rank) return;
    const nextExtra = /^r-/.test(route.rid || '') ? route.rid : W.extra;
    if (nextExtra !== W.extra && /^r-/.test(route.rid || '')) { W.extra = nextExtra; rankRequest(route.rid).then(rank => { if (!W) return; W.rank = rank; drawYou(); drawList(false); showDetail(instant); }); return; }
    drawHead();
    // The three rankers take the whole width: the list beside them would repeat the blend's column.
    $('proj').classList.toggle('proj--cmp', !!route.cmp);
    // The description beside the whole resume takes the width too: two columns of reading, the list a click away.
    $('proj').classList.toggle('proj--side', !!(route.side && route.rid && !route.cmp));
    if (route.cmp) showCompare(); else showResume(route.rid, instant);
  }
  function showResume(rid, instant) {
    const detail = $('detail'), id = W.id;
    const ranks = {}; rows().forEach(r => { ranks[r.id] = r; });
    if (rid && !ranks[rid]) {
      // Not in the list shown: ask for it with its true rank, or fall back to the project.
      const none = () => { toast('No resume with the number ' + esc(rid) + ' is ranked for this project.'); location.replace(href(id)); };
      if (W.asked === rid) { none(); return; }
      W.asked = rid;
      rankRequest(rid).then(rank => {
        if (!W || W.id !== id) return;
        W.rank = rank; drawHead(); drawYou(); drawList(false);
        if (rows().some(r => r.id === rid)) showResume(rid, instant); else none();
      }, () => { if (W && W.id === id) none(); });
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
    const put = html => { detail.innerHTML = html; if (!instant) detail.scrollTop = 0; if (rid && !instant && $('pane-sheet')) $('pane-sheet').focus({ preventScroll: true }); if (rid && matchMedia('(max-width: 900px)').matches) detail.scrollIntoView({ block: 'start' }); };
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
      if (route.side) { put(sideHTML(d, ranks[rid])); sizeSide(); return; }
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
        // The closest passage, and the others on request. Their cosines wait behind "Show the numbers".
        const nums = W.nums ? '' : ' hidden', one = p => {
          const end = Math.min(p[1], p[0] + 380);
          return '<div class="near__row"><p>' + textHTML(d, p[0], end).replace(/\n+/g, ' ') + (end < p[1] ? ' …' : '') + '</p><span class="near__n nums"' + nums + ' title="Similarity (cosine) of this passage and the project description">similarity ' + p[2].toFixed(2) + '</span></div>';
        };
        const rest = got.passages.slice(1);
        $('near-body').innerHTML = got.passages.length ? one(got.passages[0]) +
            (rest.length ? '<div id="more-near" hidden>' + rest.map(one).join('') + '</div><button type="button" class="link link--quiet" data-more="more-near">Show ' + rest.length + ' more</button>' : '') +
            '<p class="near__note">The passages closest in meaning to the project description, with the project’s terms marked in them. The score itself reads the whole resume.<span class="nums"' + nums + '> These are ' + got.passages.length + ' of its ' + got.pieces + ' passages, each with its similarity (cosine)' + (r && r.cosine != null ? '; the whole resume’s is ' + r.cosine.toFixed(2) : '') + '.</span></p>'
          : '<p class="near__note">This resume is too short to cut into passages.</p>';
        if ($('s-doc') && W.tab === 'full') $('s-doc').innerHTML = docHTML(d);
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
    // The gaps are given to three places like the lead they add up to: at two, close resumes read as "leads by
    // 0.05, trails by 0.05", or as gaps that do not match the parts printed beside them.
    const gap = x => Math.abs(x).toFixed(3);
    const say = 'The ' + ord(rA.rank) + ' is ahead by ' + (rA.score - rB.score).toFixed(3) + '. ' +
      (de >= 0 && dm >= 0 ? 'It leads on both parts: meaning by ' + gap(dm) + ' and exact terms by ' + gap(de) + '.'
        : dm > 0 ? 'It leads on meaning by ' + gap(dm) + ', which outweighs trailing on exact terms by ' + gap(de) + '.'
          : 'It leads on exact terms by ' + gap(de) + ', which outweighs trailing on meaning by ' + gap(dm) + '.');
    const chips = (list, cls) => list.length ? '<div class="chips">' + list.slice(0, 14).map(t => '<span class="chip' + cls + '">' + esc(t) + '</span>').join('') + (list.length > 14 ? '<span class="chip chip--more">+' + (list.length - 14) + '</span>' : '') + '</div>' : '<p class="vs__none">None</p>';
    // Each resume as it is in every list: rank, degree, the terms it shares, its grade. Three-place scores here only.
    const col = (d, r, e, m, mine) => '<section class="vs__col' + (d.yours ? ' vs__col--you' : '') + '"><a class="vs__head" href="' + href(W.id, d.id) + '" title="' + (d.yours ? 'Your resume' : 'Resume ' + esc(d.id)) + '"><span class="vs__rank">' + ord(r.rank) + '</span><span class="vs__id"><b>' + (d.yours ? 'Your resume' : esc(degreeLine({ degrees: d.gate.degrees, fields: d.gate.fields, reason: d.gate.reason }))) + '</b>' +
        '<small>' + termsLine(r) + '</small></span>' + gradeMark(r.grade) + '</a>' +
      '<div class="score__bar">' + bar(e, m) + '</div>' +
      '<dl class="facts facts--vs"><div><dt>Score</dt><dd>' + r.score.toFixed(3) + '</dd></div>' +
      '<div><dt><i class="sw sw--m"></i>Meaning</dt><dd>+' + m.toFixed(3) + (r.meaning_rank ? ' · ' + ord(r.meaning_rank) + ' of ' + fmt(c.meaning) : '') + '</dd></div>' +
      '<div><dt><i class="sw sw--e"></i>Exact terms</dt><dd>+' + e.toFixed(3) + (r.exact_rank ? ' · ' + ord(r.exact_rank) + ' of ' + fmt(c.exact) : '') + '</dd></div></dl>' +
      '<h4>Terms only this one has</h4>' + chips(mine, ' chip--hit') + '</section>';
    return '<article class="why" id="pane-sheet" aria-label="Two resumes compared" tabindex="-1">' +
      '<header class="wh wh--plain"><div class="wh__id"><h2>Why ' + ord(rA.rank) + ' ranks above ' + ord(rB.rank) + '</h2><p>' + say + '</p><p class="wh__hint">Click another resume to compare.</p></div>' +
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
  // A ranker's row is two lines, each cut where the column ends: the degree, then the terms the resume shares,
  // so two rows with the same degree can be told apart.
  const cmpTerms = x => (x.top_terms || []).length ? x.top_terms.map(tt => esc(tt.term)).join(' · ') : 'none of its terms';
  // With the evaluation showing: the grades' key, and, where another column beats the mix on this one project,
  // a line saying that the mix is best on average, not everywhere (on ENACT meaning alone scores 0.91 to the mix's 0.90).
  function cmpSay(got) {
    if (!evalOn() || !got[1].graded) return '';
    const fig = r => r.graded && r.graded.ndcg5 != null ? r.graded.ndcg5 : null, mine = fig(got[1]);
    const ahead = [[got[0], 'exact terms alone'], [got[2], 'meaning alone']].filter(p => mine != null && fig(p[0]) != null && fig(p[0]).toFixed(2) > mine.toFixed(2))[0];
    const mean = SCORED[got[1].weight], other = ahead ? SCORED[ahead[0].weight] : null;
    return '<p class="cmp__say"><span class="grades__key" title="Grades given by hand">' + gradeMark(3) + 'relevant ' + gradeMark(1) + 'partly ' + gradeMark(0) + 'not</span>' +
      (ahead ? '<span>On this one project ' + ahead[1] + ' scores higher' + (mean != null && other != null && mean > other ? '; averaged over every listing the mix does, ' + mean.toFixed(2) + ' to ' + other.toFixed(2) : '') + '.</span>' : '') + '</p>';
  }
  function cmpHTML(got, n) {
    const names = ['Exact terms only', 'Score mix: ' + mixShort(got[1].weight), 'Meaning only'];
    // Each heading carries its own figure: nDCG@5 on this project's hand grades, or the mean over every project, said as such.
    return '<article class="why" id="pane-cmp"><header class="wh wh--plain"><div class="wh__id"><h2>Three rankers, one project</h2></div>' +
      '<div class="wh__acts"><a class="iconbtn" href="' + href(W.id) + '" aria-label="Close" title="Close">' + icon('x') + '</a></div></header>' +
      cmpSay(got) +
      '<div class="cmp" id="cmp"><svg class="cmp__lines" id="cmp-lines" aria-hidden="true"></svg>' + got.map((r, i) => {
        const g = r.graded, all5 = SCORED[r.weight], mineIn = r.results.slice(0, 5).some(x => x.yours);
        const fig = !evalOn() ? '&nbsp;' : g && g.ndcg5 != null ? 'nDCG@5 ' + g.ndcg5.toFixed(2)
          : g && mineIn ? 'No nDCG@5: yours is in its top 5'
          : g && g.ungraded ? 'No nDCG@5: ' + g.ungraded + ' of its top 5 ' + (g.ungraded === 1 ? 'has' : 'have') + ' no grade'
          : all5 != null && r.mode === 'allow_unknown' ? 'Mean nDCG@5 over every project ' + all5.toFixed(2) : '&nbsp;';
        return '<section class="cmp__col" data-col="' + i + '"><h3 class="cmp__name">' + names[i] + '</h3>' +
          '<p class="cmp__fig">' + fig + '</p>' +
          '<ol class="cmp__list">' + r.results.map(x => '<li class="cmp__row' + (x.yours ? ' cmp__row--you' : '') + '" data-id="' + esc(x.id) + '"><a href="' + href(W.id, x.id) + '" title="' + (x.yours ? 'Your resume' : 'Resume ' + esc(x.id)) + '"><span class="cmp__rank">' + x.rank + '</span><span class="cmp__who"><b' + (x.yours ? '' : ' title="' + esc(degreeLine(x)) + '"') + '>' + (x.yours ? 'Your resume' : esc(degreeLine(x))) + '</b><small>' + cmpTerms(x) + '</small></span>' + gradeMark(x.grade) + '</a></li>').join('') + '</ol></section>';
      }).join('') + '</div></article>';
  }
  // The lines between the three lists: one for each resume that is in two neighbouring lists.
  function drawLinks() {
    const box = $('cmp'), svgEl = $('cmp-lines'); if (!box || !svgEl) return;
    const frame = box.getBoundingClientRect(), cols = $$(box, '.cmp__col'); let out = '';
    // Side by side, lines join each resume across the lists; stacked on a narrow screen, none are drawn.
    const across = cols.length > 1 && cols[1].getBoundingClientRect().top < cols[0].getBoundingClientRect().bottom - 4;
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
    if (big && big.dataset.keep === rid) { big.setAttribute('aria-pressed', on); big.innerHTML = keepMark(on) + (on ? 'On shortlist' : 'Shortlist'); }
    drawRail();
  }

  /* ---------- browsing every project (the way in for someone with nothing of their own yet) ---------- */
  function drawBrowse() {
    const b = S.browse, act = activeId(), off = b.scope === 'stopped';
    // Counted by project: a grant listed for two years is one project.
    const grants = Object.keys(S.grants).map(k => S.grants[k]);
    const comp = grants.filter(g => g.some(p => p.computational)), stopped = grants.filter(g => g.some(p => !p.computational));
    const counts = {}; comp.forEach(g => { const seen = {}; g.forEach(p => (p.signals || []).forEach(k => { seen[k] = true; })); Object.keys(seen).forEach(k => { counts[k] = (counts[k] || 0) + 1; }); });
    if ((!act || off) && b.sort === 'rank') b.sort = 'institute';
    const sorts = [['institute', 'Institute'], ['title', 'Title']].concat(act && !off ? [['rank', 'Your rank']] : []);
    // The projects that rank nobody are the menu's last entry, one step from the top of the page.
    const kinds = [['', 'All kinds', fmt(comp.length)]].concat(Object.keys(AREAS).sort((x, y) => (counts[y] || 0) - (counts[x] || 0)).map(k => [k, AREAS[k], fmt(counts[k] || 0)]), [['stopped', 'Not ranked', fmt(stopped.length)]]);
    // The heading is the count: of them all, or of those that match while a filter is in force (drawBrowseList fills it in).
    // "All" would not be true of the ranked ones: as many again name no computing work, and the page says so.
    b.heading = off ? fmt(stopped.length) + ' projects that name no computing work' : fmt(comp.length) + ' ranked projects';
    P().innerHTML = '<div class="browse">' + (off ? '<p class="crumb"><button type="button" class="link link--quiet" data-scope="computational">' + icon('back') + 'The ' + fmt(comp.length) + ' ranked projects</button></p>' : '') +
      '<h1 id="b-n"></h1>' +
      (off ? '' : '<p class="b-also">Resumes are ranked for each of these. ' + fmt(stopped.length) + ' more name no computing work and are <button type="button" class="link link--quiet" data-scope="stopped">not ranked</button>.</p>') +
      '<div class="bf"><label class="filter">' + icon('search') + '<input id="b-q" type="search" placeholder="Filter these projects" autocomplete="off" spellcheck="false" aria-label="Filter these projects by title, topic, department or grant number" value="' + esc(b.q) + '"></label>' +
        '<span class="set"><button type="button" class="st__btn" data-pop="area" aria-expanded="false" aria-controls="pop-area">' + (off ? 'Not ranked' : b.area ? AREAS[b.area] : 'Kind of work') + caret + '</button>' + pop('area', 'Kind of work', kinds, off ? 'stopped' : b.area, 'a project can name several') + '</span>' +
        (off || !evalOn() ? '' : '<button type="button" class="kf" data-graded aria-pressed="' + !!b.graded + '">Graded by hand</button>') +
        '<span class="bf__sort" id="b-sort"><span class="bf__lab">Sort by</span>' + seg('sort', sorts, b.sort, 'Sort by') + '</span></div>' +
      '<div id="b-list"></div></div>';
    drawBrowseList();
    if (act) ensureFit().then(f => { if (f && route.view === 'browse') drawBrowseList(); });
  }
  // What the server finds for a typed query, asked once per query and kept. The find box and this page's
  // filter share the answer, so the same words find the same projects in both.
  let findTimer = 0;
  function askFind(q) {
    const k = q.trim(); clearTimeout(findTimer);
    if (!k || S.found[k]) return;
    findTimer = setTimeout(() => {
      const mine = mineOf('project').filter(m => isHeld(m.id)).map(m => enc(m.id));
      api('find?q=' + enc(k) + (mine.length ? '&mine=' + mine.join(',') : '')).then(got => {
        S.found[k] = got;
        if (route.view === 'browse' && S.browse.q.trim() === k) drawBrowseList();
        if (J && J.q.trim() === k) drawJump();
      }, () => {});
    }, 90);
  }
  // The answer folded to one row per grant and put best first: every word in the title, then graded by hand,
  // then the rest, alphabetical only to break a tie.
  function foundList(q) {
    const got = S.found[q.trim()]; if (!got) return null;
    if (got.groups) return got;
    const nw = (got.words || []).length, by = {}, out = [];
    const better = (x, y) => x.n !== y.n ? x.n > y.n : !!x.beside !== !!y.beside ? !!x.beside : (x.wt || 0) !== (y.wt || 0) ? (x.wt || 0) > (y.wt || 0) : x.tn !== y.tn ? x.tn > y.tn : x.at === 'title' && y.at !== 'title';
    got.rows.forEach(x => {
      const p = S.byId[x.id]; if (!p) return;
      const k = p.yours ? p.id : grantKey(p.id);
      if (!by[k]) { by[k] = { key: k, hit: x, hits: 0, items: p.yours ? [p] : twins(p.id) }; out.push(by[k]); }
      else if (better(x, by[k].hit)) by[k].hit = x;
      by[k].hits++;
    });
    out.forEach(g => {
      // A number that names one year of a grant opens that year; anything else opens the grant's main listing.
      g.exact = !!g.hit.num && g.hits === 1 && g.items.length > 1;
      g.main = g.items[0].yours ? g.items[0] : g.exact ? S.byId[g.hit.id] : mainOf(g.items);
      g.ranked = g.items.some(p => p.computational);
      g.graded = g.items.some(p => S.gradedIds[p.id]);
      g.inTitle = nw > 0 && g.hit.tn >= nw;
    });
    const k = g => g.main._k, title = g => g.hit.at === 'title';
    // Projects with the same number of the words: the ones with the words together as a phrase first, then the
    // ones with the rarer words (the server finds the phrase and weighs the words).
    out.sort((a, b) => ((b.hit.n || 0) - (a.hit.n || 0)) || (!!a.hit.near - !!b.hit.near) || (!!b.hit.beside - !!a.hit.beside) || ((b.hit.wt || 0) - (a.hit.wt || 0)) || (title(b) - title(a)) || (b.inTitle - a.inTitle) || (b.graded - a.graded) || (k(a) > k(b) ? 1 : k(a) < k(b) ? -1 : 0));
    got.groups = out;
    return got;
  }
  // The rows a query found, in the order they are listed, each part under its heading or quiet line. Projects
  // that rank nobody come last. split puts title matches and description matches under their own headings.
  function foundParts(F, keep, split) {
    const full = [], near = [], off = [], out = [];
    F.groups.forEach(g => { if (keep(g)) (g.ranked ? (g.hit.near ? near : full) : off).push(g); });
    const closest = 'No project has all of these words. These come closest.';
    if (!F.all) { if (full.length) out.push({ say: closest, items: full }); }
    else if (split) {
      const t = full.filter(g => g.hit.at === 'title'), d = full.filter(g => g.hit.at !== 'title');
      if (t.length) out.push({ head: 'Title and details', items: t });
      if (d.length) out.push({ head: 'Description', items: d });
    } else if (full.length) out.push({ items: full });
    if (near.length) out.push({ say: full.length ? 'With all but one of the words' : closest, items: near });
    if (off.length) out.push({ head: 'Not ranked: names no computing work', items: off });
    return out;
  }
  // What to say above the rows: a spelling that was corrected, or that nothing was found.
  function foundSays(F, any) {
    const quote = w => '“' + esc(w) + '”';
    const spelled = (F.spelled || []).map(s => '<p class="fsay">No project has ' + quote(s.typed) + '; showing ' + esc(s.used) + '.</p>').join('');
    if (any) return spelled;
    const none = (F.missing || []).length ? F.missing : (F.words || []).map(w => w.typed);
    return '<p class="fsay">' + (none.length ? 'No project mentions ' + andList(none.map(quote)) + '.' : 'Nothing to look for in those words.') + '</p>';
  }
  // Marks, in a title or an excerpt, the words the query matched: whole words, or the start of one while it is typed.
  function marker(F) {
    const safe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), parts = [];
    (F.words || []).forEach(w => {
      if (w.number) { parts.push(w.number.split('').map(safe).join('[\\s-]?')); return; }
      const forms = (w.forms || []).slice().sort((a, b) => b.length - a.length).map(safe);
      if (forms.length) parts.push('(?<![A-Za-z0-9])(?:' + forms.join('|') + ')(?:[\'’]s)?(?![A-Za-z0-9])');
      if (w.prefix) parts.push('(?<![A-Za-z0-9])' + safe(w.prefix));
    });
    if (!parts.length) return esc;
    const re = new RegExp('(' + parts.join('|') + ')', 'gi');
    return text => String(text).split(re).map((part, i) => i % 2 ? '<mark>' + esc(part) + '</mark>' : esc(part)).join('');
  }
  // Under a project's title: "institute · department", and its number only where the query matched the number
  // or two awards share the title.
  const rowSub = (g, grouped) => g.main.yours ? 'Your project' : [projSub(g.main, grouped), g.hit && g.hit.num ? g.main.id : awardNo(g.main)].filter(Boolean).join(' · ');
  // The listing a row opens: the year where your resume ranks better, when it ranks.
  const rowTo = (g, best) => g.exact || !best ? g.main.id : best.id;
  // The listings that pass the kind and graded filters, folded into one row per grant.
  function browseRows() {
    const b = S.browse, off = b.scope === 'stopped';
    return fold(S.projects.filter(p => {
      if (p.yours) return false;
      if (off ? p.computational : !p.computational) return false;
      if (!off && b.graded && !twins(p.id).some(x => S.gradedIds[x.id])) return false;
      if (!off && b.area && p.signals.indexOf(b.area) < 0) return false;
      return true;
    }));
  }
  function drawBrowseList() {
    const b = S.browse, q = b.q.trim(), off = b.scope === 'stopped', fit = S.fit && activeId() && S.fit.key === fitKey(activeId()) ? S.fit : null;
    // Projects that rank nobody have no column of your ranks.
    const ranks = fit && fit.ranks && !off ? fit.ranks : null;
    const F = q ? foundList(q) : null;
    // While the answer to what is typed is on its way, the list stays as it was.
    if (q && !F) { askFind(q); return; }
    const mark = F ? marker(F) : esc, order = [];
    const rowB = (g, grouped) => {
      const p = g.main, best = ranks ? bestOf(g.items, ranks) : null, h = g.hit, to = rowTo(g, best);
      order.push([g.key, to]);
      return '<li><a class="brow" href="' + href(to) + '"><span class="brow__main"><span class="brow__t">' + mark(p.title) + '</span>' +
        '<span class="brow__d">' + mark(rowSub(g, grouped)) + '</span>' +
        (h && h.at !== 'title' && h.snippet ? '<span class="brow__s">' + (h.in === 'terms' ? 'Term: ' : '') + mark(h.snippet) + '</span>' : '') + '</span>' +
        (best ? yrTag(best.rank) : '') + '</a></li>';
    };
    // The column of ranks is named once, on the heading of the first group that has a rank in it
    // (alone above the first row only where the list has no heading).
    let named = false;
    const label = items => { if (!ranks || named || !items.some(g => bestOf(g.items, ranks))) return ''; named = true; return '<span class="bl__h">Your rank</span>'; };
    const top = items => { const l = label(items); return l ? '<div class="bl__top">' + l + '</div>' : ''; };
    const list = (items, grouped) => '<ul class="bl">' + items.map(g => rowB(g, grouped)).join('') + '</ul>';
    const by = (x, y) => x.main._k > y.main._k ? 1 : x.main._k < y.main._k ? -1 : 0;
    const filtered = !!(q || (!off && (b.area || b.graded)));
    let html = '', n = 0;
    if (F) {
      // With words typed: best first, no institute groups, and the projects that rank nobody last.
      const parts = foundParts(F, g => off ? !g.ranked : (!b.graded || g.graded) && (!b.area || g.items.some(p => p.computational && p.signals.indexOf(b.area) >= 0)));
      n = parts.reduce((sum, x) => sum + x.items.length, 0);
      html = !n && F.groups.length ? '<p class="fsay">None of the projects found passes the other filters. <button type="button" class="link" data-clear>Clear the filters</button></p>' : foundSays(F, n > 0);
      html += parts.map(x => (x.head ? (off ? '' : '<h2 class="bg__h bg__h--quiet"><span>' + x.head + '</span>' + label(x.items) + '</h2>') : x.say ? '<p class="fsay fsay--r"><span>' + x.say + '</span>' + label(x.items) + '</p>' : top(x.items)) + list(x.items)).join('');
    } else {
      const all = browseRows(); n = all.length;
      const yours = filtered ? [] : mineOf('project').map(m => S.byId[m.id]).filter(p => p && (off ? !p.computational : p.computational));
      if (yours.length) html += '<section class="bg"><h2 class="bg__h">Yours</h2><ul class="bl">' + yours.map(p => '<li><a class="brow brow--yours" href="' + href(p.id) + '"><span class="brow__main"><span class="brow__t">' + esc(p.title) + '</span></span></a></li>').join('') + '</ul></section>';
      // A list in one piece has no heading of its own; under the Yours group it gets one, which carries the column's name.
      const plain = items => yours.length ? '<h2 class="bg__h">NIH projects' + label(items) + '</h2>' : top(items);
      if (!n) html += '<p class="fsay">No project matches. <button type="button" class="link" data-clear>Clear the filters</button></p>';
      else if (b.sort === 'rank' && ranks) {
        // The same order as the resume's own page: by rank, ties strongest score first.
        const score = {}; ((fit && fit.results) || []).forEach(p => { score[p.id] = p.score; });
        const ranked = all.map(g => ({ g: g, best: bestOf(g.items, ranks) })).filter(x => x.best).sort((x, y) => x.best.rank - y.best.rank || (score[y.best.id] || 0) - (score[x.best.id] || 0) || by(x.g, y.g)).map(x => x.g);
        n = ranked.length;
        html += plain(ranked) + list(ranked);
      } else if (b.sort === 'title') html += plain(all) + list(all.slice().sort(by));
      else {
        const groups = {};
        all.forEach(g => { const k = g.main.agency || 'Other'; (groups[k] = groups[k] || []).push(g); });
        const keys = Object.keys(groups).sort((x, y) => groups[y].length - groups[x].length || x.localeCompare(y));
        html += keys.map(k => '<section class="bg"><h2 class="bg__h">' + esc(INST[k] || k) + '<small>' + esc(INST[k] ? k + ' · ' : '') + many(groups[k].length, 'project') + '</small>' + label(groups[k]) + '</h2>' + list(groups[k].sort(by), 'institute') + '</section>').join('');
      }
    }
    // The order shown, so a project opened from here can step to the next one.
    S.list = { label: 'All projects', back: '#/projects', ids: order.map(o => o[0]), hrefs: order.map(o => href(o[1])) };
    $('b-list').innerHTML = html;
    $('b-n').textContent = filtered ? fmt(n) + (n === 1 ? ' project matches' : ' projects match') : b.heading;
    // With words typed the order is best first, so the order control steps aside; it keeps its place.
    $('b-sort').style.visibility = q ? 'hidden' : '';
    if ($('b-end')) $('b-end').hidden = filtered;
  }

  /* ---------- the jump box: a project you have in mind, from anywhere ---------- */
  let J = null;   // { q, sel, items }
  function openJump(q) {
    if (!S.overview) return;
    J = { q: q || '', sel: 0, items: [], back: document.activeElement };
    const el = $('jump');
    el.hidden = false;
    el.innerHTML = '<div class="jump__scrim" data-jump-close></div><div class="jump__box" role="dialog" aria-modal="true" aria-label="Find a project">' +
      '<div class="jump__field">' + icon('search') + '<input id="j-q" type="text" role="combobox" aria-expanded="true" aria-controls="j-list" aria-autocomplete="list" autocomplete="off" spellcheck="false" aria-label="Find a project" placeholder="Title, topic, department or grant number"><kbd>Esc</kbd></div>' +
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
  // The find box lists at most this many; the rest are one link away, in All projects with the same words.
  const JUMP_MAX = 30;
  function drawJump() {
    if (!J) return;
    const q = J.q.trim(), fit = S.fit && activeId() && S.fit.key === fitKey(activeId()) ? S.fit : null, ranks = fit && fit.ranks ? fit.ranks : null;
    const F = q ? foundList(q) : null;
    // While the answer to what is typed is on its way, the list stays as it was; Enter waits for it.
    if (q && !F) { askFind(q); if (J.drawn) return; }
    const one = p => ({ key: p.yours ? p.id : grantKey(p.id), items: p.yours ? [p] : twins(p.id), main: p });
    const mark = F ? marker(F) : esc;
    let html = '', total = 0, named = false;
    J.items = [];
    // The column of ranks is named once, beside the first heading.
    const head = (text, cls, items) => {
      const r = ranks && !named && items.some(g => !g.main.yours && bestOf(g.items, ranks)) ? '<span class="jg__r">Your rank</span>' : '';
      if (r) named = true;
      return '<p class="' + cls + '"><span>' + text + '</span>' + r + '</p>';
    };
    const row = g => {
      const p = g.main, i = J.items.length, best = p.yours || !ranks ? null : bestOf(g.items, ranks), to = rowTo(g, best), h = g.hit;
      J.items.push({ id: to });
      return '<a class="jo" role="option" id="jo-' + i + '" href="' + href(to) + '" aria-selected="' + (i === J.sel) + '" data-jo="' + i + '"><span class="jo__body"><span class="jo__t">' + mark(p.title) + '</span>' +
        '<span class="jo__m">' + mark(rowSub(g)) + '</span>' + (h && h.at !== 'title' && h.snippet ? '<span class="jo__s">' + (h.in === 'terms' ? 'Term: ' : '') + mark(h.snippet) + '</span>' : '') + '</span>' +
        (p.yours ? '<span class="youtag">Yours</span>' : best ? yrTag(best.rank) : '') + '</a>';
    };
    if (F) {
      const parts = foundParts(F, () => true, true);
      total = parts.reduce((sum, x) => sum + x.items.length, 0);
      html = foundSays(F, total > 0);
      parts.forEach(x => {
        const room = JUMP_MAX - J.items.length; if (room <= 0) return;
        html += (x.head ? head(x.head, 'jg', x.items.slice(0, room)) : head(x.say, 'fsay', x.items.slice(0, room))) + x.items.slice(0, room).map(row).join('');
      });
    } else if (q) html = '<p class="fsay">Looking …</p>';
    else {
      // Before anything is typed: where you have just been, then the three projects graded by hand.
      const recent = S.recent.map(id => S.byId[id]).filter(p => p && !p.yours).slice(0, 5).map(one);
      // A project listed as recent is not listed again as graded.
      const graded = (S.overview.graded || []).map(g => S.byId[g.id]).filter(Boolean).map(one).filter(g => !recent.some(r => r.key === g.key));
      if (recent.length) html += head('Recent', 'jg', recent) + recent.map(row).join('');
      if (graded.length) html += head(evalOn() ? 'Graded by hand' : 'Projects to try', 'jg', graded) + graded.map(row).join('');
    }
    J.drawn = true;
    J.sel = Math.min(J.sel, Math.max(0, J.items.length - 1));
    $('j-list').innerHTML = html;
    $('j-q').setAttribute('aria-activedescendant', J.items.length ? 'jo-' + J.sel : '');
    // One count: of what is listed when that is all of them, else on the way to the rest with the same words.
    const more = q && total > J.items.length;
    const all = q && total && !more ? '' : '<a href="#/projects" data-jump-close' + (more ? ' data-jump-all' : '') + '>' + (more ? 'See all ' + fmt(total) + ' in All projects' : 'Browse all ' + fmt(grantTotal()) + ' projects') + icon('arrow') + '</a>';
    $('j-foot').innerHTML = '<span>' + (!q || !F ? '' : more ? 'The best ' + J.items.length + ' are listed' : total ? many(total, 'project') : '') + '</span>' + all;
    // Enter pressed before the answer came opens its first row now.
    if (F && J.enter) { J.enter = false; if (J.items.length) { const to = J.items[0].id; closeJump(); S.listOn = false; location.hash = href(to); } }
  }
  function moveJump(step) {
    if (!J || !J.items.length) return;
    J.sel = (J.sel + step + J.items.length) % J.items.length;
    $$($('j-list'), '.jo').forEach((el, i) => el.setAttribute('aria-selected', i === J.sel));
    const on = $('jo-' + J.sel); if (on) on.scrollIntoView({ block: 'nearest' });
    $('j-q').setAttribute('aria-activedescendant', 'jo-' + J.sel);
  }

  /* ---------- shortlist ---------- */
  // What was kept, one group per grant: a grant listed for two years is one project, and each kept row opens
  // the year's list it was kept from.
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
  // A kept resume's rank is the one in the list its row opens: at the settings in force now, with your resume in
  // the pool. It is asked for once per setting; until the answer comes, a row kept under these settings shows the
  // rank it was kept at and any other shows none.
  const shortNow = {};   // project | resume | degree setting | mix | your resume -> { rank, score }, or { out } when it is not ranked now
  const shortKey = (id, rid) => [id, rid, S.prefs.mode, S.prefs.w, activeId() || ''].join('|');
  function keptNow(id, rid) {
    const k = S.kept[id].items[rid], now = shortNow[shortKey(id, rid)];
    return now || (k.w === S.prefs.w && k.mode === S.prefs.mode ? { rank: k.rank, score: k.score } : { wait: true, rank: k.rank, score: k.score });
  }
  function askShort() {
    const wants = [], mine = activeId();
    Object.keys(S.kept).forEach(id => Object.keys(S.kept[id].items).forEach(rid => { if (shortNow[shortKey(id, rid)] === undefined) wants.push([id, rid]); }));
    if (!wants.length) return;
    Promise.all(wants.map(w => {
      const key = shortKey(w[0], w[1]), k = S.kept[w[0]].items[w[1]];
      shortNow[key] = null;
      return api('rank?id=' + enc(w[0]) + '&top=5&mode=' + S.prefs.mode + '&w=' + S.prefs.w + '&include=' + enc(w[1]) + (mine ? '&extra=' + enc(mine) : '')).then(r => {
        const row = (r.results || []).concat(r.also || []).filter(x => x.id === w[1])[0];
        shortNow[key] = row ? { rank: row.rank, score: row.score, pool: r.counts && r.counts.pool } : { out: true, rank: Infinity, score: k.score };
      }, () => { shortNow[key] = { rank: k.rank, score: k.score }; });   // a project the server no longer holds keeps the rank it was kept at
    })).then(() => { if (route.view === 'short') drawShort(); });
  }
  function drawShort() {
    const groups = keptGroups(), n = keptCount();
    let html = '<div class="short"><header class="sh"><h1>Shortlist</h1>' + (n ? '<button type="button" class="btn" id="copy">' + icon('copy') + 'Copy as text</button>' : '') + '</header>';
    if (!n) html += '<p class="none">Nothing on the shortlist yet. Press “Shortlist” on a resume to list it here.</p>';
    // Each project, then its kept resumes as they stand in its list now: rank, degree, terms, grade. A row opens the resume.
    groups.forEach(g => {
      const id0 = g.ids[0], p = S.byId[id0], to = g.years ? mainOf(g.all).id : id0;
      html += '<section class="ss"><h2><a href="' + href(to) + '">' + esc(S.kept[id0].title) + '</a>' + (p && !p.yours ? '<small>' + esc(instLabel(p.agency)) + '</small>' : '') + '</h2><ol class="sl">' +
        g.ids.map(id => {
          // Kept from two years' lists of one grant, the rows could not be told apart, so each says its year.
          const items = S.kept[id].items, yr = g.ids.length > 1 && S.byId[id] ? '<small>' + esc(S.byId[id].year || '') + '</small>' : '';
          return Object.keys(items).sort((a, b) => keptNow(id, a).rank - keptNow(id, b).rank).map(rid => {
            const k = items[rid], now = keptNow(id, rid);
            return '<li class="srow"><a class="srow__a" href="' + href(id, rid) + '" title="Resume ' + esc(rid) + '"><span class="row__rank" title="Its rank in this project’s list now"><b>' + (now.out ? '–' : now.wait ? '…' : fmt(now.rank)) + '</b>' + yr + '</span><span class="row__body"><span class="row__who">' + esc(k.line) + '</span>' +
              '<span class="row__terms">' + (now.out ? 'Not ranked at the settings in force now' : dotted((now.pool && !now.wait ? [ord(now.rank) + ' of ' + fmt(now.pool) + ' resumes'] : []).concat(k.terms || []))) + '</span></span>' +
              '<span class="row__gr">' + gradeMark(k.grade) + '</span></a>' +
              '<button type="button" class="btn btn--sm btn--quiet" data-drop="' + esc(id) + '|' + esc(rid) + '" aria-label="Remove resume ' + esc(rid) + ' from the shortlist">Remove</button></li>';
          }).join('');
        }).join('') + '</ol></section>';
    });
    P().innerHTML = html + '</div>';
    askShort();
  }
  function copyShort() {
    const lines = [];
    keptGroups().forEach(g => {
      const id0 = g.ids[0];
      lines.push(S.kept[id0].title + (/^m-/.test(id0) ? '' : ' (' + g.ids.map(id => id + (S.byId[id] && S.byId[id].year ? ', ' + S.byId[id].year : '')).join('; ') + ')'));
      g.ids.forEach(id => {
        const items = S.kept[id].items, yr = g.years && S.byId[id] ? S.byId[id].year + ', ' : '';
        Object.keys(items).sort((a, b) => keptNow(id, a).rank - keptNow(id, b).rank).forEach(rid => { const now = keptNow(id, rid); lines.push('  ' + yr + (now.out ? 'not ranked now' : 'rank ' + now.rank) + '\tresume ' + rid + (now.out ? '' : '\tscore ' + now.score.toFixed(3)) + '\t' + items[rid].line); });
      });
      lines.push('');
    });
    const done = () => { const b = $('copy'); if (b) { b.innerHTML = icon('check') + 'Copied'; setTimeout(() => { if ($('copy')) $('copy').innerHTML = icon('copy') + 'Copy as text'; }, 1600); } };
    navigator.clipboard.writeText(lines.join('\n')).then(done, () => { $('copy').textContent = 'Copy is blocked in this browser'; });
  }

  /* ---------- how it ranks ---------- */
  // With a project named in the address (#/how/<id>), each step also says what it did to that project. The
  // answers are the ones its own page draws from, at the settings in force, so the two agree.
  let HOW = null;
  function howTrace(id) {
    const extra = activeId(), key = [id, S.prefs.mode, S.prefs.w, extra || ''].join('|');
    if (HOW && HOW.key === key) return HOW;
    const h = HOW = { id: id, key: key, state: 'wait' };
    const ask = mine => Promise.all([api('subject?id=' + enc(id)), api('rank?id=' + enc(id) + '&top=5&mode=' + S.prefs.mode + '&w=' + S.prefs.w + (mine ? '&extra=' + enc(mine) : '')).then(r => { h.mine = !!mine; return r; })]);
    // A resume of yours from before the server restarted is left out, not allowed to fail the page.
    ask(extra).catch(e => { if (e.missing && extra) return ask(null); throw e; })
      .then(got => { h.subject = got[0]; h.rank = got[1]; h.state = 'ok'; }, e => { h.state = e.missing ? 'gone' : 'failed'; })
      .then(() => { if (HOW === h && route.view === 'how' && route.id === id) drawHow(); });
    return h;
  }
  // What each of the five steps did to the traced project, keyed by the step's number.
  function howLines(h) {
    if (h.state === 'wait') return { 1: '<p>Reading the project…</p>' };
    if (h.state !== 'ok') return {};
    const s = h.subject, r = h.rank, c = r.counts, w = r.weight, x = r.results && r.results[0];
    if (!r.computational) {
      const not = '<p class="hs__not">Not reached.</p>';
      return { 1: '<p><b>Stopped here.</b> It names none of the nine kinds of computational work, so no resumes are ranked for it.</p>', 2: not, 3: not, 4: not, 5: not };
    }
    const who = x && x.yours ? 'Your resume, which ends up 1st,' : 'The resume that ends up 1st';
    const terms = x ? (x.top_terms || []).map(t => esc(t.term || t)).slice(0, 3) : [];
    const out = {};
    out[1] = '<p><b>Passes.</b> It names ' + fmt(s.signals.length) + ' of the nine kinds:</p><ul class="hs__kinds">' +
      s.signals.map(k => '<li><b>' + AREAS[k] + '</b>' + ((s.evidence[k] || []).length ? '<span>found in “' + esc(s.evidence[k].slice(0, 2).join('”, “')) + '”</span>' : '') + '</li>').join('') + '</ul>';
    out[2] = '<p><b>' + fmt(c.pool) + '</b> of ' + fmt(c.collection + (h.mine ? 1 : 0)) + ' resumes go on to be ranked for it: those that state a computing degree' +
      (r.mode === 'strict' ? '.' : ', and those that state no degree.') + ' This step is the same for every project.</p>';
    out[3] = '<p>It has <b>' + fmt(c.terms) + '</b> terms. <b>' + fmt(c.terms_in_resumes) + '</b> of them appear in some resume, and <b>' + fmt(c.exact) + '</b> resumes contain at least one.</p>' +
      (x ? '<p>' + who + ' contains ' + fmt(x.found) + ' of them' + (terms.length ? ', among them ' + andList(terms.map(t => '“' + t + '”')) : '') + '. Its BM25 score is <b>' + x.bm25.toFixed(2) + '</b>, which is ' + x.exact.toFixed(2) +
        ' on the scale of 0 to 1' + (x.exact_rank ? (x.exact_rank === 1 ? ' and the highest' : ' and the ' + ord(x.exact_rank) + ' highest') : '') + '.</p>' : '') +
      (w === 0 ? '<p class="hs__not">Not used at the mix now set.</p>' : '');
    out[4] = (r.best_cosine == null ? '' : '<p>The closest of the ' + fmt(c.meaning) + ' resumes has a similarity of <b>' + r.best_cosine.toFixed(2) + '</b>.</p>') +
      (x && x.cosine != null ? '<p>' + who + ' is ' + (x.meaning_rank === 1 ? 'that closest one' : 'the ' + ord(x.meaning_rank) + ' closest, at <b>' + x.cosine.toFixed(2) + '</b>') + ', which is ' + x.meaning.toFixed(2) + ' on the scale of 0 to 1.</p>' : '') +
      (w === 1 ? '<p class="hs__not">Not used at the mix now set.</p>' : '');
    out[5] = (x ? '<p>For that resume: ' + (w === 1 ? 'exact terms only, so its score is <b>' + x.score.toFixed(2) + '</b>' : w === 0 ? 'meaning only, so its score is <b>' + x.score.toFixed(2) + '</b>'
        : pct(w) + ' × ' + x.exact.toFixed(2) + ' + ' + pct(1 - w) + ' × ' + x.meaning.toFixed(2) + ' = <b>' + x.score.toFixed(2) + '</b>') + ', the highest of ' + fmt(c.pool) + '. The first five:</p>' +
      '<ol class="trl">' + r.results.slice(0, 5).map(y => '<li><a href="' + href(h.id, y.id) + '"><span class="trl__n">' + y.rank + '</span><span class="trl__who">' + (y.yours ? 'Your resume' : esc(degreeLine(y))) + '</span>' +
        bar(w * y.exact, (1 - w) * y.meaning) + '<span class="num">' + y.score.toFixed(2) + '</span></a></li>').join('') + '</ol>' : '') +
      (evalOn() && r.graded && r.graded.ndcg5 != null ? '<p>Against the grades given by hand, these five score nDCG@5 <b>' + r.graded.ndcg5.toFixed(2) + '</b>.</p>' : '') +
      '<a class="link link--quiet" href="' + href(h.id) + '">Open this project’s list' + icon('arrow') + '</a>';
    return out;
  }
  function drawHow() {
    const o = S.overview, rs = o.reasons, pass = rs.PASS || 0, none = rs.RESUME_NO_DEGREE_FOUND || 0, other = rs.RESUME_NO_STEM_DEGREE || 0;
    const meter = (parts, total) => '<span class="meter">' + parts.map(p => '<i class="' + p[1] + '" style="width:' + (p[0] / total * 100).toFixed(2) + '%"></i>').join('') + '</span>';
    const id = route.id, h = id ? howTrace(id) : null, on = h ? howLines(h) : {};
    const short = t => t.length > 84 ? t.slice(0, 82).replace(/\s+\S*$/, '') + '…' : t;
    const step = (n, name, ask, text, file, fig, cls) => '<li class="hs' + (cls ? ' ' + cls : '') + '"><span class="hs__n">' + n + '</span><div class="hs__body"><h2>' + name + '</h2><p class="hs__ask">' + ask + '</p><p>' + text + '</p>' +
      (evalOn() ? '<details class="hs__code"><summary>Code</summary><p>' + file + '</p></details>' : '') + '</div><div class="hs__fig">' + fig + '</div>' +
      (on[n] ? '<div class="hs__on"><span class="hs__onl">' + (n === 1 && S.byId[id] ? esc(short(S.byId[id].title)) : 'This project') + '</span>' + on[n] + '</div>' : '') + '</li>';
    const first = S.byId['5U24TR004111-04'] || S.projects.filter(p => p.computational && !p.yours)[0];
    // The projects offered to follow: the ones with hand grades, where you have just been, and your own.
    const groups = [['Projects to try', (o.graded || []).map(g => g.id)], ['Recent', S.recent.slice(0, 6)], ['Yours', mineOf('project').map(m => m.id)]], listed = {};
    const options = groups.map(g => { const ps = g[1].map(i => S.byId[i]).filter(p => p && !listed[p.id] && (listed[p.id] = true)); return ps.length ? '<optgroup label="' + g[0] + '">' + ps.map(p => '<option value="' + esc(p.id) + '"' + (p.id === id ? ' selected' : '') + '>' + esc(short(p.title)) + '</option>').join('') + '</optgroup>' : ''; }).join('');
    const picker = '<p class="hpick"><label for="how-pick">Follow one project through the steps</label><select id="how-pick"><option value="">No project: the steps alone</option>' +
      (id && !listed[id] && S.byId[id] ? '<option value="' + esc(id) + '" selected>' + esc(short(S.byId[id].title)) + '</option>' : '') + options + '</select>' +
      (h && h.state === 'gone' ? '<span class="hpick__say">That project is not here. It may have been removed.</span>' : h && h.state === 'failed' ? '<span class="hpick__say">That project could not be read just now.</span>' : '') + '</p>';
    P().innerHTML = '<div class="how"><header class="hh"><h1>How it ranks</h1><p>A project is the query and the resumes are the documents. Five steps turn one into a ranked list of the other.</p><p class="hh__src">' + SOURCE_SAY + ' The projects are NIH grants at Pitt.</p>' + picker + '</header>' +
      '<ol class="hsteps">' +
      step(1, 'Project gate', 'Does the description name computational work?', 'Reads the title, abstract and terms for nine kinds of computational work. A project that names none is stopped here, and nothing is ranked for it.', 'src/HardLayer/ProjectGate.py',
        meter([[o.computational, 'on']], o.projects) + '<p><b>' + fmt(o.computational) + '</b> of ' + fmt(o.projects) + ' NIH listings pass. NIH lists most grants once for each fiscal year, so these are <b>' + fmt(grantTotal()) + '</b> of ' + fmt(Object.keys(S.grants).filter(k => !S.grants[k].some(p => p.yours)).length) + ' grants; everywhere else a grant is one project.</p>') +
      step(2, 'Degree gate', 'Does the resume state a computing degree?', 'Looks in each resume’s education section for a degree paired with a computing field. Resumes that state a different degree are left out. Those with no degree stated are included unless you leave them out.', 'src/HardLayer/ResumeGate.py',
        meter([[pass, 'on'], [none, 'half']], o.resumes) + '<p><b>' + fmt(pass) + '</b> state a computing degree, <b>' + fmt(none) + '</b> state none, <b>' + fmt(other) + '</b> state another</p>') +
      step(3, '<i class="sw sw--e"></i>Exact terms', 'Which of the project’s terms does the resume contain?', 'Finds the project’s terms written whole in each resume and scores them with BM25, so a rare term counts for more than a common one.', 'src/Search/BM25RetrievalModel.py, src/Indexing/', '', 'hs--e') +
      step(4, '<i class="sw sw--m"></i>Meaning', 'How close is the whole resume to the description?', 'Turns the description and each whole resume into a list of 768 numbers with a language model (' + esc(o.model) + '), then measures how closely the two point the same way.', 'src/Search/EmbeddingRetrievalModel.py', '', 'hs--m') +
      step(5, 'Score mix', 'Mix the two scores and sort.', 'Scales each score from 0 to 1 within the project, then mixes the two. ' + (evalOn() ? 'The default is the mix that scored best below.' : 'The default is below; “Score mix” on any project changes it.'), 'src/Search/HybridRetrievalModel.py',
        '<span class="bar bar--lg"><i class="bar__e" style="width:25%"></i><i class="bar__m" style="width:75%"></i></span><p><b>25%</b> exact terms, <b>75%</b> meaning</p>') +
      '</ol>' +
      (!evalOn() ? '<p class="evsw">The rankings were checked against relevance grades. <button type="button" class="link" data-ev>Show how it was checked</button></p></div>' :
      '<section class="eval" id="eval"><h2>Does it rank well?</h2><p class="eval__say">Mean nDCG@5 over the ' + fmt(o.computational) + ' NIH listings that pass the gate, for each way of ranking, on grades given by an AI judge. Higher is better; 1 would put the best five resumes first for every project.</p>' +
        '<div class="bars">' + NDCG.map((b, i) => '<div class="nbar"' + (i === 3 ? ' data-best' : '') + '><span class="nbar__name">' + b[0] + '</span><span class="nbar__track" role="img" aria-label="' + b[1] + '"><span class="nbar__fill" style="width:' + (b[1] * 100) + '%"><i class="bar__e" style="width:' + (b[2] * 100) + '%"></i><i class="bar__m" style="width:' + ((1 - b[2]) * 100) + '%"></i></span></span><span class="num">' + b[1].toFixed(2) + '</span><span class="nbar__d">' + (i === 3 ? 'Best' : '') + '</span></div>').join('') +
        '</div>' +
        '<details class="fine"><summary>How this was measured, and what it does not show</summary><ul class="prose">' +
        '<li>Mean nDCG@5 across the 1,116 NIH listings that pass the gate. 63,312 project and resume pairs were graded 3, 1 or 0 by an AI judge that could not see which method had ranked them.</li>' +
        '<li>The counts on this page are of NIH listings. NIH lists most grants once for each fiscal year, and each listing is ranked and scored on its own, so the ' + fmt(o.computational) + ' computational listings are ' + fmt(grantTotal()) + ' grants. Everywhere else a grant is one project; where your resume ranks for it is the better year’s rank.</li>' +
        '<li>Three people also graded three projects. They agreed with each other only moderately (ordinal Krippendorff’s alpha 0.45) and with the AI judge less (0.34), so the AI grades are not yet shown to be reliable.</li>' +
        '<li>The mix was chosen and scored on the same projects, so 25% exact with 75% meaning being best is a first look, not a proven result.</li>' +
        '<li>The resumes are general job seekers from a public dataset. Few were written for research work, so even a top match can be a loose fit.</li>' +
        '<li>A pasted description is matched on project terms found word for word in it. NIH projects carry terms assigned by NIH, which is a richer signal.</li></ul></details>' +
        (first ? '<p class="eval__go"><a class="btn" href="' + href(first.id) + '">Try the mixes on ' + esc(first.title.split(':')[0]) + '</a></p>' : '') +
        (EVAL_URL ? '' : '<p class="evsw">Hand grades, nDCG@5 and the code behind each step are showing on every page. <button type="button" class="link" data-ev>Hide them</button></p>') + '</section></div>');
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
    p.classList.remove('pop--still'); p.hidden = false; b.setAttribute('aria-expanded', 'true'); placePop(p);
    const on = p.querySelector('[aria-checked="true"]') || p.querySelector('input'); if (on) on.focus();
  }
  // The score mix's menu stands clear of the list where there is room beside it, so the rows can be watched as they move.
  function placePop(p) {
    p.style.left = '';
    const list = $('rl'); if (p.id !== 'pop-w' || !list) return;
    // On a narrow screen the menu is at the foot of the screen: bring the top of the list up above it.
    if (getComputedStyle(p).position === 'fixed') { if (!p.classList.contains('pop--still')) list.scrollIntoView({ block: 'start' }); return; }
    const edge = list.getBoundingClientRect().right + 12, box = p.getBoundingClientRect();
    // Beside the list where it fits; where it does not, as far across as the window allows.
    const to = Math.min(edge, innerWidth - 12 - box.width);
    if (to > box.left) p.style.left = Math.round(to - box.left) + 'px';
  }
  document.addEventListener('input', e => { if (e.target.id === 'mix-range') slideMix(Number(e.target.value) / 100); });
  document.addEventListener('change', e => { if (e.target.id === 'mix-range') settleMix(Number(e.target.value) / 100); });
  // The question mark's bubble closes on Esc or a click anywhere outside it.
  const shutMade = () => { if (!W || !W.made) return; W.made = false; const m = $('made'), b = document.querySelector('[data-made]'); if (m) m.hidden = true; if (b) b.setAttribute('aria-expanded', 'false'); };
  document.addEventListener('click', e => { if (!e.target.closest('.knob--n')) shutMade(); }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') shutMade(); });
  // Every sliding switch is given its marker as soon as it is on the page.
  new MutationObserver(() => placeSegs()).observe(document.body, { childList: true, subtree: true });
  window.addEventListener('resize', () => placeSegs());
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => placeSegs());
  document.addEventListener('click', e => {
    // A project opened from a list can step through that list; one opened any other way cannot.
    const link = e.target.closest('a[href^="#/"]');
    if (link) S.listOn = !!link.closest('#b-list, .plist, .step') || (S.listOn && /^#\/p\//.test(link.getAttribute('href')) && route.view === 'project' && !link.closest('.rail, .jump'));
    // "All projects" in the menu means all of them: a kind or search left on the page from before is cleared.
    if (link && link.closest('.rail') && link.getAttribute('href') === '#/projects') {
      Object.assign(S.browse, { q: '', scope: 'computational', area: '', graded: false, scroll: 0 });
      if (route.view === 'browse') { drawBrowse(); $('main').scrollTop = 0; }
    }
    const inPop = e.target.closest('.pop, [data-pop]');
    if (!inPop) closePop(false);
    const t = e.target.closest('[data-pop],[data-jump],[data-jump-close],[data-jo],[data-choose],[data-unfile],[data-remove],[data-readd],[data-forget],[data-activate],[data-more],[data-nums],[data-pick],[data-fittext],[data-clear],[data-keep],[data-eg],[data-drop],[data-hit],[data-retry],[data-toast],[data-rename],[data-made],[data-ev],[data-fold],[data-reset],[data-show],[data-scope],[data-graded],#a-go,#copy,[data-seg] > button');
    if (!t) return;
    if (t.dataset.pop) { togglePop(t); return; }
    // The menu folded to a strip of icons, and back; the choice is kept.
    if (t.dataset.fold !== undefined) { S.prefs.slim = !S.prefs.slim; savePrefs(); drawRail(); drawLinks(); sizeSide(); const b = document.querySelector('[data-fold]'); if (b) b.focus(); return; }
    if (t.dataset.toast !== undefined) { const fn = toastDo; $('toast').hidden = true; toastDo = null; if (fn) fn(); return; }
    if (t.dataset.rename) { rename(t.dataset.rename); return; }
    // The five steps for this project, opened in place and left as they were when the list is drawn again.
    // The evaluation's marks on or off, everywhere: this page is drawn again and the others are when opened.
    if (t.dataset.ev !== undefined) { S.prefs.ev = !S.prefs.ev; savePrefs(); if (!S.prefs.ev) S.browse.graded = false; drawHow(); const b = document.querySelector('[data-ev]'); if (b) b.focus(); return; }
    if (t.dataset.made !== undefined) { W.made = !W.made; $('made').hidden = !W.made; $('made').style.setProperty('--qx', t.offsetLeft + 'px'); t.setAttribute('aria-expanded', W.made); return; }
    if (t.dataset.reset) { S.prefs[t.dataset.reset] = DEFAULTS[t.dataset.reset]; savePrefs(); rerank(); return; }
    // "Show 10 · 20" under a list: its other lengths.
    if (t.dataset.show) { S.prefs[t.dataset.show] = Number(t.dataset.n); savePrefs(); if (t.dataset.show === 'ptop') loadPlaced(); else rerank(); return; }
    if (t.dataset.scope) { S.browse.scope = t.dataset.scope; S.browse.q = ''; S.browse.area = ''; S.browse.graded = false; drawBrowse(); $('main').scrollTop = 0; return; }
    if (t.dataset.graded !== undefined) { S.browse.graded = !S.browse.graded; t.setAttribute('aria-pressed', S.browse.graded); drawBrowseList(); return; }
    // From the find box to All projects with the same words, where nothing is left out.
    if (t.dataset.jumpAll !== undefined) { S.browse.q = J.q.trim(); S.browse.scope = 'computational'; S.browse.area = ''; S.browse.graded = false; S.browse.scroll = 0; const there = route.view === 'browse'; closeJump(); if (there) { drawBrowse(); $('main').scrollTop = 0; } return; }
    if (t.dataset.jump !== undefined) { openJump(''); return; }
    if (t.dataset.jumpClose !== undefined) { if (t.tagName !== 'A') e.preventDefault(); closeJump(); return; }
    if (t.dataset.jo !== undefined) { closeJump(); return; }
    if (t.dataset.choose) { S.chooseKind = t.dataset.choose; $('file').value = ''; $('file').click(); return; }
    if (t.dataset.unfile !== undefined) { const d = S.draft[route.kind]; if (d.file && !d.error) { $('a-text').value = ''; d.text = ''; } d.file = null; d.error = ''; drawFilebar(); reading(true); return; }
    if (t.dataset.remove) { t.disabled = true; removeItem(t.dataset.remove); return; }
    if (t.dataset.readd !== undefined) { t.disabled = true; readd(t.dataset.readd ? [t.dataset.readd] : lostItems().map(m => m.id)); return; }
    if (t.dataset.forget !== undefined) { S.mine = S.mine.filter(m => isHeld(m.id)); saveMine(); if (S.active && !isHeld(S.active)) { S.active = null; store('rm.active', null); } route = { view: null }; render(); return; }
    if (t.dataset.activate) { activate(t.dataset.activate); return; }
    if (t.dataset.more) { const box = $(t.dataset.more); if (box) { box.hidden = false; box.classList.add('fresh'); } t.remove(); return; }
    if (t.dataset.nums !== undefined) {
      // The workings of the score and of the passages, shown together and kept open from one resume to the next.
      W.nums = !W.nums; t.setAttribute('aria-expanded', W.nums); t.textContent = W.nums ? 'Hide the numbers' : 'Show the numbers';
      $$($('pane-sheet'), '.nums').forEach(m => { m.hidden = !W.nums; }); return;
    }
    // Only a term chip in an open resume picks a term (a stray data-pick elsewhere once threw here).
    if (t.dataset.pick) { const doc = $('s-doc'); if (!W || !doc) return; W.pick = +t.dataset.pick; $$(doc, '.ev').forEach(r => { r.hidden = r.dataset.ev !== t.dataset.pick; }); $$(doc, '[data-pick]').forEach(b => b.setAttribute('aria-pressed', b === t)); return; }
    if (t.dataset.fittext !== undefined) { showFitText(t); return; }
    if (t.matches('[data-seg] > button')) {
      const group = t.parentNode, name = group.dataset.seg, value = t.dataset.v;
      if (group.closest('.pop')) closePop(true);
      if (t.getAttribute('aria-checked') === 'true') return;
      $$(group, 'button').forEach(b => b.setAttribute('aria-checked', b === t));
      // The ink glides to the new choice; where the page under the switch is drawn again, that waits for it.
      placeSegs(group);
      if (name === 'kind') { setTimeout(() => { location.hash = '#/add/' + value; }, 200); return; }
      if (name === 'area') {
        // "Not ranked" is the other set of projects; any kind of work is back among the ranked ones.
        const off = value === 'stopped', was = S.browse.scope === 'stopped';
        S.browse.scope = off ? 'stopped' : 'computational'; S.browse.area = off ? '' : value;
        if (off !== was) { S.browse.q = ''; S.browse.graded = false; $('main').scrollTop = 0; }
        drawBrowse(); return;
      }
      if (name === 'sort') { S.browse.sort = value; S.prefs.sort = value; savePrefs(); drawBrowseList(); return; }
      if (name === 'tab') { W.tab = value; $('s-doc').innerHTML = docHTML(W.detail); return; }
      S.prefs[name] = name === 'mode' ? value : Number(value); savePrefs();
      // A sliding switch is given the time to slide before the page under it is drawn again.
      setTimeout(rerank, 230);
      return;
    }
    if (t.dataset.clear !== undefined) { S.browse.q = ''; S.browse.area = ''; S.browse.graded = false; drawBrowse(); return; }
    if (t.dataset.keep) { toggleKeep(t.dataset.keep); return; }
    if (t.dataset.eg) { const egs = route.kind === 'resume' ? RESUMES : EXAMPLES; closePop(false); $('a-text').value = egs[t.dataset.eg][2]; S.draft[route.kind].text = $('a-text').value; S.draft[route.kind].file = null; S.draft[route.kind].error = ''; drawFilebar(); reading(true); return; }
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
      const v = input.value.trim(); if (keep && v) { m.name = v; saveMine(); if (route.view === 'placed' && route.id === id) document.title = v + ' · Resume Matcher'; if (S.list && S.list.back === '#/r/' + enc(id)) S.list.label = 'Where ' + v + ' ranks best'; }
      // The page may have changed under the box (a link followed while it was open).
      if (document.contains(input)) drawPlacedHead();
      drawRail();
    };
    input.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); save(true); } else if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); save(false); } });
    input.addEventListener('blur', () => save(true));
  }
  document.addEventListener('input', e => {
    if (e.target.id === 'b-q') { S.browse.q = e.target.value; drawBrowseList(); }
    if (e.target.id === 'a-text') { S.draft[route.kind].text = e.target.value; reading(); }
    if (e.target.id === 'j-q') { J.q = e.target.value; J.sel = 0; J.enter = false; drawJump(); $('j-list').scrollTop = 0; }
  });
  document.addEventListener('change', e => {
    if (e.target.id === 'file' && e.target.files && e.target.files[0]) takeFile(e.target.files[0], S.chooseKind);
    // Another of your resumes, shown in this project's list in place of the one there; it becomes the one shown everywhere.
    if (e.target.id === 'how-pick') { location.hash = '#/how' + (e.target.value ? '/' + enc(e.target.value) : ''); return; }
    if (e.target.id === 'you-pick' && W && W.rank) {
      const id = e.target.value; S.active = id; store('rm.active', id); S.fit = null; W.extra = id; W.plain = null;
      drawRail();
      const reading = /^r-/.test(route.rid || '') ? null : W.rid, pid = W.id;
      if (!reading && route.rid) location.hash = href(pid);
      Promise.all([rankRequest(reading), baseRequest()]).then(got => { if (!W || W.id !== pid) return; W.rank = got[0]; drawHead(); drawYou(); drawList(false); }).then(() => ensureFit());
    }
  });
  document.addEventListener('keydown', e => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;
    if (J) {
      if (e.key === 'Escape') { e.preventDefault(); closeJump(); return; }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); moveJump(e.key === 'ArrowDown' ? 1 : -1); return; }
      if (e.key === 'Enter') {
        e.preventDefault();
        // The answer to what is typed may still be on its way: Enter then opens its first row when it comes.
        if (J.q.trim() && !S.found[J.q.trim()]) { J.enter = true; return; }
        if (J.items.length) { const p = J.items[J.sel]; closeJump(); S.listOn = false; location.hash = href(p.id); }
        return;
      }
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
    // Side by side, the arrow keys scroll the column being read.
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && list.length && !route.side) { const to = e.key === 'ArrowDown' ? Math.min(list.length - 1, at + 1) : Math.max(0, at - 1); location.hash = href(W.id, list[at < 0 ? 0 : to].id); e.preventDefault(); }
    else if ((e.key === 'k' || e.key === 'K') && W.rid) toggleKeep(W.rid);
    else if (e.key === 'Escape' && (W.rid || route.cmp)) location.hash = route.side && W.rid ? href(W.id, W.rid) : href(W.id);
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
      v.innerHTML = '<div class="veil__half veil__half--one on" data-veil="' + route.kind + '">' + icon(res ? 'user' : 'doc') + '<b>Drop to add it as ' + (res ? 'a resume' : 'a project description') + '</b></div>';
      return;
    }
    v.innerHTML = '<div class="veil__half" data-veil="resume">' + icon('user') + '<b>Drop to add it as a resume</b><span>and see where it ranks in every project’s list</span></div><div class="veil__half" data-veil="project">' + icon('doc') + '<b>Drop to add it as a project description</b><span>and rank the resumes for it</span></div>';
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
  // An address changed while the page is still starting is drawn when it has started (boot draws whatever the address then says).
  window.addEventListener('hashchange', () => { if (S.overview) render(); });
  // Another tab of this browser changed what the browser keeps. Each tab saves a whole list at a time, so this
  // one takes the other's copy first; otherwise its next save would undo what the other tab did.
  window.addEventListener('storage', e => {
    if (!e.key || e.key.indexOf('rm.') !== 0 || !S.overview) return;
    if (e.key === 'rm.mine') { S.mine = store('rm.mine') || []; S.fit = null; checkMine().catch(() => {}).then(() => { drawRail(); drawBanner(); if (route.view === 'home') drawHome(); }); }
    else if (e.key === 'rm.kept') { S.kept = store('rm.kept') || {}; drawRail(); if (route.view === 'short') drawShort(); }
    else if (e.key === 'rm.active') { S.active = store('rm.active') || null; S.fit = null; }
    else if (e.key === 'rm.recent') { S.recent = store('rm.recent') || []; drawRail(); }
    else if (e.key === 'rm.removed') S.removed = store('rm.removed') || [];
    else if (e.key === 'rm.prefs') { Object.assign(S.prefs, store('rm.prefs') || {}); if (!document.querySelector('.pop:not([hidden])') && (route.view === 'project' || route.view === 'placed')) rerank(); }
  });
  window.addEventListener('resize', () => { drawLinks(); sizeSide(); });
  // The description opened beside one resume stays open for the next, until it is closed.
  document.addEventListener('toggle', e => { if (e.target.id === 'pdesc' && W) W.descOpen = e.target.open; }, true);
  // Has the server lost what this browser added (a restart)? Asked when the tab is come back to, and when an
  // answer arrives from a new run of the server. The page is drawn again only if what is held has changed.
  let rechecking = false;
  function recheck() {
    if (!S.overview || !S.mine.length || rechecking) return;
    rechecking = true;
    checkMine().then(changed => {
      rechecking = false;
      if (!changed) return;
      S.fit = null;
      // The form being filled in is left alone; anything else is drawn again from what is held now.
      if (route.view === 'add') { drawRail(); drawBanner(); } else { route = { view: null }; render(); ensureFit(); }
    }, () => { rechecking = false; });
  }
  window.addEventListener('focus', recheck);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) recheck(); });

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
      }).catch(e => { P().innerHTML = '<div class="boot"><h1>Resume Matcher</h1>' + failure(e) + (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) ? '<p class="meta">Start it from the project folder with <span class="pid">python -B -m app.server</span>, then reload this page.</p>' : '<p class="meta">Reload this page in a moment.</p>') + '</div>'; });
    };
    wait();
  }
  boot();
})();
