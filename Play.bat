@echo off
cd /d "%~dp0"
if not exist node_modules call npm install
if not exist dist\index.html call npm run build
echo King of the Hill is running. Close this window to stop it.
call npx vite preview --host 127.0.0.1 --port 5198 --strictPort --open || start http://127.0.0.1:5198/
pause
