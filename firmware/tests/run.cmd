@echo off
setlocal
cd /d "%~dp0.."
if not exist build mkdir build
if not defined VCToolsInstallDir call "%ProgramFiles%\Microsoft Visual Studio\2022\Community\VC\Auxiliary\Build\vcvars64.bat"
if errorlevel 1 exit /b 1
cl /nologo /std:c11 /W4 /D_CRT_SECURE_NO_WARNINGS tests\check.c app.c nmea.c /Fo:build\ /Fe:build\check.exe
if errorlevel 1 exit /b 1
build\check.exe >build\demo.txt
if errorlevel 1 exit /b 1
python tests\verify.py
exit /b %errorlevel%
