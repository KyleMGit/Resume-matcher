"""Paths and pinned files for the project’s embedding model."""
from pathlib import Path

MODEL_ID = 'nomic-ai/modernbert-embed-base'
MODEL_REVISION = 'd556a88e332558790b210f7bdbe87da2fa94a8d8'
MODEL_FILE = 'onnx/model_int8.onnx'
TOKENIZER_FILE = 'tokenizer.json'
MODEL_HASHES = {
    TOKENIZER_FILE: '6c8aaa9a542084f2457eab775d4eeb51f92a70c0fd9de28d5edb0ddec3c08d30',
    MODEL_FILE: '11b1bd3398254d66a4539883965ea81eafe76e14a66d734421f63cb9211f890a',
}


def model_directory(models_root):
    return Path(models_root) / MODEL_ID.split('/')[-1] / MODEL_REVISION


def require_model_files(models_root):
    directory = model_directory(models_root)
    tokenizer = directory / TOKENIZER_FILE
    weights = directory / MODEL_FILE
    if not tokenizer.is_file() or not weights.is_file():
        raise FileNotFoundError(f'Model files missing from {directory}. Run python -m scripts.data.setup_assets.')
    return tokenizer, weights
