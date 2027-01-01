@echo off
title Space Explorer - Local Development Build
cd /d "%~dp0"
where py >nul 2>nul
if not errorlevel 1 (
    py -3 launch_local.py
    goto done
)
where python >nul 2>nul
if not errorlevel 1 (
    python launch_local.py
    goto done
)
echo Python 3 is required. Install it from python.org, then try this launcher again.
:done
pause
