import json
import math
import os
import re
from collections import Counter

import Classes.Path as Path
import HardLayer.GateRules as GateRules
import store

# Measures three things about the built collection and writes them to data/reports/.
# Run from the project root, after BuildIndexMain.py:
#
#     python -m scripts.checks.ReportsMain
#
# 1. QUERY REPORT (query_report.json): the term mismatch between queries and documents.
#
#    Unit 2 slide 14 names term mismatch as the third consequence of bag of words: a
#    query term that no document contains matches nothing. Unit 4 slides 48-49 show what
#    the model does about it: an out-of-vocabulary query term has no axis, contributes
#    nothing, and is silently ignored. This counts how often that happens here, because
#    the queries were written by biomedical researchers and the documents by job seekers,
#    and BM25 can only ever score the words the two groups share.
#
#    For preferred terms it reports how many distinct whole keys a project has,
#    what share occur in at least one resume,
#    and how many are also discriminating: in under 20% of resumes. A term in most
#    resumes has an idf near zero and cannot separate candidates (Unit 4 slide 26).
#
# 2. GATE REPORT (gate_report.json): what the two gates are actually reacting to.
#
#    Both gates are lists of phrases written by hand. A hand-written list can miss
#    something the collection contains, or fire on something that does not mean what was
#    intended. This checks both against the data.
#      - Resume gate. Most resumes write their education as "degree : field". Every
#        field written that way is counted, with whether the gate treats it as
#        computational STEM. A common computational field the gate missed shows up here.
#      - Project gate. For every phrase in the nine signal groups, the number of
#        projects in which it fired.
#
# 3. CATEGORY REPORT (category_report.json): the resume gate against a label it never saw.
#
#    The Kaggle collection files each resume under one of 24 job categories
#    (INFORMATION-TECHNOLOGY, ENGINEERING, CHEF ...). The gate does not read that label;
#    it reads only the text. So the label is an independent, free check on the gate,
#    available for all 2,483 resumes and not only for the 60 that were marked by hand.
#    The table counts, for every category, how many resumes got each verdict.
#
#    What it can show: a category where a computational degree is expected but few
#    resumes pass (the gate may be missing degrees), and a category where one is not
#    expected but many pass (the gate may be pairing words that do not belong together).
#    What it cannot show: whether any single verdict is right. The category is the kind
#    of job the resume was filed under, not the degree its owner holds. An IT resume
#    with a business degree is correctly kept out; a chef with an engineering degree is
#    correctly let through. It points at where to look. audit_gate.py does the measuring.

DISCRIMINATING_SHARE = 0.20

# Where a stated degree field ends: at a year, a school, a GPA, punctuation or a month.
FIELD_END = re.compile(
    r"\b(?:19|20)\d{2}\b|\buniversity\b|\bcollege\b|\binstitute\b|\bschool\b|\bacademy\b|"
    r"\bgpa\b|\bcity\b|\bstate\b|[,;]|\s[-–—－]\s|\d{1,2}/\d{2,4}|"
    r"\bjan|\bfeb|\bmar\b|\bapr|\bmay\b|\bjun|\bjul|\baug|\bsep|\boct|\bnov|\bdec", re.I)


def median(values):
    values = sorted(values)
    if not values:
        return 0.0
    mid = len(values) // 2
    return values[mid] if len(values) % 2 else (values[mid - 1] + values[mid]) / 2


def QueryReport():
    index = store.get_index()
    numDocs = index.numDocs()
    report = {"numDocs": numDocs,
              "discriminatingMeans": "df > 0 and df < %d%% of resumes"
                                     % int(DISCRIMINATING_SHARE * 100),
              "sources": {}}

    # Only projects that pass the project gate are ever used as queries.
    projects = [pid for pid in store.get_project_ids()
                if store.get_project_meta(pid)["hard_layer"].get("computational")]
    report["projectsUsedAsQueries"] = len(projects)

    for source in ("terms",):
        distinctCounts, matchedShares, discriminatingCounts = [], [], []
        matchedTally, unmatchedTally = Counter(), Counter()
        noDiscriminating = 0

        for pid in projects:
            terms = set(store.get_project_query(pid).getQueryContent().splitlines())
            if not terms:
                continue
            matched = [t for t in terms if index.docFreq(t) > 0]
            discriminating = [t for t in matched
                              if index.docFreq(t) < DISCRIMINATING_SHARE * numDocs]
            distinctCounts.append(len(terms))
            matchedShares.append(len(matched) / len(terms))
            discriminatingCounts.append(len(discriminating))
            if not discriminating:
                noDiscriminating += 1
            matchedTally.update(matched)
            unmatchedTally.update(t for t in terms if index.docFreq(t) == 0)

        def describe(term, projectCount):
            df = index.docFreq(term)
            idf = round(math.log10(numDocs / df), 2) if df else None
            return {"term": term, "inProjects": projectCount, "resumeDf": df, "idf": idf}

        report["sources"][source] = {
            "medianDistinctQueryTerms": median(distinctCounts),
            "medianShareFoundInResumes": round(median(matchedShares), 3),
            "medianDiscriminatingTerms": median(discriminatingCounts),
            "projectsWithNoDiscriminatingTerm": noDiscriminating,
            "mostCommonMatchedTerms": [describe(t, c) for t, c in matchedTally.most_common(15)],
            "mostCommonUnmatchedTerms": [describe(t, c) for t, c in unmatchedTally.most_common(15)],
        }
        s = report["sources"][source]
        print("  %-9s median %5.0f distinct terms | %5.1f%% found in resumes | "
              "median %4.0f discriminating | %d projects with none"
              % (source, s["medianDistinctQueryTerms"], 100 * s["medianShareFoundInResumes"],
                 s["medianDiscriminatingTerms"], noDiscriminating))

    with open(Path.ReportDir + "query_report.json", "w", encoding="utf8") as f:
        json.dump(report, f, indent=2)
    return


