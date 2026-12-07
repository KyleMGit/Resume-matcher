# Setting up on another machine

The repository is public, so it holds code and documents only. The cleaned resume text, the index,
the vectors and the language model travel separately in a **data bundle** (`resume-matcher-bundle.zip`,
about 190 MB). Move the bundle yourself (USB drive or a private cloud folder). Never commit it or
attach it anywhere public: the resume text is scrubbed, not anonymous.

## Steps

1. Install Git, Python 3.11 or 3.12, and Node 22 or newer (Node is only for the tests).
2. Get the code:

       git clone https://github.com/KyleMGit/Resume-matcher
       cd Resume-matcher
       git checkout ui-frontend

3. Copy `resume-matcher-bundle.zip` onto the machine, then from the repository root:

       powershell -ExecutionPolicy Bypass -File app\setup.ps1 -Bundle C:\path\to\resume-matcher-bundle.zip

   This unpacks the bundle into `data\`, `models\` and `app\cache\`, creates `.venv`, installs the packages,
   and runs `app.check`, which confirms the app's top five match the original model for every project.
4. Start it:

       .venv\Scripts\python.exe -B -m app.server

   It opens http://127.0.0.1:8765/.

## Then

- Read `app/HANDOFF.md`, then `app/OPEN-ITEMS.md`.
- The bundle also contains `PRIVATE-NOTES.md`: links and notes that do not belong in a public repository.
- Tests, with the server running: `node app\tests\drive.js` (expects Microsoft Edge at its default path).

## What is in the bundle

| Path | What |
|---|---|
| `data/processed/` | Cleaned projects and resumes |
| `data/index/` | The resume inverted index |
| `data/embeddings/` | Stored project and resume vectors |
| `models/` | The pinned ModernBERT model (also obtainable with `python -B -m scripts.data.setup_assets`) |
| `app/cache/display.json` | Public NIH titles and abstracts in original capitalisation |

Do not rebuild the data with the cleaning scripts instead of using the bundle: the app is verified against these exact files.

On macOS or Linux, do the same by hand: unzip the bundle at the repository root, `python -m venv .venv`,
`.venv/bin/pip install -r requirements.txt`, `.venv/bin/python -B -m app.check`, `.venv/bin/python -B -m app.server`.

## On a Mac with Apple silicon

The language model gives different numbers on Apple silicon, so pasted text scores low on meaning there
(`HANDOFF.md`, "Encoder and processor"). Run the app through Intel emulation instead:

    uv python install cpython-3.12-macos-x86_64-none
    "$(uv python find cpython-3.12-macos-x86_64-none)" -m venv .venv-x86
    .venv-x86/bin/pip install --only-binary=:all: -r requirements.txt
    .venv-x86/bin/python -B -m app.check          # last line should read about 0.99
    .venv-x86/bin/python -B -m app.server
