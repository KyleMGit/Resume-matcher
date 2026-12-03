"""Command-line entry points; run from the project root with python -m scripts.…"""
from pathlib import Path
import sys

# Keep the homework-style imports from src/ working for the moved scripts.
SRC = str(Path(__file__).resolve().parents[1] / 'src')
if SRC not in sys.path:
    sys.path.insert(0, SRC)
