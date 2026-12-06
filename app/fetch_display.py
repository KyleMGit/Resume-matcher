"""Fetch project titles and abstracts in their original capitalisation, for display only.

The stored projects are lowercased, which is what the rankers read. This asks the public
NIH RePORTER API for the same projects (the search criteria in config.py) and keeps a
title or abstract only when cleaning it gives exactly the stored text, so what is shown
is always what was ranked. Run once: python -B -m app.fetch_display
"""
import json
import time

import requests

import config
import store
from app.engine import DISPLAY_CACHE, WS, clean_text


def main():
    stored = {pid: rec for pid, rec in store.iter_projects()}
    found = {}
    for year in config.REPORTER_FISCAL_YEARS:
        offset = 0
        while True:
            reply = requests.post(config.REPORTER_URL, timeout=60, json={
                'criteria': {'org_names': config.REPORTER_ORG_NAMES, 'fiscal_years': [year]},
                'include_fields': ['ProjectNum', 'ProjectTitle', 'AbstractText'],
                'offset': offset, 'limit': config.REPORTER_PAGE_SIZE, 'sort_field': 'appl_id', 'sort_order': 'asc',
            })
            reply.raise_for_status()
            rows = reply.json().get('results', [])
            for row in rows:
                record = stored.get(row.get('project_num'))
                if record is None:
                    continue
                entry = found.setdefault(record['id'], {})
                title = WS.sub(' ', row.get('project_title') or '').strip()
                if title and title.lower() == record['title']:
                    entry['title'] = title
                abstract = row.get('abstract_text') or ''
                if abstract and clean_text(abstract) == record['abstract']:
                    shown = abstract.lstrip()
                    cut = len(shown) - len(shown.lstrip())
                    # Drop the same leading heading the cleaner dropped, keep the case.
                    lowered = WS.sub(' ', shown).strip()
                    start = lowered.lower().find(record['abstract'][:40])
                    entry['abstract'] = lowered[start:] if start >= 0 else lowered
            print(f'{year}: {offset + len(rows)} read', flush=True)
            if len(rows) < config.REPORTER_PAGE_SIZE:
                break
            offset += len(rows)
            time.sleep(1)
    found = {pid: entry for pid, entry in found.items() if entry}
    DISPLAY_CACHE.parent.mkdir(parents=True, exist_ok=True)
    DISPLAY_CACHE.write_text(json.dumps(found, ensure_ascii=False), encoding='utf-8')
    titles = sum('title' in e for e in found.values())
    abstracts = sum('abstract' in e for e in found.values())
    print(f'{len(stored)} stored projects: {titles} titles and {abstracts} abstracts matched and saved.')


if __name__ == '__main__':
    main()
