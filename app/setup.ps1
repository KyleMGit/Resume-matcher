# Sets up the Resume Matcher web app on a new Windows machine. Run from the repository root:
#   powershell -ExecutionPolicy Bypass -File app\setup.ps1 -Bundle C:\path\to\resume-matcher-bundle.zip
# The bundle holds the cleaned data, index, vectors and model, which are kept out of Git.
param([string]$Bundle = '')

$ErrorActionPreference = 'Stop'
if (-not (Test-Path 'app\server.py')) { throw 'Run this from the repository root (the folder that contains app\ and src\).' }

if ($Bundle -ne '') {
    if (-not (Test-Path $Bundle)) { throw "Bundle not found: $Bundle" }
    Write-Host 'Unpacking the data bundle...'
    Expand-Archive -Path $Bundle -DestinationPath . -Force
}

$need = @('data\processed\resumes_clean.jsonl', 'data\processed\projects_clean.jsonl', 'data\index\resumes', 'data\embeddings', 'models\modernbert-embed-base')
$missing = $need | Where-Object { -not (Test-Path $_) }
if ($missing) { throw ("Missing: " + ($missing -join ', ') + ". Pass -Bundle with the data bundle zip. See app\SETUP.md.") }

if (-not (Test-Path '.venv\Scripts\python.exe')) {
    Write-Host 'Creating the Python environment...'
    python -m venv .venv
    if ($LASTEXITCODE -ne 0) { throw 'Could not create .venv. Install Python 3.11 or 3.12 first.' }
}
Write-Host 'Installing packages...'
& .venv\Scripts\python.exe -m pip install --quiet --upgrade pip
& .venv\Scripts\python.exe -m pip install --quiet -r requirements.txt
if ($LASTEXITCODE -ne 0) { throw 'Package install failed.' }

Write-Host 'Checking that rankings match the original model (about a minute)...'
& .venv\Scripts\python.exe -B -m app.check
if ($LASTEXITCODE -ne 0) { throw 'app.check failed. Do not trust the app until it passes.' }

Write-Host ''
Write-Host 'Ready. Start the app with:  .venv\Scripts\python.exe -B -m app.server'
