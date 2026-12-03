"""The hard layer: categorical eligibility, applied at query time.

Two gates
---------
1. Project gate  - does this grant actually describe a computational need? A pure
   wet-bench project should match no resume, and reporting that is a finding.
2. Resume gate   - does this resume evidence a computational STEM education? This is the
   "education field requirement" from the meeting.

Every decision returns a REASON CODE, never a bare boolean, so the interface can explain an
exclusion and the write-up can carry an error analysis.

Why this runs at query time, not in cleaning
--------------------------------------------
The course requires a collection of 500-1000+ documents. If ineligible resumes were dropped
during preprocessing, the collection would shrink to whatever survives the filter. Keeping
every cleaned resume indexed and filtering at retrieval time keeps the collection at its
full size and makes the hard layer a system feature instead of a reduction. Same results,
very different answer to "how big is your collection?".
"""
from __future__ import annotations

import re
from typing import Dict, List, Tuple

# --------------------------------------------------------------------------- reason codes
PASS = "PASS"
PASS_DEGREE_UNKNOWN = "PASS_DEGREE_UNKNOWN"
PASS_SKILL_EVIDENCE = "PASS_SKILL_EVIDENCE"
PROJECT_NOT_COMPUTATIONAL = "PROJECT_NOT_COMPUTATIONAL"
RESUME_NO_STEM_DEGREE = "RESUME_NO_STEM_DEGREE"
RESUME_NO_DEGREE_FOUND = "RESUME_NO_DEGREE_FOUND"

# ------------------------------------------------------- project gate: computational need
# Grouped so the report can say WHICH kind of computational need a project has.
PROJECT_SIGNALS: Dict[str, List[str]] = {
    "machine_learning": [
        r"machine learning", r"deep learning", r"artificial intelligence",
        r"neural network", r"predictive model\w*", r"classifier", r"random forest",
        r"supervised learning", r"unsupervised learning",
    ],
    "statistics": [
        r"statistical model\w*", r"statistical analys\w+", r"biostatistic\w*",
        r"regression", r"bayesian", r"mixed[- ]effects", r"survival analys\w+",
        r"power analys\w+", r"causal inference",
    ],
    "informatics_data": [
        r"bioinformatic\w*", r"informatics", r"data mining", r"big data",
        r"data science", r"database", r"data management", r"data integration",
        r"data harmoniz\w+", r"data warehouse", r"registry",
    ],
    "nlp_ehr": [
        r"natural language processing", r"\bnlp\b", r"text mining",
        r"electronic health record\w*", r"\behr\b", r"clinical note\w*",
        r"free[- ]text",
    ],
    "imaging": [
        r"image analys\w+", r"image segmentation", r"image processing",
        r"computer vision", r"quantitative imaging", r"radiomic\w*",
        r"morphometr\w+",
    ],
    "omics_pipeline": [
        r"rna[- ]seq", r"single[- ]cell", r"variant calling", r"genomic analys\w+",
        r"sequencing data", r"transcriptomic\w*", r"proteomic\w*",
        r"computational pipeline", r"analysis pipeline",
    ],
    "modeling_simulation": [
        r"computational model\w*", r"mathematical model\w*", r"simulation\w*",
        r"in silico", r"agent[- ]based model\w*", r"dynamical system\w*",
    ],
    "software_engineering": [
        r"software develop\w+", r"software tool\w*", r"algorithm\w*",
        r"web application", r"mobile app\w*", r"\bapi\b", r"open[- ]source tool\w*",
    ],
    "signal_timeseries": [
        r"signal processing", r"time[- ]series", r"wearable\w*", r"sensor data",
        r"accelerometr\w+", r"\beeg\b", r"\becg\b",
    ],
}
_PROJECT_RE = {k: [re.compile(p, re.I) for p in v] for k, v in PROJECT_SIGNALS.items()}

