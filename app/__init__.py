"""Local web app over the rankers. Run from the project root: python -B -m app.server"""
from pathlib import Path
import sys

# Same import arrangement as scripts/: the homework-style modules live in src/.
SRC = str(Path(__file__).resolve().parents[1] / 'src')
if SRC not in sys.path:
    sys.path.insert(0, SRC)
