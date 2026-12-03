"""PII scrubbing for resume text.

Scope and honesty about it
--------------------------
The deterministic categories (email, phone, URL, SSN, ZIP) are handled by pattern matching
and are reliable. Street addresses are pattern matching too, but took two attempts: see
the note above ADDRESS_ZIP_RE for what the first one got wrong. Person names are not deterministically detectable
without a model: this module removes a leading name line when one is present and will use
spaCy NER for in-body names if spaCy and a model happen to be installed, but it does NOT
claim to remove every name. State that limitation in the write-up rather than implying the
corpus is fully de-identified.

Run on original case, then lowercase downstream. Case carries most of the signal the
address and name patterns rely on.
"""
from __future__ import annotations

import re
from collections import Counter
from typing import Dict, Tuple

PLACEHOLDER = {
    "email": " [EMAIL] ",
    "phone": " [PHONE] ",
    "url": " [URL] ",
    "ssn": " [SSN] ",
    "address": " [ADDRESS] ",
    "zip": " [ZIP] ",
    "name": " [NAME] ",
    "dob": " [DOB] ",
    "personal": " [PERSONAL] ",
}

# Some source text has spaces around the separators. Don't span line breaks or
# read the period plus space at the end of a sentence as another domain separator.
_DOMAIN_DOT = r"(?:\.|[ \t]+\.[ \t]*)"
EMAIL_RE = re.compile(
    rf"(?<![\w.+-])[\w.+-]+[ \t]*@[ \t]*[\w-]+(?:{_DOMAIN_DOT}[\w-]+)*"
    rf"{_DOMAIN_DOT}[a-z]{{2,}}\b", re.I,
)

# US phone shapes: 412-555-1234, (412) 555-1234, 412.555.1234, +1 412 555 1234
PHONE_RE = re.compile(
    r"(?<!\d)(?:\+?1[\s.-]?)?(?:\(\d{3}\)|\d{3})[\s.-]?\d{3}[\s.-]?\d{4}(?!\d)"
)

URL_RE = re.compile(r"\b(?:https?://|www\.)\S+|\b(?:linkedin|github)\.com/\S+", re.I)

SSN_RE = re.compile(r"(?<!\d)\d{3}-\d{2}-\d{4}(?!\d)")

# ---- street addresses --------------------------------------------------------------
# The first version of this rule was "a number, up to four words, a street word". Read
# against the collection it fired 235 times and about 45 of those were addresses. The
# rest were content: "a 520 unit apartment complex", "Microsoft Office 2007 Suite",
# "2012 St. Petersburg College", "2012 First Place", "a 30 minute drive". A number
# followed by a word that can end a street name is not evidence of an address.
#
# What an address has that those do not is either a ZIP code right after it, or the
# full shape: a house number that is not a year, a capitalised street name, and a word
# that only streets end in. So there are two rules, and a match needs one of them.
_STREET_SURE = r"street|avenue|ave|boulevard|blvd|road|rd|lane|drive|highway|hwy|parkway|pkwy"
_STREET_ANY = (_STREET_SURE + r"|st|dr|ln|court|ct|circle|cir|way|place|pl|terrace|ter|"
               r"suite|ste|apt|apartment|unit")
_UNIT_TAIL = r"(?:\s*[,|]?\s*(?:apt|suite|ste|unit|#)\s*\.?\s*#?[\w-]+)?"
_NOT_MID_NUMBER = r"(?<![\d$/,.\-])"

# Rule A: any street word, any capitalisation, but a ZIP code within 45 characters.
#         "130 technology drive. Georgetown, KY 40324"
ADDRESS_ZIP_RE = re.compile(
    _NOT_MID_NUMBER + rf"\d{{1,6}}\s+(?:[\w.'#-]+\s+){{1,5}}(?:{_STREET_ANY})\b\.?" + _UNIT_TAIL
    + r"(?=[\s\S]{0,45}?\b\d{5}(?:-\d{4})?\b)", re.I)

# Rule B: no ZIP needed, but the number is not a year, the street name is capitalised
#         and the last word is one only streets use. "4901 Village Creek Road"
ADDRESS_SHAPE_RE = re.compile(
    _NOT_MID_NUMBER + r"(?!(?:19|20)\d\d\b)\d{1,6}\s+(?:(?:[NSEW]|North|South|East|West)\.?\s+)?"
    rf"(?:[A-Z][A-Za-z'-]*\s+){{1,3}}(?i:{_STREET_SURE})\b\.?" + _UNIT_TAIL)

