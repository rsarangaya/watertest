@echo off
rem Starts the local server and opens the game in a separate Chrome profile that asks for the high-performance GPU.
rem (A separate profile is needed: the GPU switch is ignored if it is handed to an already-running Chrome.)
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 goto nonode
start "game server" /min node server.js

set "CHROME=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not exist "%CHROME%" set "CHROME=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not exist "%CHROME%" set "CHROME=%LocalAppData%\Google\Chrome\Application\chrome.exe"
if not exist "%CHROME%" goto nochrome

start "" "%CHROME%" --force_high_performance_gpu --user-data-dir="%LocalAppData%\FathomGameProfile" --no-first-run --no-default-browser-check http://localhost:8080
exit /b 0

:nonode
echo Node.js is required to run the local server.
pause
exit /b 1

:nochrome
echo Chrome was not found. Open http://localhost:8080 in a WebGPU capable browser.
pause
exit /b 1
