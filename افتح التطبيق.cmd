@echo off
setlocal
chcp 65001 >nul
where node.exe >nul 2>nul
if errorlevel 1 (
  echo يحتاج التطبيق إلى Node.js. ثبّت إصدار Node.js LTS ثم افتح هذا الملف مرة أخرى.
  pause
  exit /b 1
)
node.exe "%~dp0tools\serve.cjs" --open
if errorlevel 1 (
  pause
  exit /b 1
)
