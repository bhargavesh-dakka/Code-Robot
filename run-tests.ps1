$ErrorActionPreference = 'Continue'
Set-Location (Join-Path $PSScriptRoot 'backend')
$tempPath = Join-Path (Get-Location) ('.pytest-runtime-' + [guid]::NewGuid().ToString('N'))
& '.\.venv\Scripts\python.exe' -m pytest -p no:cacheprovider --basetemp $tempPath -W error @args
$code = $LASTEXITCODE
if (Test-Path -LiteralPath $tempPath) { Remove-Item -LiteralPath $tempPath -Recurse -Force }
exit $code