# ----------------------------------------------------------- resume gate: education field
DEGREE_LEVELS: Dict[str, List[str]] = {
    "doctorate": [r"\bph\.?\s?d\b", r"\bdoctorate\b", r"\bdoctoral\b", r"\bd\.?sc\b", r"\bsc\.?d\b"],
    "masters": [
        r"\bmaster(?:'?s)?\b", r"\bm\.?\s?s\.?(?:c)?\b", r"\bm\.?eng\b",
        r"\bm\.?tech\b", r"\bmba\b", r"\bm\.?p\.?h\b",
        r"\bm\.?s\.?(?:ee|me|ie|cs|it)\b",   # not "msce": here it is a misspelt MCSE
    ],
    "bachelors": [
        r"\bbachelor(?:'?s)?\b", r"\bb\.?\s?s\.?(?:c)?\b", r"\bb\.?a\.?\b",
        r"\bb\.?tech\b", r"\bb\.?eng\b",
        # Abbreviations that carry more than two letters: BBA, BSBA, BSBE, BSEE, BSCS.
        r"\bb\.?b\.?a\b", r"\bb\.?s\.?b\.?[ae]\b", r"\bb\.?s\.?(?:ee|me|ce|ie|cs|it|is)\b",
    ],
    "associates": [r"\bassociate(?:'?s)?\s+(?:degree|of|in)\b", r"\ba\.?a\.?s?\b"],
}
_DEGREE_RE = {k: [re.compile(p, re.I) for p in v] for k, v in DEGREE_LEVELS.items()}

STEM_FIELDS: Dict[str, List[str]] = {
    # The second line of each of these two groups was added after reading the degree
    # evidence of every INFORMATION-TECHNOLOGY resume the gate kept out (the category
    # report). Five stated a computing degree in words the first list did not have:
    # cybersecurity, computer networking systems, computer system engineer, information
    # management technology, information and business systems technology.
    "computer_science": [
        r"computer science", r"computer engineering", r"software engineering",
        r"computer and information", r"\bcomp\.? sci\b",
        r"computer systems? engineer\w*", r"computer network\w*", r"\b[bm]\.?s\.?cs\b",
        # r"computer programming" was tried and withdrawn: it let in three resumes on a
        # diploma or a course of that name listed after a degree in accounting.
    ],
    "information_science": [
        r"information science", r"information system\w*", r"information technology",
        r"library and information", r"\bmsis\b", r"informatics",
        r"cyber\s?security", r"information security", r"information assurance",
        r"information management technology", r"information (?:and|&) \w+ systems",
        r"\b[bm]\.?s\.?i[ts]\b",
    ],
    "data_science": [
        r"data science", r"data analytic\w*", r"business analytic\w*",
        r"machine learning", r"artificial intelligence",
    ],
    "statistics": [
        r"statistic\w*", r"biostatistic\w*", r"\bactuarial\b", r"econometric\w*",
    ],
    "mathematics": [
        r"mathematic\w*", r"applied math\w*", r"operations research",
        r"computational science",  # NOTE: bare r"math" removed: it matched "math education" and
        # "virginia math sol test" in teaching resumes, admitting non-computational degrees.
    ],
    "bioinformatics": [
        r"bioinformatic\w*", r"computational biolog\w*", r"systems biolog\w*",
        r"computational neuroscience", r"quantitative biolog\w*",
    ],
    "engineering": [
        r"electrical engineering", r"biomedical engineering", r"industrial engineering",
        r"mechanical engineering", r"chemical engineering", r"\bengineering\b",
        r"\bb\.?s\.?(?:ee|me|ce|ie)\b", r"\bm\.?s\.?(?:ee|me|ie)\b",   # BSEE, MSME: the
        # field is in the letters
    ],
    "physical_science": [r"\bphysics\b", r"astronom\w+", r"geophysic\w*"],
    # r"public health" removed: a plain MPH is not a computational STEM degree under
    # our own definition. epidemiology and health informatics are, so they stay.
    "quantitative_health": [r"epidemiolog\w+", r"health informatics"],
}
_FIELD_RE = {k: [re.compile(p, re.I) for p in v] for k, v in STEM_FIELDS.items()}

# Computational tooling anywhere in the resume. Not the gate in strict mode, but reported,
# and it is the gate's fallback in lenient mode.
SKILL_PATTERNS = [
    r"\bpython\b", r"\br programming\b", r"\brstudio\b", r"\bsql\b", r"\bsas\b",
    r"\bstata\b", r"\bmatlab\b", r"\bspss\b", r"\bjava\b", r"\bc\+\+\b", r"\bscala\b",
    r"\btensorflow\b", r"\bpytorch\b", r"\bscikit[- ]learn\b", r"\bpandas\b",
    r"\bnumpy\b", r"\bhadoop\b", r"\bspark\b", r"\btableau\b", r"\bpower bi\b",
    r"machine learning", r"data analysis", r"statistical analys\w+", r"\betl\b",
    r"data visuali\w+", r"\bgit\b", r"\blinux\b", r"\bdocker\b",
]
_SKILL_RE = [re.compile(p, re.I) for p in SKILL_PATTERNS]

