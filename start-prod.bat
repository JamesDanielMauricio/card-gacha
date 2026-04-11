@echo off
echo Building production bundle...
cd /d %~dp0client
call npm run build

echo Starting production server...
cd /d %~dp0server
set NODE_ENV=production
node index.js