# Rule C: an address announced by its label, which is how the resumes that carry a
#         personal-details block write it ("Permanent Address : Plot No 70-A, ..."). It
#         stops at a newline or the next personal label or resume heading. Some CSV
#         rows put the whole resume on one line, so a newline check isn't enough.
_NEXT_PERSONAL_LABEL = (
    r"\[(?:DOB|PERSONAL|PHONE|EMAIL|ZIP)\]|\b(?:date\s+of\s+birth|d\.?o\.?b|sex|gender|marital|"
    r"nationality|passport|languages?\s+known|phone|mobile|contact\s+no|e-?mail|declaration|"
    r"hobbies|father|mother|(?:permanent|present)\s+address)\b")
_NEXT_RESUME_HEADING = (
    r"\b(?:education|(?:technical\s+)?skills|(?:professional\s+|work\s+)?experience|"
    r"work\s+history|employment\s+history|qualifications|(?:professional\s+)?summary|"
    r"certifications|projects|references)\b"
)
ADDRESS_LABEL_RE = re.compile(
    r"\b(?:permanent|present|current|residential|mailing|home|correspondence|communication|"
    r"postal)[ \t]+address[ \t]*[:\-][ \t]*"
    rf"(?:(?!{_NEXT_PERSONAL_LABEL}|{_NEXT_RESUME_HEADING})[^\x0d\n]){{1,200}}", re.I)

# ZIP only when it follows a state abbreviation or a city-comma pattern, so that bare
# four or five digit numbers (years, counts, salaries) survive.
ZIP_RE = re.compile(
    r"\b(?:A[KLRZ]|C[AOT]|D[CE]|FL|GA|HI|I[ADLN]|K[SY]|LA|M[ADEINOST]|N[CDEHJMVY]|"
    r"O[HKR]|PA|RI|S[CD]|T[NX]|UT|V[AT]|W[AIVY])\s*,?\s*(\d{5})(?:-\d{4})?\b"
)

_NAME_LINE_RE = re.compile(r"^[A-Z][a-z]+(?:\s+[A-Z]\.?)?(?:\s+[A-Z][a-z'-]+){1,2}$")

# ---- personal details that are not contact details --------------------------------
# Found by reading the collection, not anticipated: 46 resumes state a date of birth,
# and around 30 go on to list sex, marital status, nationality, place of birth,
# religion, a parent's name or a passport number. None of it describes a skill, some of
# it is a protected attribute, and a passport number is an identifier in its own right.
_DATE_PART = (r"(?:\d{1,4}(?:st|nd|rd|th)?|of|jan\w*|feb\w*|fre\w*|mar\w*|apr\w*|may|jun\w*|"
              r"jul\w*|aug\w*|sep\w*|oct\w*|nov\w*|dec\w*|years?|yrs?\.?|old|age)")
DOB_RE = re.compile(
    r"\b(?:date\s+of\s+birth|birth\s*date|d\.?o\.?b\.?)\s*[:\-]?\s*"
    r"(?:" + _DATE_PART + r"[\s,.\-/():]*){1,8}", re.I)

PERSONAL_RES = [re.compile(p, re.I) for p in (
    r"\bmarital\s+status\s*[:\-]\s*\w+",
    r"\b(?:sex|gender)\s*[:\-]\s*\w+",
    r"\b(?:nationality|citizenship)\s*[:\-]\s*[\w.]+",
    r"\breligion\s*[:\-]\s*\w+(?:\s+of\s+\w+)?",
    r"\bpassport\s*(?:no\.?|number|#)?\s*[:\-]\s*[a-z]{0,2}\s?\d[\w-]*",
    r"\bplace\s+of\s+birth\s*[:\-]\s*[\w.]+(?:\s*,\s*[\w.]+)?",
    r"\bage\s*[:\-]\s*\d{1,2}(?:\s*(?:years?|yrs?)\.?(?:\s+old)?)?",
)]
# Case-sensitive on purpose: the name is recognised by its capitals.
_TITLES = r"(?:(?:Mr|Mrs|Ms|Miss|Dr|Prof|Shri|Smt|Late)\.?\s*)*"
PARENT_NAME_RE = re.compile(
    r"\b(?:[Ff]ather|[Mm]other|[Hh]usband|[Ss]pouse|[Ww]ife)(?:'s|s)?\s+[Nn]ame\s*(?:&\s*)?[:\-]\s*"
    + _TITLES + r"(?:[A-Z][\w.'-]*\s*){1,4}")

# ---- a name announced by its label -------------------------------------------------
# Found while reading audit evidence, after the header rule below was already in place:
# a handful of resumes end with a personal-details block that says "Name : ...", and
# one lists each job's "Supervisor's Name: ...". The second kind is somebody else's
# name, which the person named never agreed to publish.
OTHER_NAME_RE = re.compile(
    r"\b(?:Supervisor|Manager|Reference|Referee|Guardian)(?:'s|s)?\s+[Nn]ame\s*[:\-]\s*"
    + _TITLES + r"(?:[A-Z][\w.'-]*\s*|and\s+){1,6}")
