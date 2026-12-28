@echo off
setlocal
cd /d "%~dp0" || exit /b 1
python scripts\buzzer_test.py
pause
