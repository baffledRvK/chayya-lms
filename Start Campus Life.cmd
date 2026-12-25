@echo off
setlocal
cd /d "%~dp0"
set "CAMPUS_CHECK="
if /i "%~1"=="--check" set "CAMPUS_CHECK=1"
echo Campus Life
echo Keep this window open while you use the app. Press Ctrl+C to stop.
powershell.exe -NoProfile -Command "$ErrorActionPreference = 'Stop'; $candidates = @((Get-Command node.exe -ErrorAction SilentlyContinue).Source); try { if (Get-Command Get-AppxPackage -ErrorAction SilentlyContinue) { $candidates += @(Get-AppxPackage -Name 'OpenAI.CodexPrimaryRuntime*' -ErrorAction SilentlyContinue | Sort-Object Version -Descending | ForEach-Object {Join-Path $_.InstallLocation 'dependencies\node\bin\node.exe'}) } } catch { }; foreach ($runtime in $candidates) { if ($runtime -and (Test-Path -LiteralPath $runtime)) { $major = & $runtime -p 'process.versions.node.split(String.fromCharCode(46))[0]'; if ([int]$major -ge 24) { if ($env:CAMPUS_CHECK) { & $runtime --check dist/server.mjs; exit $LASTEXITCODE }; $params = @('dist/server.mjs'); if (Test-Path -LiteralPath '.local/owner.env') { $params = @('--env-file=.local/owner.env') + $params }; & $runtime @params; exit $LASTEXITCODE } } }; Write-Host 'Install Node.js 24 or newer and try again.'; exit 1"
if errorlevel 1 (
 echo If the address is in use, open the running app at http://127.0.0.1:4321/
 if not defined CAMPUS_CHECK pause
 exit /b 1
)
