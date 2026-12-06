@echo off
setlocal
cd /d "%~dp0"
if exist "%~dp0.venv\Scripts\pythonw.exe" (
    start "" "%~dp0.venv\Scripts\pythonw.exe" "%~dp0launcher.py"
    exit /b
)
where pyw.exe >nul 2>nul
if not errorlevel 1 (
    start "" pyw.exe -3 "%~dp0launcher.py"
    exit /b
)
where pythonw.exe >nul 2>nul
if not errorlevel 1 (
    start "" pythonw.exe "%~dp0launcher.py"
    exit /b
)
where py.exe >nul 2>nul
if not errorlevel 1 (
    py.exe -3 "%~dp0launcher.py"
    exit /b
)
where python.exe >nul 2>nul
if not errorlevel 1 (
    python.exe "%~dp0launcher.py"
    exit /b
)
echo Python 3 is required. Install Python with Tcl/Tk and try again.
pause
