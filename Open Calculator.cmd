@echo off
setlocal
cd /d "%~dp0"
title DLSU Term GPA Calculator

if not exist "%~dp0.setup-done" (
  echo Setting up Desktop shortcut for DLSU GPA Calculator...
  powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "$ws = New-Object -ComObject WScript.Shell; $lnk = $ws.CreateShortcut([Environment]::GetFolderPath('Desktop') + '\DLSU GPA Calculator.lnk'); $lnk.TargetPath = '%~f0'; $lnk.WorkingDirectory = '%~dp0'; $lnk.Description = 'DLSU Term GPA Calculator (Offline + Windows OCR)'; $lnk.Save()" >nul 2>&1
  if not errorlevel 1 (
    echo ok>"%~dp0.setup-done"
    echo Created Desktop shortcut: DLSU GPA Calculator
  )
)

where node >nul 2>&1
if not errorlevel 1 (
  echo Starting DLSU Term GPA Calculator ^(Node.js + Windows Native OCR^)...
  node server.mjs --open
) else (
  echo Starting DLSU Term GPA Calculator ^(Built-in Windows PowerShell + Native OCR^)...
  powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0local-server.ps1" -Open
)

if errorlevel 1 pause
