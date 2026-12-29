@echo off
setlocal

powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0build-solutions.ps1" -SolutionVersion "%~1"
exit /b %ERRORLEVEL%