# Isolate an education section when the resume has one.
_EDU_HEADING_RE = re.compile(
    r"\b(education(?:\s+and\s+training)?|academic\s+background|academic\s+qualification\w*)\b",
    re.I,
)
_NEXT_HEADING_RE = re.compile(
    r"\b(experience|employment|skills|certifications?|professional\s+\w+|"
    r"work\s+history|summary|highlights|accomplishments|affiliations|publications|"
    r"languages|interests|references|awards|training)\b",
    re.I,
)
# A degree and a field must be this close, in characters, to count as a pairing. The
# field normally follows the degree word ("bachelor of science : computer science"), so
# that side is wide. It sometimes comes just before ("electrical engineering bsee"), so
# that side is narrow. The first version used 120 on both sides, and the wide look
# backwards paired a bachelor's in criminal justice with "cyber security" from the list
# of courses of the degree above it.
PAIR_AFTER = 120
PAIR_BEFORE = 45
# One resume layout puts the field first and the school between it and the next degree
# line: "information systems 2014 park university gpa: 3.5 bachelor of science : ...".
# A field that far back is accepted only when a school name lies in between, which is
# what tells an education entry from a course title or a sentence.
PAIR_BEFORE_WITH_SCHOOL = 120
_SCHOOL_RE = re.compile(r"\b(?:university|college|institute|school|academy|polytechnic)\b", re.I)

# ---- two guards added after the 60-row audit ------------------------------------------
# The audit found that 5 of 30 sampled passes should not have passed, and every one was
# the same mistake: the right two words close together, meaning something else.
#
# Guard 1. A degree word that is not a degree. "ms" is also Microsoft ("ms office",
# "ms sql server") and a title ("mr./ms."); "master" is also a job and a thing ("scrum
# master", "master records", "master calendar"). One resume passed on "scrum masters"
# next to "computer science" with no degree in it at all.
_MS_PRODUCT_RE = re.compile(
    r"[\s\-/]*(?:office|word|excel|access|sql|project|visio|outlook|power\s?point|"
    r"share\s?point|windows|dos|exchange|dynamics|lync|publisher|works|teams|server|suite|"
    r"applications?|products?|front\s?page|infopath|onenote|crm|azure|visual|internet|"
    r"explorer|money|paint|mail|query|great plains|navision|test|biztalk|iis|active|vista|"
    r"xp|nt|ssis|ssrs|ssas|net|access|words?)\b", re.I)
_MS_TITLE_BEFORE_RE = re.compile(r"(?:mrs?\.?\s*/\s*|dear\s+)$", re.I)
_MASTER_JOB_BEFORE_RE = re.compile(
    r"(?:scrum|web|file|item|customer|vendor|material|station|quarter|head|pay|task|"
    r"grand|drill|jump|harbor|toast|road|belt|dock|yard|bag|ring)\s*$", re.I)
_MASTER_THING_AFTER_RE = re.compile(
    r"\s+(?:data|records?|calendar|pages?|tables?|vendor|black|files?|schedul\w+|plans?|"
    r"lists?|production|control|electrician|technician|mechanic|gardener|trainer|cylinder|"
    r"keys?|budget|agreements?|service|card|bedroom|sergeant|chief|instructor|certified|"
    r"batch|catalog|inventory|items?|patient|franchise|templates?|slides?|of\s+ceremon\w+|"
    r"documents?|contracts?|polic\w+|accounts?|licen[cs]e|plumber|barber|stylist|teacher|"
    r"scheduler|planner|tech|golf|sommelier|truck|class|mason|carpenter|chef|gunner|"
    r"control|leases?|customer|material|playbook|menu|recipes?|formula|label|spreadsheet|"
    r"workbook|database|servers?|image|branch|repository|trainers?)\b", re.I)


def _is_degree(text: str, m: re.Match) -> bool:
    """True unless this degree word is being used for something that is not a degree."""
    word = m.group(0).lower()
    if word == "ms":
        if _MS_PRODUCT_RE.match(text, m.end()):
            return False
        if _MS_TITLE_BEFORE_RE.search(text[max(0, m.start() - 8):m.start()]):
            return False
    elif word.startswith("master"):
        if _MASTER_JOB_BEFORE_RE.search(text[max(0, m.start() - 12):m.start()]):
            return False
        if _MASTER_THING_AFTER_RE.match(text, m.end()):
            return False
    return True