# "Name :" alone is also how a form labels a company, a project or a course. It is read
# as a person only when the words around it say so: "personal" just before it, or a
# birth date or other personal line just after it.
OWN_NAME_RE = re.compile(
    r"(?<![A-Za-z'])((?:(?:Full|Candidate|Applicant)\s+)?Name)\s*[:\-]\s*"
    + _TITLES + r"((?:[A-Z][\w.'-]*\s*){1,4})")
_NOT_A_PERSONS_NAME = re.compile(
    r"(?:company|project|client|organi[sz]ation|course|file|user|domain|product|school|"
    r"institution|employer|job|brand|business|server|host|computer|database|table|account|"
    r"team|cent(?:er|re)|last|first|middle)\s*$", re.I)


def scrub_own_name(text: str, word_df: Dict[str, int], n_docs: int) -> Tuple[str, int]:
    """Remove a name stated as "Name : ..." in a personal-details block.

    Once the name is known, its other occurrences in the same resume are removed too
    (a signature at the foot of the page, for instance), but only for words rare enough
    in the collection to be a name and not vocabulary: the same 5% test the header
    rule uses. Returns (text, number of replacements).
    """
    removed = 0
    nameWords = set()

    def replace(m: re.Match) -> str:
        nonlocal removed
        if _NOT_A_PERSONS_NAME.search(text[max(0, m.start() - 20):m.start()]):
            return m.group(0)
        before = text[max(0, m.start() - 60):m.start()].lower()
        after = text[m.end():m.end() + 160]
        if "personal" not in before and "[DOB]" not in after and "[PERSONAL]" not in after:
            return m.group(0)
        removed += 1
        nameWords.update(w.lower() for w in re.findall(r"[A-Za-z]{4,}", m.group(2)))
        return m.group(1) + " : " + PLACEHOLDER["name"]

    text = OWN_NAME_RE.sub(replace, text)
    for word in nameWords:
        if word_df and word_df.get(word, 0) > HEADER_NAME_MAX_SHARE * n_docs:
            continue
        text, n = re.subn(r"\b" + re.escape(word) + r"\b", PLACEHOLDER["name"].strip(), text,
                          flags=re.I)
        removed += n
    return text, removed

# ---- a personal name in the resume header -----------------------------------------
# In this collection the first thing in a resume is its job title, always in capitals
# (2,401 of 2,484 resumes). About 18 resumes break that pattern: the header is a
# person's name in Title Case, alone or after the job title. Capitals alone cannot
# decide it, because "REGIONAL HR BUSINESS PARTNER Human Resources" has the same shape
# as "TEACHER Firstname Lastname". What separates them is how common the words are: a
# job title is built from words hundreds of resumes use, a name from words almost none
# do. So a Title Case run at the end of the header is removed only when every word in
# it occurs in under 5% of resumes. Measured: the 18 names had a most-common word in at
# most 77 resumes; the two job-title look-alikes had one in 481 and 1,457.
SECTION_HEADING_RE = re.compile(
    r"\b(?:Professional\s+Summary|Executive\s+Summary|Career\s+Overview|Career\s+Focus|"
    r"Executive\s+Profile|Professional\s+Profile|Summary|Objective|Profile|Highlights|"
    r"Qualifications|Experience|Skills|Accomplishments|Overview|Education|Core\s+\w+|"
    r"Work\s+History|Professional\s+\w+)\b")
_HEADER_NAME_RE = re.compile(
    # The lookbehind stops the optional initials from matching the last letters of the job
    # title before the name ("TEACHER Firstname" must not be read as "ER Firstname").
    r"(?<![A-Za-z])(?:(?:[A-Z]{1,2}\s+){1,2})?[A-Z][a-z]+(?:\s+[A-Z]\.)?(?:\s+[A-Z][a-z'-]+){1,3}\s*$")
HEADER_NAME_MAX_SHARE = 0.05


def scrub_header_name(text: str, word_df: Dict[str, int], n_docs: int) -> Tuple[str, int]:
    """Remove a personal name from the resume header. Returns (text, 1 or 0).

    word_df maps a lowercased word to the number of resumes containing it; n_docs is the
    number of resumes. Both come from one counting pass over the collection.
    """
    heading = SECTION_HEADING_RE.search(text[:400])
    if not heading:
        return text, 0
    header = text[:heading.start()]
    run = _HEADER_NAME_RE.search(header)
    if not run:
        return text, 0
    # Whatever precedes the run must be the capitalised job title, or nothing.
    if any(c.islower() for c in header[:run.start()]):
        return text, 0
    words = [w.lower() for w in re.findall(r"[A-Za-z']+", run.group(0)) if len(w) > 2]
    if not words or any(word_df.get(w, 0) > HEADER_NAME_MAX_SHARE * n_docs for w in words):
        return text, 0
    return header[:run.start()] + PLACEHOLDER["name"] + text[heading.start():], 1