def statedFields():
    # Count, for each field written after "degree :", the resumes that state it.
    degreePatterns = [p for pats in GateRules._DEGREE_RE.values() for p in pats]
    fieldDf = Counter()
    for resumeId, text in store.iter_resumes():
        section = GateRules.education_section(text) or ""
        found = set()
        for pattern in degreePatterns:
            for m in pattern.finditer(section):
                colon = section[m.end():m.end() + 30].find(":")
                if colon < 0:
                    continue
                start = m.end() + colon + 1
                chunk = section[start:start + 70]
                end = FIELD_END.search(chunk)
                words = (chunk[:end.start()] if end else chunk).split()
                if 1 <= len(words) <= 4:
                    found.add(" ".join(words))
        fieldDf.update(found)
    return fieldDf


def gateGroups(field):
    # The STEM field groups of the resume gate that this field name matches.
    return [group for group, patterns in GateRules._FIELD_RE.items()
            if any(p.search(field) for p in patterns)]


def GateReport():
    # ---- resume gate: fields stated in the collection ----------------------
    fieldDf = statedFields()
    fields = [{"field": field, "resumes": n, "countedAs": gateGroups(field)}
              for field, n in fieldDf.most_common(60)]
    print("  degree fields written as 'degree : field': %d distinct" % len(fieldDf))
    for row in fields[:12]:
        print("    %4d  %-36s %s" % (row["resumes"], row["field"],
                                     ", ".join(row["countedAs"]) or "not counted"))

    # ---- project gate: which phrases fire, and how often -------------------
    phraseDf = Counter()
    numProjects = 0
    for projectNum, record in store.iter_projects():
        numProjects += 1
        for group, phrases in record.get("hard_layer", {}).get("evidence", {}).items():
            for phrase in phrases:
                phraseDf[(group, phrase)] += 1
    phrases = [{"group": group, "phrase": phrase, "projects": n,
                "shareOfProjects": round(n / numProjects, 3)}
               for (group, phrase), n in phraseDf.most_common(60)]
    print("  project gate phrases that fire most often (of %d projects):" % numProjects)
    for row in phrases[:8]:
        print("    %4d  %5.1f%%  %-22s %s" % (row["projects"], 100 * row["shareOfProjects"],
                                              row["group"], row["phrase"]))

    with open(Path.ReportDir + "gate_report.json", "w", encoding="utf8") as f:
        json.dump({"resumeGateStatedFields": fields,
                   "projectGatePhrases": phrases,
                   "numProjects": numProjects}, f, indent=2)
    return


def CategoryReport():
    rows = {}
    for resumeId in store.get_resume_ids():
        meta = store.get_resume_meta(resumeId)
        verdict = meta["hard_layer"]
        row = rows.setdefault(meta["category"] or "(none)", Counter())
        row["resumes"] += 1
        row[verdict["reason_strict"]] += 1
        # Passes only in lenient mode: no STEM degree, three or more computing tools.
        if verdict["reason_lenient"] == GateRules.PASS_SKILL_EVIDENCE:
            row["lenientOnly"] += 1

    table = []
    for category, row in rows.items():
        table.append({"category": category,
                      "resumes": row["resumes"],
                      "pass": row[GateRules.PASS],
                      "passShare": round(row[GateRules.PASS] / row["resumes"], 3),
                      "passLenientOnly": row["lenientOnly"],
                      "noStemDegree": row[GateRules.RESUME_NO_STEM_DEGREE],
                      "noDegreeFound": row[GateRules.RESUME_NO_DEGREE_FOUND]})
    table.sort(key=lambda r: (-r["passShare"], r["category"]))

    allPass = sum(r["pass"] for r in table)
    print("  %-24s %7s %6s %7s %9s %9s %9s"
          % ("category", "resumes", "pass", "pass %", "+lenient", "no STEM", "no degree"))
    for r in table:
        print("  %-24s %7d %6d %6.1f%% %9d %9d %9d"
              % (r["category"], r["resumes"], r["pass"], 100 * r["passShare"],
                 r["passLenientOnly"], r["noStemDegree"], r["noDegreeFound"]))
    print("  %-24s %7d %6d %6.1f%%" % ("all", sum(r["resumes"] for r in table), allPass,
                                       100 * allPass / sum(r["resumes"] for r in table)))

    with open(Path.ReportDir + "category_report.json", "w", encoding="utf8") as f:
        json.dump({"note": "Kaggle job category against the resume gate's strict verdict. "
                           "The gate never reads the category.",
                   "categories": table}, f, indent=2)
    return


if __name__ == "__main__":
    os.makedirs(Path.ReportDir, exist_ok=True)
    print("Query report: how much of each query exists in the resumes")
    QueryReport()
    print("\nGate report: what the two gates react to")
    GateReport()
    print("\nCategory report: the resume gate against the Kaggle job category")
    CategoryReport()
    print("\nwritten: %squery_report.json, gate_report.json and category_report.json" % Path.ReportDir)
