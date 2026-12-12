# Run privately before recording. The application signing key stays local.
$ErrorActionPreference = 'Stop'
$api = 'https://campushub-api-6as5.onrender.com/api/v1'
$signer = Join-Path $PSScriptRoot 'src\scripts\create-token.ts'
if (!(Test-Path $signer)) { throw 'Missing CampusHub signer.' }
Push-Location $PSScriptRoot
try {
    $secret = Read-Host 'Paste the current Render JWT_SECRET here' -AsSecureString
    $old = $env:JWT_SECRET
    try {
        $env:JWT_SECRET = [System.Net.NetworkCredential]::new('', $secret).Password
        $token = node -r ts-node/register $signer user-456
        if ($LASTEXITCODE -ne 0 -or $token -notmatch '^[\w-]+\.[\w-]+\.[\w-]+$') {
            throw 'Could not issue a student token.'
        }
    } finally {
        $env:JWT_SECRET = $old
        $secret.Dispose()
    }
    try {
        $reply = Invoke-WebRequest -UseBasicParsing -Uri "$api/reservations/user/user-456" -Headers @{ Authorization = "Bearer $token" } -MaximumRedirection 0 -TimeoutSec 90
    } catch {
        $code = [int]$_.Exception.Response.StatusCode
        throw "Booking check failed (HTTP $code). No token copied. Check the current Render signing key and service status."
    }
    if ($reply.StatusCode -ne 200 -or $reply.Content.TrimStart() -notlike '[[]*') {
        throw 'Unexpected booking response. No token copied.'
    }
    Set-Clipboard -Value $token
    Write-Host 'Verified: My Bookings HTTP 200. Paste the copied token for user-456 within one hour.' -ForegroundColor Green
} finally {
    $token = $null
    $reply = $null
    Pop-Location
}
