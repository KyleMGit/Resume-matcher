"""Shared paths and constants.

Everything downstream imports paths from here so no module hardcodes a location.
"""
from pathlib import Path

# Project root is the parent of src/
ROOT = Path(__file__).resolve().parent.parent
SCRATCH = ROOT / "_scratch"

DATA = ROOT / "data"
MODELS = ROOT / "models"
RAW = DATA / "raw"
PROCESSED = DATA / "processed"
INDEX = DATA / "index"

# Raw inputs
RAW_PROJECTS = RAW / "reporter_projects.jsonl"      # written by fetch_projects.py
RAW_RESUMES_HINT = RAW / "Resume.csv"               # Kaggle CSV, placed here by hand

# Processed stores: JSONL + byte-offset sidecar (the index/postings pattern from A1)
PROJECTS_JSONL = PROCESSED / "projects_clean.jsonl"
PROJECTS_OFFSETS = PROCESSED / "projects_clean.offsets.json"
RESUMES_JSONL = PROCESSED / "resumes_clean.jsonl"
RESUMES_OFFSETS = PROCESSED / "resumes_clean.offsets.json"

# Reports (human-readable, safe to commit)
REPORTS = DATA / "reports"
SCRUB_REPORT = REPORTS / "pii_scrub_report.json"
HARD_LAYER_REPORT = REPORTS / "hard_layer_report.json"

# NIH RePORTER pull criteria.
# NOTE: the team's saved search is https://reporter.nih.gov/search/FCBsi_iddUyqNnFDGftDwQ/projects
# A saved-search id is not resolvable through the public API, so the criteria are stated
# explicitly here. Confirm the resulting count against the saved search before locking it in.
REPORTER_URL = "https://api.reporter.nih.gov/v2/projects/search"
REPORTER_ORG_NAMES = ["UNIVERSITY OF PITTSBURGH AT PITTSBURGH"]
REPORTER_FISCAL_YEARS = [2025, 2026]
REPORTER_PAGE_SIZE = 500  # API maximum

REPORTER_FIELDS = [
    "ApplId",          # unique per record; the stable sort key for paging
    "SubprojectId",    # set on the components of a multi-component award
    "ProjectNum",
    "ProjectTitle",
    "AbstractText",
    "PrefTerms",
    "Terms",
    "Organization",
    "PrincipalInvestigators",
    "FiscalYear",
    "AwardAmount",
    "ProjectStartDate",
    "ProjectEndDate",
    "AgencyIcAdmin",
]


def ensure_dirs() -> None:
    for d in (RAW, PROCESSED, INDEX, REPORTS):
        d.mkdir(parents=True, exist_ok=True)