def _degree_hits(text: str, lo: int = 0, hi: int = None) -> List[Tuple[str, int, int]]:
    """Every real degree word between lo and hi, as (level, start, end)."""
    hi = len(text) if hi is None else hi
    return [(level, m.start(), m.end())
            for level, pats in _DEGREE_RE.items()
            for p in pats
            for m in p.finditer(text, lo, hi)
            if _is_degree(text, m)]


# Guard 2. A field word that names something other than the degree's field. In the
# audit: "bachelor of arts : business management coursework in computer science",
# "b.a sociology ... information technology certificate", "mba : finance ... teaching
# assistant statistics", "bachelor of arts in family studies ... passed cbest
# mathematics". A course, a certificate, a job and an exam, each beside a degree in
# something else.
_NOT_THE_FIELD_BEFORE_RE = re.compile(
    r"(?:course\s?work|courses|course|classes|class|minors?|minored|certificate|certification|"
    r"certified|training|trained|electives?(?:\s+emphasis)?)\s+(?:in|on|of|:)?\s*"
    r"(?:\w+\s+(?:and|&)\s+)?$|"
    r"(?:teaching\s+assistant|tutor\w*|taught|teach\w*|passed|exam\w*|test\w*|cbest|praxis|"
    r"instructor|lecturer)\s*(?:of|in|for|:)?\s*$", re.I)
_NOT_THE_FIELD_AFTER_RE = re.compile(
    r"\s*(?:certificat\w*|cert\b|courses?|course\s?work|classes|class|training|club|"
    r"teacher|tutor\w*|instructor|department|dept|lab\s+assistant|exam\w*|test\b)", re.I)


# A list of courses can run long: "relevant courses collaboration, communication, critical
# infrastructure and cyber security, ...". Everything in it is a course title until the
# next degree word starts a new entry.
_COURSE_LIST_RE = re.compile(r"\b(?:course\s?work|courses)\b", re.I)
COURSE_LIST_REACH = 200


def _in_course_list(text: str, position: int) -> bool:
    """True if position sits inside a list of courses: the word "courses" or "coursework"
    occurs in the 200 characters before it with no degree word in between."""
    start = max(0, position - COURSE_LIST_REACH)
    last = None
    for last in _COURSE_LIST_RE.finditer(text, start, position):
        pass
    return last is not None and not _degree_hits(text, last.end(), position)


def _field_groups(text: str, lo: int, hi: int, degree_start: int = None) -> List[str]:
    """The STEM field groups that start between lo and hi, ignoring field words that are
    attached to a course, a certificate, a job or an exam.

    degree_start is where the degree word being paired begins. A field more than
    PAIR_BEFORE characters ahead of it counts only with a school name in between.
    """
    groups = []
    for name, pats in _FIELD_RE.items():
        for p in pats:
            found = False
            # Search a little past hi so a field that starts inside the window is not
            # lost for ending outside it.
            for m in p.finditer(text, lo, min(len(text), hi + 40)):
                if m.start() >= hi:
                    break
                if (degree_start is not None and m.start() < degree_start - PAIR_BEFORE
                        and not _SCHOOL_RE.search(text, m.end(), degree_start)):
                    continue
                if _NOT_THE_FIELD_BEFORE_RE.search(text[max(0, m.start() - 40):m.start()]):
                    continue
                if _in_course_list(text, m.start()):
                    continue
                if _NOT_THE_FIELD_AFTER_RE.match(text, m.end()):
                    continue
                found = True
                break
            if found:
                groups.append(name)
                break
    return groups


def _match_groups(text: str, compiled: Dict[str, List[re.Pattern]]) -> List[str]:
    return [name for name, pats in compiled.items() if any(p.search(text) for p in pats)]


def education_section(text: str) -> str:
    """Return the education section if one can be located, else an empty string.

    Picks the education heading that actually introduces a degree, rather than the first
    occurrence of the word "education" in the document. That distinction matters: in a
    resume the word appears constantly in job prose ("general education elementary school
    students", "health education"), and anchoring on the first hit returned a span of
    employment history with no degree in it. Measured on the livecareer corpus, the
    first-match version reported 864 resumes as RESUME_NO_DEGREE_FOUND; a hand audit of 12
    of those found 7 were parser misses where the degree sat elsewhere in the document.
    Choosing the best heading instead moves the eligible pool from 318 to 361 and reduces
    NO_DEGREE_FOUND to 379, while dropping only 2 resumes that previously passed.
    """
    span = _education_span(text)
    return text[span[0]:span[1]] if span else ""


