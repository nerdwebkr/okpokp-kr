@echo off
setlocal
cd /d "%~dp0"

rem 2026-12-22: "python" can be a Microsoft Store stub that does not run,
rem so test each candidate by really running it. (ASCII only: cmd breaks on Korean text)
set "PY="
py -3 -c "import sys" >nul 2>&1 && set "PY=py -3"
if not defined PY python -c "import sys; sys.exit(sys.version_info[0] != 3)" >nul 2>&1 && set "PY=python"
if not defined PY for /d %%D in ("%APPDATA%\uv\python\cpython-3*") do if exist "%%D\python.exe" set PY="%%D\python.exe"

if not defined PY (
    echo Python 3 not found. Install it from https://www.python.org/downloads/
    pause
    exit /b 1
)

%PY% run_local.py
if errorlevel 1 pause
