@echo off
setlocal EnableExtensions
chcp 65001 >nul

set "SCRIPT_DIR=%~dp0"
set "SERVER_JS=%SCRIPT_DIR%server\server.mjs"
set "DIST_HTML=%SCRIPT_DIR%dist\index.html"

where node >nul 2>&1
if %ERRORLEVEL% EQU 0 goto :run_node
goto :fallback_offline

:run_node
echo Starting Local Markdown Reader Server...
node "%SERVER_JS%" %*
set "EXIT_CODE=%ERRORLEVEL%"
if %EXIT_CODE% NEQ 0 (
    echo.
    echo Server exited with code %EXIT_CODE%.
    pause
)
exit /b %EXIT_CODE%

:fallback_offline
echo Node.js was not found in PATH.
echo Falling back to standalone offline mode: %DIST_HTML%

if exist "%DIST_HTML%" (
    start "" "%DIST_HTML%"
    exit /b 0
)

echo Error: Neither Node.js nor dist\index.html was found.
echo Please install Node.js (https://nodejs.org) or build dist\index.html first.
pause
exit /b 1
