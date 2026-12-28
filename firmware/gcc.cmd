@echo off
setlocal
cd /d "%~dp0" || exit /b 1
set "tools=%USERPROFILE%\.pico-sdk\cmake\v3.31.5\bin"
set "preset=Debug"
if /i "%~1"=="Release" set "preset=Release"
if not "%~1"=="" if /i not "%~1"=="Debug" if /i not "%~1"=="Release" exit /b 2
if not "%~2"=="" if /i not "%~2"=="-Test" exit /b 2
"%tools%\cmake.exe" --preset %preset% || exit /b 1
"%tools%\cmake.exe" --build --preset %preset% || exit /b 1
if /i "%~2"=="-Test" "%tools%\ctest.exe" --preset %preset% || exit /b 1
exit /b 0
