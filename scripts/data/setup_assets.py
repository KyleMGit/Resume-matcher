"""Stage the Kaggle resume CSV and the embedding files used by this project."""
import argparse
import hashlib
from pathlib import Path
import shutil
import tempfile
import zipfile

import requests

import config
from scripts.data.ingest_kaggle import _header, ingest
from Search import ModelFiles

KAGGLE_URL = ('https://www.kaggle.com/api/v1/datasets/download/'
              'snehaanbhawal/resume-dataset?datasetVersionNumber=1')


def check_resume_header(path):
    columns = set(_header(path))
    if not columns & {'id', 'resume_id'} or not columns & {'resume_str', 'resume', 'resume_text'}:
        raise ValueError(f'{path} must contain a resume ID and resume text column.')


def stage_resumes(source, offline):
    dest = config.RAW_RESUMES_HINT
    if dest.is_file():
        check_resume_header(dest)
        print(f'Using existing resume CSV: {dest}')
        return

    cached_zip = config.SCRATCH / 'kaggle_resume_v1.zip'
    if source is None and cached_zip.is_file():
        source = cached_zip
    with tempfile.TemporaryDirectory(prefix='resume_setup_', dir=config.SCRATCH) as tmp:
        folder = Path(tmp)
        if source is None:
            if offline:
                raise FileNotFoundError('No local resume download. Supply --resume-source or run without --offline.')
            source = folder / 'kaggle_resume_v1.zip'
            print('Downloading Kaggle Resume Dataset v1…', flush=True)
            with requests.get(KAGGLE_URL, stream=True, timeout=(10, 90)) as response:
                response.raise_for_status()
                with source.open('wb') as out:
                    for chunk in response.iter_content(chunk_size=1024 * 1024):
                        out.write(chunk)
            if not zipfile.is_zipfile(source):
                raise ValueError('Kaggle did not return a ZIP. Download it manually and use --resume-source.')
        staged = folder / 'Resume.csv'
        rows, _ = ingest(source, staged)
        check_resume_header(staged)
        dest.parent.mkdir(parents=True, exist_ok=True)
        staged.replace(dest)
        print(f'Resume CSV: {dest} ({rows:,} rows)')


def file_hash(path):
    digest = hashlib.sha256()
    with path.open('rb') as source:
        for chunk in iter(lambda: source.read(1024 * 1024), b''):
            digest.update(chunk)
    return digest.hexdigest()


def stage_model(offline):
    from huggingface_hub import hf_hub_download
    from huggingface_hub.errors import LocalEntryNotFoundError

    directory = ModelFiles.model_directory(config.MODELS)
    for name, expected_hash in ModelFiles.MODEL_HASHES.items():
        dest = directory / name
        if dest.is_file() and file_hash(dest) == expected_hash:
            print(f'Using existing model file: {dest}')
            continue
        options = {'revision': ModelFiles.MODEL_REVISION,
                   'cache_dir': config.SCRATCH / 'embedding_models', 'token': False}
        try:
            cached = hf_hub_download(ModelFiles.MODEL_ID, name, local_files_only=True, **options)
        except LocalEntryNotFoundError:
            if offline:
                raise FileNotFoundError(f'{name} is not cached. Run setup again without --offline.') from None
            print(f'Downloading {ModelFiles.MODEL_ID}: {name}…', flush=True)
            cached = hf_hub_download(ModelFiles.MODEL_ID, name, **options)
        with tempfile.TemporaryDirectory(prefix='model_setup_', dir=config.SCRATCH) as tmp:
            staged = Path(tmp) / dest.name
            shutil.copyfile(cached, staged)
            if file_hash(staged) != expected_hash:
                raise ValueError(f'SHA-256 mismatch for {name}; did not install that file.')
            dest.parent.mkdir(parents=True, exist_ok=True)
            staged.replace(dest)
        print(f'Model file: {dest}')


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--resume-source', type=Path, help='use a local Kaggle ZIP, extracted folder, or CSV')
    parser.add_argument('--offline', action='store_true', help='only use installed files and local downloads')
    args = parser.parse_args(argv)
    config.SCRATCH.mkdir(parents=True, exist_ok=True)
    try:
        stage_resumes(args.resume_source, args.offline)
        stage_model(args.offline)
    except ImportError as exc:
        parser.exit(1, f'Missing dependency: {exc}. Run python -m pip install -r requirements.txt.\n')
    except (OSError, ValueError, requests.RequestException, zipfile.BadZipFile) as exc:
        parser.exit(1, f'Asset setup failed: {exc}\n')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
