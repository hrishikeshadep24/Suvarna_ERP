<#
.SYNOPSIS
    PostgreSQL Database Restore Script for SUVARNA ERP (Windows PowerShell)

.DESCRIPTION
    Restores the specified backup file into the jewellery_erp database with confirmation safeguards.
    Supports both .sql and .sql.gz formats.

.PARAMETER BackupFile
    Path to the backup file to restore.

.PARAMETER Force
    Skip interactive confirmation prompt.

.EXAMPLE
    .\scripts\restore.ps1 -BackupFile .\backups\backup_jewellery_erp_2026-10-22_174329.sql
#>

[CmdletBinding()]
param(
    [Parameter(Mandatory=$true)]
    [string]$BackupFile,
    [string]$ContainerName = "jewellery_erp_postgres",
    [string]$Database = "jewellery_erp",
    [string]$User = "postgres",
    [switch]$Force
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path $BackupFile)) {
    Write-Host "[ERROR] Specified backup file does not exist: $BackupFile" -ForegroundColor Red
    exit 1
}

$ResolvedPath = (Resolve-Path $BackupFile).Path
$FileName = Split-Path $ResolvedPath -Leaf

Write-Host "==========================================================" -ForegroundColor Red
Write-Host " SUVARNA ERP - DATABASE RESTORE UTILITY" -ForegroundColor Red
Write-Host " Database:   $Database" -ForegroundColor Yellow
Write-Host " Source:     $ResolvedPath" -ForegroundColor Yellow
Write-Host "==========================================================" -ForegroundColor Red

# Safety Confirmation
if (-not $Force) {
    Write-Host "WARNING: Restoring will OVERWRITE and REPLACE data in database '$Database'." -ForegroundColor Yellow
    $Confirmation = Read-Host "Type 'RESTORE' to proceed with database restoration"
    if ($Confirmation -ne "RESTORE") {
        Write-Host "[ABORTED] Restoration aborted by user." -ForegroundColor Gray
        exit 0
    }
}

# Decompress if .gz
$SqlPath = $ResolvedPath
$TempUnzipped = $false

if ($ResolvedPath.EndsWith(".gz")) {
    $GzipCmd = Get-Command gzip -ErrorAction SilentlyContinue
    if (-not $GzipCmd) {
        Write-Host "[ERROR] File is gzip compressed (.gz), but 'gzip' command is not available in PATH." -ForegroundColor Red
        exit 1
    }
    Write-Host "[INFO] Decompressing $FileName..." -ForegroundColor Gray
    $SqlPath = $ResolvedPath.Substring(0, $ResolvedPath.Length - 3)
    & gzip -d -k $ResolvedPath
    $TempUnzipped = $true
}

# Check if Docker container is running
$DockerRunning = $false
try {
    $containerCheck = docker ps --filter "name=$ContainerName" --filter "status=running" --format "{{.Names}}" 2>$null
    if ($containerCheck -match $ContainerName) {
        $DockerRunning = $true
    }
} catch {
    $DockerRunning = $false
}

try {
    if ($DockerRunning) {
        Write-Host "[INFO] Restoring via Docker container '$ContainerName'..." -ForegroundColor Yellow
        $tempContainerPath = "/tmp/" + (Split-Path $SqlPath -Leaf)
        docker cp $SqlPath "${ContainerName}:${tempContainerPath}"
        docker exec $ContainerName psql -U $User -d $Database -f $tempContainerPath
        docker exec $ContainerName rm -f $tempContainerPath
    } else {
        Write-Host "[INFO] Restoring via host psql..." -ForegroundColor Yellow
        if (-not (Get-Command psql -ErrorAction SilentlyContinue)) {
            throw "Neither Docker container '$ContainerName' is running nor is 'psql' available in PATH."
        }
        & psql -U $User -d $Database -f $SqlPath
    }

    if ($LASTEXITCODE -ne 0) {
        throw "psql restore failed with exit code $LASTEXITCODE"
    }

    Write-Host "[SUCCESS] Database successfully restored from: $FileName" -ForegroundColor Green
} catch {
    Write-Host "[ERROR] Restore failed: $_" -ForegroundColor Red
    exit 1
} finally {
    if ($TempUnzipped -and (Test-Path $SqlPath)) {
        Remove-Item -Path $SqlPath -Force -ErrorAction SilentlyContinue
    }
}
