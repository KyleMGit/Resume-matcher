"""Pull Pitt projects from the NIH RePORTER API into data/raw/reporter_projects.jsonl.

    python -m scripts.data.fetch_projects
    python -m scripts.data.fetch_projects --fiscal-years 2025 2026

Two things this script has to get right, both learned the hard way:

1. Paging needs a stable sort. Offset paging with no sort order lets pages overlap: some
   records come back twice and others never come back. The first pull (2026-11-06) did
   exactly that and silently lost 127 of 2,242 projects. Every request now sorts on
   appl_id, and the run aborts before writing unless it received exactly meta.total
   records with no appl_id repeated.

2. A project number is not unique per record. A multi-component award (P01, P50, U54 and
   similar) returns one record for the overall grant plus one per sub-project, all under
   the same project number, each with its own appl_id, subproject_id and abstract. The
   store is keyed on project number, so one record is kept per number: the overall
   (parent) record when there is one, else the lowest appl_id. The sub-project records
   are counted and reported, not hidden.
"""
from __future__ import annotations

import argparse
import json
import sys
import time

import requests

import config


def fetch(fiscal_years, org_names, page_size=config.REPORTER_PAGE_SIZE, pause=0.5):
    """Yield (record, total) pairs, paging in a stable order until exhausted."""
    offset, total, seen = 0, None, 0
    while True:
        payload = {
            "criteria": {"org_names": org_names, "fiscal_years": fiscal_years},
            "include_fields": config.REPORTER_FIELDS,
            "offset": offset,
            "limit": page_size,
            # Without these two lines the pages are not disjoint. See the module docstring.
            "sort_field": "appl_id",
            "sort_order": "asc",
        }
        resp = requests.post(config.REPORTER_URL, json=payload, timeout=120)
        resp.raise_for_status()
        body = resp.json()
        if total is None:
            total = body.get("meta", {}).get("total", 0)
            print(f"API reports {total} records for FY {fiscal_years}")
        results = body.get("results", [])
        if not results:
            break
        for rec in results:
            yield rec, total
        seen += len(results)
        offset += len(results)
        print(f"  fetched {seen}/{total}")
        if offset >= total:
            break
        # The API caps offset at 14,999. Not reachable at Pitt's volume, but fail loudly.
        if offset > 14_999:
            print("WARNING: hit the API offset ceiling; narrow the criteria.", file=sys.stderr)
            break
        time.sleep(pause)


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--fiscal-years", nargs="+", type=int,
                    default=config.REPORTER_FISCAL_YEARS)
    ap.add_argument("--org-names", nargs="+", default=config.REPORTER_ORG_NAMES)
    args = ap.parse_args()

    config.ensure_dirs()

    records, total = [], 0
    for rec, total in fetch(args.fiscal_years, args.org_names):
        records.append(rec)

    # Integrity guard: a complete, non-overlapping pull or nothing.
    appl_ids = [r.get("appl_id") for r in records]
    if len(records) != total or len(set(appl_ids)) != len(appl_ids):
        print(f"ABORT: incomplete or overlapping pull. API total {total}, received "
              f"{len(records)}, distinct appl_id {len(set(appl_ids))}. Nothing written.",
              file=sys.stderr)
        return 1

    # One record per project number: the overall (parent) record when there is one.
    by_num, no_num = {}, 0
    for rec in records:                      # already in appl_id order
        num = rec.get("project_num")
        if not num:
            no_num += 1
            continue
        kept = by_num.get(num)
        if kept is None or (kept.get("subproject_id") and not rec.get("subproject_id")):
            by_num[num] = rec

    folded = len(records) - no_num - len(by_num)
    sub_records = sum(1 for r in records if r.get("subproject_id"))
    multi = len({r.get("project_num") for r in records if r.get("subproject_id")})
    kept_sub = sum(1 for r in by_num.values() if r.get("subproject_id"))

    with open(config.RAW_PROJECTS, "w", encoding="utf-8") as f:
        for rec in by_num.values():
            f.write(json.dumps(rec, ensure_ascii=False) + "\n")

    with_abstract = sum(1 for r in by_num.values() if (r.get("abstract_text") or "").strip())
    print()
    print(f"records received       : {len(records)} (matches API total, no appl_id repeated)")
    print(f"unique project numbers : {len(by_num)}")
    print(f"records folded         : {folded}")
    print(f"  sub-project records  : {sub_records} under {multi} multi-component awards")
    print(f"  kept a sub-project because no overall record exists: {kept_sub}")
    print(f"without project number : {no_num}")
    print(f"with an abstract       : {with_abstract}")
    print(f"written to             : {config.RAW_PROJECTS}")
    if len(by_num) < 1000:
        print()
        print("NOTE: under the 1,000 document mark. Widen the fiscal years if the project"
              " side is meant to clear the floor on its own.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
