"""Build the resume store: data/processed/resumes_clean.jsonl + offsets.

    python -m scripts.data.clean_resumes --csv data/raw/Resume.csv

Does three things:
  1. strips PII (see src/PreProcessData/PiiScrubber.py for what is and is not reliably removed)
  2. normalises whitespace and lowercases
  3. computes and stores the resume-side hard layer verdict

EVERY resume is written, including ones the hard layer rejects. The filter is applied at
query time by HardLayer.EligibilityFilter, which keeps the collection at full size. See the note
at the top of src/HardLayer/GateRules.py.
"""
from __future__ import annotations

import argparse
import json
import re
from collections import Counter

import pandas as pd
from pathlib import Path

import config
import HardLayer.GateRules as GateRules
import PreProcessData.PiiScrubber as PiiScrubber
from Classes.JsonlStore import JsonlWriter

WS_RE = re.compile(r"[ \t]+")
NL_RE = re.compile(r"\n{3,}")

# The Kaggle export has varied across versions; accept the common spellings.
ID_COLS = ("ID", "Id", "id", "resume_id")
TEXT_COLS = ("Resume_str", "resume_str", "Resume", "resume", "Resume_text")
CAT_COLS = ("Category", "category", "Categories")


def pick(df: pd.DataFrame, candidates, what: str) -> str:
    for c in candidates:
        if c in df.columns:
            return c
    raise SystemExit(
        f"could not find a {what} column. Looked for {candidates}; "
        f"the file has {list(df.columns)}"
    )


WORD_RE = re.compile(r"[A-Za-z']+")


def normalize(text: str) -> str:
    text = text.replace("\r\n", "\n").replace("\r", "\n")
    text = WS_RE.sub(" ", text)
    text = NL_RE.sub("\n\n", text)
    return text.strip()


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--csv", default=str(config.RAW_RESUMES_HINT),
                    help="path to the Kaggle Resume.csv")
    ap.add_argument("--no-ner", action="store_true",
                    help="skip spaCy person-name removal even if spaCy is installed")
    ap.add_argument("--out-dir", default=None,
                    help="write the store somewhere other than data/processed "
                         "(used by smoke_test.py so tests never clobber the real store)")
    args = ap.parse_args()

    config.ensure_dirs()
    if args.out_dir:
        out = Path(args.out_dir)
        out.mkdir(parents=True, exist_ok=True)
        config.RESUMES_JSONL = out / "resumes_clean.jsonl"
        config.RESUMES_OFFSETS = out / "resumes_clean.offsets.json"
        config.SCRUB_REPORT = out / "pii_scrub_report.json"
    csv_path = args.csv
    try:
        df = pd.read_csv(csv_path)
    except FileNotFoundError:
        print(f"missing {csv_path}")
        print("Download the dataset and put Resume.csv in data/raw/ :")
        print("  https://www.kaggle.com/datasets/snehaanbhawal/resume-dataset")
        return 1

    id_col = pick(df, ID_COLS, "resume id")
    text_col = pick(df, TEXT_COLS, "resume text")
    try:
        cat_col = pick(df, CAT_COLS, "category")
    except SystemExit:
        cat_col = None

    use_ner = not args.no_ner
    print(f"rows in csv          : {len(df)}")
    print(f"columns used         : id={id_col} text={text_col} category={cat_col}")
    print(f"spaCy NER for names  : "
          f"{'on' if (use_ner and PiiScrubber.ner_available()) else 'off (not installed)'}")
    print()

    scrub_totals: Counter = Counter()
    reasons_strict: Counter = Counter()
    reasons_lenient: Counter = Counter()
    scopes: Counter = Counter()
    categories: Counter = Counter()
    eligible_by_category: Counter = Counter()
    skipped_empty = 0
    written = 0

    # Counting pass: in how many resumes does each word occur? The header-name rule in
    # PreProcessData/PiiScrubber.py uses it to tell a personal name (rare words) from a job title (common
    # words). It is the document frequency of Unit 4, put to a second use.
    word_df: Counter = Counter()
    n_docs = 0
    for value in df[text_col]:
        if isinstance(value, str) and value.strip():
            n_docs += 1
            word_df.update(set(w.lower() for w in WORD_RE.findall(value)))

    with JsonlWriter(config.RESUMES_JSONL, config.RESUMES_OFFSETS, key_field="id") as w:
        seen = set()
        for row in df.itertuples(index=False):
            rid = str(getattr(row, id_col))
            raw_text = getattr(row, text_col)
            category = str(getattr(row, cat_col)) if cat_col else ""

            if not isinstance(raw_text, str) or not raw_text.strip():
                skipped_empty += 1
                continue
            if rid in seen:
                # Keep ids unique; a collision would corrupt the offset map.
                rid = f"{rid}_dup{len(seen)}"
            seen.add(rid)

            # Scrub on original case, then lowercase. Case drives the name and address
            # patterns, so lowercasing first would blind them.
            scrubbed, counts = PiiScrubber.scrub(normalize(raw_text), use_ner=use_ner,
                                         word_df=word_df, n_docs=n_docs)
            for k, v in counts.items():
                scrub_totals[k] += v

            clean = normalize(scrubbed).lower()
            verdict = GateRules.assess_resume(clean, category=category)

            reasons_strict[verdict["reason_strict"]] += 1
            reasons_lenient[verdict["reason_lenient"]] += 1
            scopes[verdict["scope"]] += 1
            if category:
                categories[category] += 1
                if verdict["eligible_strict"]:
                    eligible_by_category[category] += 1

            w.write({
                "id": rid,
                "text": clean,
                "meta": {
                    "category": category,
                    "char_len": len(clean),
                    "pii_removed": counts,
                },
                "hard_layer": verdict,
            })
            written += 1

    n_strict = reasons_strict[GateRules.PASS]
    n_lenient = sum(v for k, v in reasons_lenient.items()
                    if k in (GateRules.PASS, GateRules.PASS_SKILL_EVIDENCE))

    report = {
        "rows_in_csv": len(df),
        "resumes_written": written,
        "skipped_empty": skipped_empty,
        "pii_removed_totals": dict(scrub_totals),
        "ner_used": bool(use_ner and PiiScrubber.ner_available()),
        "education_scope": dict(scopes),
        "hard_layer_strict": dict(reasons_strict),
        "hard_layer_lenient": dict(reasons_lenient),
        "eligible_strict": n_strict,
        "eligible_lenient": n_lenient,
        "categories": dict(categories.most_common()),
        "eligible_strict_by_category": dict(eligible_by_category.most_common()),
    }
    with open(config.SCRUB_REPORT, "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2)

    print(f"resumes written      : {written}")
    print(f"skipped (empty)      : {skipped_empty}")
    print()
    print("PII removed (count of replacements):")
    for k, v in scrub_totals.most_common():
        print(f"  {k:10s} {v}")
    print()
    print(f"education section found  : {scopes['education_section']}")
    print(f"fell back to full doc    : {scopes['full_document']}")
    print()
    print(f"hard layer PASS (strict) : {n_strict} / {written}")
    print(f"hard layer PASS (lenient): {n_lenient} / {written}")
    for reason, n in reasons_strict.most_common():
        print(f"    {reason:28s} {n}")
    print()
    print(f"store  : {config.RESUMES_JSONL}")
    print(f"offsets: {config.RESUMES_OFFSETS}")
    print(f"report : {config.SCRUB_REPORT}")
    print()
    print("Reminder: the COLLECTION is all "
          f"{written} resumes. The hard layer filters at query time, not here.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
