@echo off
setlocal
node "%~dp0server.mjs" %*
exit /b %errorlevel%
