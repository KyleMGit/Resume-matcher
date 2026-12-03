"""Build the project store: data/processed/projects_clean.jsonl + offsets.

    python -m scripts.data.clean_projects

Cleaning is deliberately barebones: whitespace normalisation, lowercasing, and stripping
leading abstract boilerplate. Term lists are split out of RePORTER's semicolon-delimited
pref_terms. The project-side hard layer verdict is computed once here and stored.
"""
from __future__ import annotations

import json
import re
from collections import Counter

import config
import HardLayer.GateRules as GateRules
from Classes.JsonlStore import JsonlWriter

WS_RE = re.compile(r"\s+")
# Strip headings, not ordinary uses of words like "abstract" and "description".
BOILERPLATE_RE = re.compile(
    r"^(?:PROJECT SUMMARY|PROJECT NARRATIVE|ABSTRACT|DESCRIPTION)"
    r"(?:[ \t]*\(provided by applicant\)[ \t]*:?|[ \t]*(?::|\x0d?\n|$))",
    re.I,
)


def normalize(text: str) -> str:
    return WS_RE.sub(" ", text).strip().lower()


def normalize_abstract(text: str) -> str:
    text = text.lstrip()
    while True:
        heading = BOILERPLATE_RE.match(text)
        if not heading:
            return normalize(text)
        text = text[heading.end():].lstrip()


def split_terms(pref_terms: str) -> list:
    if not pref_terms:
        return []
    seen, out = set(), []
    for t in pref_terms.split(";"):
        t = WS_RE.sub(" ", t).strip().lower()
        if t and t not in seen:
            seen.add(t)
            out.append(t)
    return out


def pi_names(record: dict) -> list:
    out = []
    for pi in record.get("principal_investigators") or []:
        name = (pi.get("full_name") or "").strip()
        if name:
            out.append(name)
    return out


def main() -> int:
    config.ensure_dirs()
    if not config.RAW_PROJECTS.exists():
        print(f"missing {config.RAW_PROJECTS}. Run python -m scripts.data.fetch_projects first.")
        return 1

    reasons = Counter()
    signal_counts = Counter()
    no_abstract = 0
    written = 0

    with JsonlWriter(config.PROJECTS_JSONL, config.PROJECTS_OFFSETS, key_field="id") as w:
        with open(config.RAW_PROJECTS, encoding="utf-8") as f:
            for line in f:
                if not line.strip():
                    continue
                raw = json.loads(line)
                num = raw.get("project_num")
                if not num:
                    continue

                abstract = normalize_abstract(raw.get("abstract_text") or "")
                title = normalize(raw.get("project_title") or "")
                terms = split_terms(raw.get("pref_terms") or "")
                if not abstract:
                    no_abstract += 1

                verdict = GateRules.assess_project(
                    abstract=abstract, terms=" ".join(terms), title=title
                )
                reasons["computational" if verdict["computational"] else "not_computational"] += 1
                for s in verdict["signals"]:
                    signal_counts[s] += 1

                org = raw.get("organization") or {}
                w.write({
                    "id": num,
                    "title": title,
                    "abstract": abstract,
                    "terms": terms,
                    "meta": {
                        "fiscal_year": raw.get("fiscal_year"),
                        "org_name": org.get("org_name"),
                        "org_dept": org.get("dept_type"),
                        "pis": pi_names(raw),
                        "agency": (raw.get("agency_ic_admin") or {}).get("abbreviation"),
                        "award_amount": raw.get("award_amount"),
                        "start": raw.get("project_start_date"),
                        "end": raw.get("project_end_date"),
                    },
                    "hard_layer": verdict,
                })
                written += 1

    report = {
        "projects_written": written,
        "without_abstract": no_abstract,
        "project_gate": dict(reasons),
        "computational_signals": dict(signal_counts.most_common()),
    }
    config.REPORTS.mkdir(parents=True, exist_ok=True)
    with open(config.REPORTS / "project_clean_report.json", "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2)

    print(f"projects written     : {written}")
    print(f"without an abstract  : {no_abstract}")
    print(f"computational        : {reasons['computational']}")
    print(f"not computational    : {reasons['not_computational']}")
    print()
    print("top computational signals:")
    for sig, n in signal_counts.most_common(10):
        print(f"  {sig:24s} {n}")
    print()
    print(f"store  : {config.PROJECTS_JSONL}")
    print(f"offsets: {config.PROJECTS_OFFSETS}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
