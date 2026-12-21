<#
.SYNOPSIS
    Creates a scratch org and sets it up end to end with no manual steps.

.DESCRIPTION
    Runs these steps in order and stops at the first failure:
      1. Checks that the Salesforce CLI and a Dev Hub are available
      2. Creates the scratch org from config/project-scratch-def.json
      3. Deploys ALL source in the project (every package directory in sfdx-project.json)
      4. Assigns every permission set found in the repo
      5. Imports sample data, if data/*-plan.json files exist
      6. Runs post-deploy Apex scripts, if scripts/apex/post-deploy/*.apex files exist
      7. Optionally runs Apex tests
      8. Opens the org in the browser

.EXAMPLE
    ./scripts/create-scratch.ps1
.EXAMPLE
    ./scripts/create-scratch.ps1 -Alias feature-x -DurationDays 3 -RunTests -DeleteOnFailure
#>
[CmdletBinding()]
param(
    [string]$Alias = "trackers-so",
    [ValidateRange(1, 30)]
    [int]$DurationDays = 7,
    [string]$DevHub = "",
    [string]$DefinitionFile = "config/project-scratch-def.json",
    [switch]$RunTests,
    [switch]$DeleteOnFailure,
    [switch]$NoOpen
)

$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
Set-Location $ProjectRoot

$script:OrgCreated = $false

function Write-Step([string]$Message) {
    Write-Host ""
    Write-Host "==> $Message" -ForegroundColor Cyan
}

function Invoke-Sf {
    param([Parameter(Mandatory)][string[]]$Arguments, [string]$FailMessage)
    & sf @Arguments
    if ($LASTEXITCODE -ne 0) {
        throw $(if ($FailMessage) { $FailMessage } else { "sf $($Arguments[0..2] -join ' ') failed (exit code $LASTEXITCODE)" })
    }
}

try {
    # 1. Pre-checks ---------------------------------------------------------
    Write-Step "Checking prerequisites"
    if (-not (Get-Command sf -ErrorAction SilentlyContinue)) {
        throw "Salesforce CLI (sf) is not installed or not on PATH."
    }
    if (-not (Test-Path $DefinitionFile)) {
        throw "Scratch org definition file not found: $DefinitionFile"
    }

    $hubArgs = @()
    if ($DevHub) {
        $hubArgs = @("--target-dev-hub", $DevHub)
    }
    else {
        $configured = (& sf config get target-dev-hub --json | ConvertFrom-Json).result
        if (-not $configured -or -not $configured[0].value) {
            throw "No default Dev Hub. Run: sf org login web --alias DevHub --set-default-dev-hub  (or pass -DevHub <alias>)"
        }
        Write-Host "Using default Dev Hub: $($configured[0].value)"
    }

    # 2. Create scratch org -------------------------------------------------
    Write-Step "Creating scratch org '$Alias' ($DurationDays days)"
    Invoke-Sf -Arguments (@(
        "org", "create", "scratch",
        "--definition-file", $DefinitionFile,
        "--alias", $Alias,
        "--duration-days", "$DurationDays",
        "--set-default",
        "--wait", "15"
    ) + $hubArgs) -FailMessage "Scratch org creation failed. Check Dev Hub limits with: sf org list limits"
    $script:OrgCreated = $true

    # 3. Deploy everything --------------------------------------------------
    # A single deploy of the whole project: Salesforce orders the components
    # by dependency itself (objects before fields, classes before triggers...),
    # so no manual folder sequencing is needed.
    Write-Step "Deploying all project source"
    Invoke-Sf -Arguments @(
        "project", "deploy", "start",
        "--target-org", $Alias,
        "--wait", "30"
    ) -FailMessage "Deployment failed. See the component errors above."

    # 4. Assign permission sets ---------------------------------------------
    $permsets = Get-ChildItem -Path force-app -Recurse -Filter *.permissionset-meta.xml |
        ForEach-Object { $_.Name -replace '\.permissionset-meta\.xml$', '' } |
        Sort-Object -Unique
    if ($permsets) {
        Write-Step "Assigning permission sets: $($permsets -join ', ')"
        $psArgs = @("org", "assign", "permset", "--target-org", $Alias)
        foreach ($p in $permsets) { $psArgs += @("--name", $p) }
        Invoke-Sf -Arguments $psArgs -FailMessage "Permission set assignment failed."
    }

    # 5. Sample data ---------------------------------------------------------
    $plans = @(Get-ChildItem -Path data -Filter *-plan.json -ErrorAction SilentlyContinue)
    foreach ($plan in $plans) {
        Write-Step "Importing data plan $($plan.Name)"
        Invoke-Sf -Arguments @("data", "import", "tree", "--plan", $plan.FullName, "--target-org", $Alias)
    }

    # 6. Post-deploy Apex ----------------------------------------------------
    $apexScripts = @(Get-ChildItem -Path scripts/apex/post-deploy -Filter *.apex -ErrorAction SilentlyContinue | Sort-Object Name)
    foreach ($apex in $apexScripts) {
        Write-Step "Running Apex script $($apex.Name)"
        Invoke-Sf -Arguments @("apex", "run", "--file", $apex.FullName, "--target-org", $Alias)
    }

    # 7. Tests ---------------------------------------------------------------
    if ($RunTests) {
        Write-Step "Running Apex tests"
        Invoke-Sf -Arguments @(
            "apex", "run", "test",
            "--target-org", $Alias,
            "--code-coverage", "--result-format", "human",
            "--wait", "30"
        ) -FailMessage "Apex tests failed."
    }

    # 8. Open ----------------------------------------------------------------
    if (-not $NoOpen) {
        Write-Step "Opening org"
        Invoke-Sf -Arguments @("org", "open", "--target-org", $Alias)
    }

    Write-Host ""
    Write-Host "Scratch org '$Alias' is ready." -ForegroundColor Green
}
catch {
    Write-Host ""
    Write-Host "FAILED: $($_.Exception.Message)" -ForegroundColor Red
    if ($script:OrgCreated -and $DeleteOnFailure) {
        Write-Host "Deleting scratch org '$Alias' (-DeleteOnFailure)..." -ForegroundColor Yellow
        & sf org delete scratch --target-org $Alias --no-prompt
    }
    elseif ($script:OrgCreated) {
        Write-Host "Scratch org '$Alias' was kept. Fix the issue and re-run: sf project deploy start --target-org $Alias"
    }
    exit 1
}
