"""Locate the Kaggle resume CSV and stage it at data/raw/Resume.csv.

The Kaggle download is a zip whose internal layout has changed across versions
(sometimes Resume/Resume.csv, sometimes Resume.csv at the root, alongside a large
folder of source PDFs we do not need). This finds the CSV wherever it sits and
stages just that file, so clean_resumes.py always gets the same input path.

The zip is untrusted downloaded data: it is extracted into its own empty
directory, entry names are checked for path traversal, and only the one CSV is
copied out.

    python -m scripts.data.ingest_kaggle "C:/path/to/archive.zip"
    python -m scripts.data.ingest_kaggle /path/to/already/unzipped/dir
    python -m scripts.data.ingest_kaggle /path/to/Resume.csv
"""
import argparse
import csv
import shutil
import sys
import tempfile
import zipfile
from pathlib import Path

import config

# A candidate CSV must have a text column and an id column under some spelling.
WANT_TEXT = {"resume_str", "resume", "resume_text", "text"}
WANT_ID = {"id", "resume_id"}


def _header(path: Path):
    try:
        with path.open("r", encoding="utf-8", errors="replace", newline="") as fh:
            row = next(csv.reader(fh), [])
    except OSError:
        return []
    return [c.strip().lower().replace(" ", "_") for c in row]


def _score(path: Path):
    """Higher is a better candidate. 0 means not a resume CSV."""
    cols = set(_header(path))
    if not cols & WANT_TEXT:
        return 0
    return 2 + (1 if cols & WANT_ID else 0)


def _safe_extract(zip_path: Path, dest: Path):
    dest.mkdir(parents=True, exist_ok=True)
    resolved_dest = dest.resolve()
    with zipfile.ZipFile(zip_path) as zf:
        members = []
        for info in zf.infolist():
            if info.is_dir():
                continue
            target = (dest / info.filename).resolve()
            if not target.is_relative_to(resolved_dest):
                sys.exit(f"ABORT: zip entry escapes the extract directory: {info.filename}")
            # Only pull CSVs out. The PDF corpus in this dataset is ~40MB we do not use.
            if info.filename.lower().endswith(".csv"):
                members.append(info.filename)
        if not members:
            sys.exit("ABORT: no .csv found inside the zip.")
        print(f"Extracting {len(members)} CSV file(s) from {zip_path.name}")
        zf.extractall(dest, members=members)


def main():
    ap = argparse.ArgumentParser(description=__doc__,
                                 formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("source", help="the downloaded .zip, an unzipped directory, or the CSV itself")
    ap.add_argument("--dest", default=str(config.RAW_RESUMES_HINT),
                    help="where to stage the CSV (default: data/raw/Resume.csv)")
    args = ap.parse_args()

    config.ensure_dirs()
    rows, cols = ingest(args.source, args.dest)
    print(f"\nStaged  {args.dest}")
    print(f"  rows    {rows:,}")
    print(f"  columns {cols}")
    print(f"\nNext:\n  python -m scripts.data.clean_resumes --csv \"{args.dest}\"")


def ingest(source, destination):
    """Stage the resume CSV from a local archive, folder, or CSV."""
    src = Path(source).expanduser()
    if not src.exists():
        sys.exit(f"ABORT: not found: {src}")

    tmp = None
    if src.is_file() and src.suffix.lower() == ".zip":
        config.SCRATCH.mkdir(parents=True, exist_ok=True)
        tmp = tempfile.TemporaryDirectory(prefix="kaggle_resume_", dir=config.SCRATCH)
        search_root = Path(tmp.name)
        _safe_extract(src, search_root)
    elif src.is_dir():
        search_root = src
    else:
        search_root = None

    if search_root is None:
        candidates = [src]
    else:
        candidates = sorted(search_root.rglob("*.csv"))
        if not candidates:
            sys.exit(f"ABORT: no .csv under {search_root}")

    scored = sorted(((_score(p), p.stat().st_size, p) for p in candidates), reverse=True)
    for score, size, path in scored:
        verdict = "candidate" if score else "no text column"
        print(f"  [{verdict:>15}] {size/1e6:7.1f} MB  {path.name}")

    best_score, best_size, best = scored[0]
    if not best_score:
        sys.exit("ABORT: no CSV had a recognisable resume text column. "
                 f"Headers seen: {_header(scored[0][2])}")

    dest = Path(destination)
    dest.parent.mkdir(parents=True, exist_ok=True)
    if best.resolve() != dest.resolve():
        shutil.copy2(best, dest)
    if tmp is not None:
        tmp.cleanup()

    cols = _header(dest)
    # Count records, not lines: resume text contains embedded newlines inside quoted
    # fields, so a line count overstates the row count by roughly 25x here.
    with dest.open("r", encoding="utf-8", errors="replace", newline="") as fh:
        reader = csv.reader(fh)
        next(reader, None)
        rows = sum(1 for _ in reader)

    return rows, cols


if __name__ == "__main__":
    main()
