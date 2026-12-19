# Cozy Reader (AI eBook Reader) - local baseline preview (PowerShell 7 / Windows)
# Run from this fork. No cloud deployment, no real accounts or private books.
$ErrorActionPreference = 'Stop'
function Invoke-Checked {
    param([string]$Exe, [string[]]$Arguments)
    & $Exe @Arguments
    if ($LASTEXITCODE -ne 0) { throw "$Exe failed with exit code $LASTEXITCODE" }
}
$Root = Split-Path -Parent $PSScriptRoot
Push-Location $Root
$Saved = @{}
$Vars = @{
    NEXT_PUBLIC_SUPABASE_URL = 'http://127.0.0.1:54321'
    NEXT_PUBLIC_SUPABASE_ANON_KEY = 'pilot-local-placeholder-not-a-secret'
    NEXT_PUBLIC_API_BASE_URL = 'http://127.0.0.1:3000'
    NEXT_PUBLIC_POSTHOG_HOST = 'http://127.0.0.1:9'
    NEXT_PUBLIC_POSTHOG_KEY = 'pilot-local-placeholder'
    NEXT_TELEMETRY_DISABLED = '1'
}
try {
    foreach ($Name in @('git','node','pnpm')) {
        if (-not (Get-Command $Name -ErrorAction SilentlyContinue)) { throw "$Name is required. See docs/AI-EBOOK-LOCAL-PREVIEW.md" }
    }
    if ((& node -p 'process.versions.node.split(".")[0]') -ne '24') { throw 'Use Node.js 24.' }
    if ((& pnpm --version) -ne '11.1.1') { throw 'Use pnpm 11.1.1, as pinned by upstream.' }
    if ((& git branch --show-current) -ne 'pilot/web-baseline') { throw 'Switch to pilot/web-baseline first.' }
    $Existing = Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue
    if ($Existing) { throw 'Port 3000 is already in use; stop that server or use a separate test environment.' }
    foreach ($Key in $Vars.Keys) {
        $Saved[$Key] = [Environment]::GetEnvironmentVariable($Key,'Process')
        [Environment]::SetEnvironmentVariable($Key,$Vars[$Key],'Process')
    }
    Invoke-Checked git @('submodule','update','--init','--recursive')
    Invoke-Checked pnpm @('install','--frozen-lockfile')
    Invoke-Checked pnpm @('--filter','@readest/readest-app','setup-vendors')
    Invoke-Checked pnpm @('--filter','@readest/readest-app','build-web')
    Write-Host 'Preview: http://127.0.0.1:3000 (Ctrl+C to stop). Use only public/synthetic test books.'
    Invoke-Checked pnpm @('--filter','@readest/readest-app','start-web','--hostname','127.0.0.1','--port','3000')
} finally {
    foreach ($Key in $Saved.Keys) { [Environment]::SetEnvironmentVariable($Key,$Saved[$Key],'Process') }
    Pop-Location
}
