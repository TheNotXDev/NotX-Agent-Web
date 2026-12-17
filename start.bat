@echo off
setlocal
set "NotXNode=node.exe"
if exist "%~dp0runtime\node.exe" set "NotXNode=%~dp0runtime\node.exe"
if not "%~1"=="" goto options
"%NotXNode%" "%~dp0server.mjs" --open
set "result=%errorlevel%"
if "%result%"=="0" exit /b 0
if "%result%"=="9009" echo Install NotX using the Windows setup or install Node.js 22.13 or later.
pause
exit /b %result%
:options
"%NotXNode%" "%~dp0server.mjs" %*
exit /b %errorlevel%
