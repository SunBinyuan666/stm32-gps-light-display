@echo off
cd /d "%~dp0"
call "%ProgramFiles%\Microsoft Visual Studio\2022\Community\VC\Auxiliary\Build\vcvars64.bat" >nul 2>nul
cl /nologo /std:c11 /W3 /D_CRT_SECURE_NO_WARNINGS live.c ..\..\source_copy\GNSS_Firmware\app.c ..\..\source_copy\GNSS_Firmware\nmea.c ..\..\source_copy\GNSS_Firmware\lcd.c /Fe:live.exe