def _education_span(text: str):
    """Where the education section starts and ends in the text, or None.

    The gate works on the whole text with these two positions, and not on a cut-out
    copy of the section, so that its guards can read the word just past the section's
    end. That word matters: in "b.a sociology ... information technology certificate"
    the section stops at "certificate" because it looks like the next heading, and a
    gate that could not see it took information technology for the degree's field.
    """
    best, best_score = None, 0
    for m in _EDU_HEADING_RE.finditer(text):
        start = m.end()
        nxt = _NEXT_HEADING_RE.search(text, start)
        end = nxt.start() if nxt else min(len(text), start + 1500)
        if not text[start:end].strip():
            continue
        # A real education block states a degree close to its heading. Score each
        # candidate by how many kinds of degree word appear in its first 250 characters.
        head_end = min(end, start + 250)
        score = sum(1 for pats in _DEGREE_RE.values() for p in pats
                    if any(_is_degree(text, dm) for dm in p.finditer(text, start, head_end)))
        if score > best_score:
            best, best_score = (start, end), score
    return best


def _paired_degree_field(text: str, lo: int = 0, hi: int = None) -> Tuple[List[str], List[str]]:
    """Degrees and fields stated close together between lo and hi.

    Keeps "M.S. in Statistics" while rejecting a resume that mentions a bachelor's in
    marketing in one place and the word "engineering" four paragraphs away.
    """
    hi = len(text) if hi is None else hi
    degrees_found: List[str] = []
    fields_found: List[str] = []
    for level, start, end in _degree_hits(text, lo, hi):
        fields = _field_groups(text, max(lo, start - PAIR_BEFORE_WITH_SCHOOL),
                               min(hi, end + PAIR_AFTER), degree_start=start)
        if fields:
            if level not in degrees_found:
                degrees_found.append(level)
            for f in fields:
                if f not in fields_found:
                    fields_found.append(f)
    return degrees_found, fields_found


def assess_project(abstract: str, terms: str = "", title: str = "") -> Dict:
    """Project gate. Does this grant describe a computational need?"""
    blob = " ".join(x for x in (title, abstract, terms) if x)
    signals = _match_groups(blob, _PROJECT_RE)
    # The words that made each signal group fire. Kept for two reasons: the interface
    # can show WHY a grant passed, and those words are the most direct statement of the
    # grant's computational need, so the soft layer can use them as a focused query.
    evidence: Dict[str, List[str]] = {}
    for group in signals:
        found: List[str] = []
        for p in _PROJECT_RE[group]:
            for m in p.finditer(blob):
                phrase = " ".join(m.group(0).lower().split())
                if phrase not in found:
                    found.append(phrase)
        evidence[group] = found
    return {
        "computational": bool(signals),
        "signals": signals,
        "signal_count": len(signals),
        "evidence": evidence,
        "has_abstract": bool(abstract and abstract.strip()),
    }


def assess_resume(text: str, category: str = "") -> Dict:
    """Resume gate. Does this resume evidence a computational STEM education?

    Looks in the education section when one exists, and falls back to the whole document
    otherwise. Records which path was used so the report can show how often the heuristic
    had to guess.
    """
    span = _education_span(text)
    scope = "education_section" if span else "full_document"
    lo, hi = span if span else (0, len(text))

    degrees, fields = _paired_degree_field(text, lo, hi)
    # A degree mention without a matched field is not proof of a non-STEM degree.
    # Keep the historical reason code: it means no computational field was detected.
    any_degree = []
    for level, _, _ in _degree_hits(text, lo, hi):
        if level not in any_degree:
            any_degree.append(level)
    skills = sorted({p.pattern.strip(r"\b") for p in _SKILL_RE if p.search(text)})

    if degrees and fields:
        eligible_strict, reason = True, PASS
    elif any_degree:
        eligible_strict, reason = False, RESUME_NO_STEM_DEGREE
    else:
        eligible_strict, reason = False, RESUME_NO_DEGREE_FOUND

    return {
        "scope": scope,
        "degree_levels": degrees,
        "degree_levels_any": any_degree,
        "stem_fields": fields,
        "skill_evidence": skills,
        "skill_evidence_count": len(skills),
        "category": category,
        "eligible_strict": eligible_strict,
        "reason_strict": reason,
        # Lenient: a STEM degree, or strong computational tooling evidence without one.
        "eligible_lenient": eligible_strict or len(skills) >= 3,
        "reason_lenient": PASS if eligible_strict else (
            PASS_SKILL_EVIDENCE if len(skills) >= 3 else reason
        ),
    }