_spacy_nlp = None
_spacy_tried = False


def _get_spacy():
    """Load spaCy only if it is already installed. Never a hard dependency."""
    global _spacy_nlp, _spacy_tried
    if _spacy_tried:
        return _spacy_nlp
    _spacy_tried = True
    try:
        import spacy  # type: ignore

        for model in ("en_core_web_sm", "en_core_web_md"):
            try:
                _spacy_nlp = spacy.load(model, disable=["parser", "lemmatizer", "tagger"])
                break
            except Exception:
                continue
    except Exception:
        _spacy_nlp = None
    return _spacy_nlp


def scrub(text: str, use_ner: bool = True, use_name_line: bool = False,
          word_df: Dict[str, int] = None, n_docs: int = 0) -> Tuple[str, Dict[str, int]]:
    """Remove PII from resume text.

    Returns the scrubbed text and a count of replacements by category, so the pipeline can
    report what it actually found instead of asserting the corpus is clean.

    ``use_name_line`` defaults to **off**. The heuristic looks for a line that is
    entirely two or three capitalised words, which describes a person's name but also
    describes almost every section header in a resume. Measured on the full livecareer
    corpus (2,484 resumes) it fired 24 times. Of the five firings inspected in full,
    none was a name: the source puts a job title, not a name, at the top of 99% of
    resumes. The names that do occur (about 18) sit in the header and are handled by
    scrub_header_name, which this rule would not have caught.
    What it destroyed was retrievable content, including "Computer Knowledge" (a skills
    header) and "Senior Information Technology" (the job title of an IT resume). Enable
    it only for a corpus that genuinely carries name headers, and re-measure first.
    """
    if not text:
        return "", {}
    counts: Counter = Counter()

    def _sub(pattern: re.Pattern, kind: str, s: str) -> str:
        nonlocal counts
        s, n = pattern.subn(PLACEHOLDER[kind], s)
        counts[kind] += n
        return s

    # A name in the header first, while the header is still exactly as written.
    if word_df:
        text, n = scrub_header_name(text, word_df, n_docs)
        counts["name"] += n

    # Date of birth before phone numbers, so 12-05-1988 is not half-read as a phone.
    text = _sub(DOB_RE, "dob", text)
    # A labelled address before the name rules: a parent's name can run straight into
    # "Permanent Address", and the label has to be intact for this rule to see it.
    text = _sub(ADDRESS_LABEL_RE, "address", text)
    text, n = PARENT_NAME_RE.subn(PLACEHOLDER["personal"], text)
    counts["personal"] += n
    for pattern in PERSONAL_RES:
        text = _sub(pattern, "personal", text)
    text = _sub(OTHER_NAME_RE, "name", text)
    text, n = scrub_own_name(text, word_df or {}, n_docs)
    counts["name"] += n

    # Order matters: URLs before emails would eat mailto-ish strings; SSN before phone so
    # 123-45-6789 is not mis-read; ZIP after address.
    text = _sub(URL_RE, "url", text)
    text = _sub(EMAIL_RE, "email", text)
    text = _sub(SSN_RE, "ssn", text)
    text = _sub(PHONE_RE, "phone", text)
    text = _sub(ADDRESS_ZIP_RE, "address", text)
    text = _sub(ADDRESS_SHAPE_RE, "address", text)

    def _zip_repl(m: re.Match) -> str:
        return m.group(0).replace(m.group(1), PLACEHOLDER["zip"].strip())

    text, n = ZIP_RE.subn(_zip_repl, text)
    counts["zip"] += n

    # Leading name line. Off by default: see this function's docstring. On this corpus
    # it had a 0% true-positive rate and ate section headers and job titles.
    if use_name_line:
        lines = text.split("\n")
        for i, line in enumerate(lines[:3]):
            stripped = line.strip()
            if stripped and _NAME_LINE_RE.match(stripped):
                lines[i] = PLACEHOLDER["name"].strip()
                counts["name"] += 1
                break
        text = "\n".join(lines)

    if use_ner:
        nlp = _get_spacy()
        if nlp is not None:
            doc = nlp(text[:100_000])
            spans = [(e.start_char, e.end_char) for e in doc.ents if e.label_ == "PERSON"]
            for start, end in reversed(spans):
                text = text[:start] + PLACEHOLDER["name"].strip() + text[end:]
                counts["name"] += 1

    return text, {k: v for k, v in counts.items() if v}


def ner_available() -> bool:
    return _get_spacy() is not None
