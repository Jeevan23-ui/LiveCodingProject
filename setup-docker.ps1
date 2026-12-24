$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$path = Join-Path $PSScriptRoot '.env'
function New-Secret {
    $bytes = New-Object byte[] 32
    $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
    try { $rng.GetBytes($bytes) } finally { $rng.Dispose() }
    return [Convert]::ToBase64String($bytes)
}
foreach ($name in @('PORTAL_DB_PASSWORD', 'PORTAL_JWT_SECRET')) {
    if (!(Test-Path $path) -or !(Select-String -Quiet -LiteralPath $path -Pattern "^$name=")) {
        Add-Content -LiteralPath $path -Encoding Ascii -Value ("`n" + $name + '=' + (New-Secret))
    }
}
if (!(Test-Path backend/.env)) { Copy-Item backend/.env.example backend/.env }
Write-Output 'Docker configuration ready. Set GROQ_API_KEY in backend/.env for AI features.'
