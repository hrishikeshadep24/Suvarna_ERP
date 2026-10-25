<#
.SYNOPSIS
    Automated PostgreSQL Database Backup Script for SUVARNA ERP (Windows PowerShell)

.DESCRIPTION
    Creates a timestamped backup of the jewellery_erp database, verifies integrity,
    and applies a 14-day retention policy.
    Supports both Dockerized PostgreSQL (jewellery_erp_postgres) and local pg_dump.

.EXAMPLE
    .\scripts\backup.ps1
#>

[CmdletBinding()]
param(
    [string]$BackupDir = "backups",
    [string]$ContainerName = "jewellery_erp_postgres",
    [string]$Database = "jewellery_erp",
    [string]$User = "postgres",
    [int]$RetentionDays = 14
)

$ErrorActionPreference = "Stop"

# 1. Ensure backup directory exists
$WorkspaceRoot = Resolve-Path (Join-Path $PSScriptRoot "..")
$TargetDir = Join-Path $WorkspaceRoot $BackupDir

if (-not (Test-Path $TargetDir)) {
    New-Item -ItemType Directory -Path $TargetDir -Force | Out-Null
}

$Timestamp = Get-Date -Format "yyyy-MM-dd_HHmmss"
$DumpFileName = "backup_${Database}_${Timestamp}.sql"
$DumpFilePath = Join-Path $TargetDir $DumpFileName
$GzFilePath = "${DumpFilePath}.gz"

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host " SUVARNA ERP - PostgreSQL Database Backup" -ForegroundColor Cyan
Write-Host " Database:   $Database" -ForegroundColor Gray
Write-Host " Target:     $DumpFilePath" -ForegroundColor Gray
Write-Host " Timestamp:  $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')" -ForegroundColor Gray
Write-Host "==========================================================" -ForegroundColor Cyan

# 2. Check if Docker container is running
$DockerRunning = $false
try {
    $containerCheck = docker ps --filter "name=$ContainerName" --filter "status=running" --format "{{.Names}}" 2>$null
    if ($containerCheck -match $ContainerName) {
        $DockerRunning = $true
    }
} catch {
    $DockerRunning = $false
}

# 3. Execute pg_dump
try {
    if ($DockerRunning) {
        Write-Host "[INFO] Detected running Docker container '$ContainerName'. Executing pg_dump via container..." -ForegroundColor Yellow
        $tempContainerPath = "/tmp/$DumpFileName"
        
        # Run pg_dump inside container
        docker exec $ContainerName pg_dump -U $User -d $Database -F p -f $tempContainerPath
        if ($LASTEXITCODE -ne 0) {
            throw "pg_dump inside container failed with exit code $LASTEXITCODE"
        }
        
        # Copy from container to host
        docker cp "${ContainerName}:${tempContainerPath}" $DumpFilePath
        docker exec $ContainerName rm -f $tempContainerPath
    } else {
        Write-Host "[INFO] Container not detected. Attempting local pg_dump..." -ForegroundColor Yellow
        if (-not (Get-Command pg_dump -ErrorAction SilentlyContinue)) {
            throw "Neither Docker container '$ContainerName' is running nor is 'pg_dump' available in PATH."
        }
        & pg_dump -U $User -d $Database -f $DumpFilePath
        if ($LASTEXITCODE -ne 0) {
            throw "Local pg_dump failed with exit code $LASTEXITCODE"
        }
    }

    # 4. Verify dump file exists and is not empty
    if (-not (Test-Path $DumpFilePath)) {
        throw "Backup file was not created: $DumpFilePath"
    }

    $fileSize = (Get-Item $DumpFilePath).Length
    if ($fileSize -le 0) {
        throw "Backup file is empty (0 bytes): $DumpFilePath"
    }

    # 5. Compress if gzip / 7z is available, otherwise retain .sql
    $FinalPath = $DumpFilePath
    $GzipCmd = Get-Command gzip -ErrorAction SilentlyContinue
    if ($GzipCmd) {
        Write-Host "[INFO] Compressing backup with gzip..." -ForegroundColor Yellow
        & gzip -9 $DumpFilePath
        $FinalPath = $GzFilePath
    }

    $finalSizeMB = [math]::Round(((Get-Item $FinalPath).Length / 1MB), 2)
    Write-Host "[SUCCESS] Backup created successfully!" -ForegroundColor Green
    Write-Host " File: $FinalPath ($finalSizeMB MB)" -ForegroundColor Green

    # 6. Apply Retention Policy (keep last 14 days)
    Write-Host "[INFO] Checking retention policy (Retention: $RetentionDays days)..." -ForegroundColor Gray
    $CutoffDate = (Get-Date).AddDays(-$RetentionDays)
    $OldBackups = Get-ChildItem -Path $TargetDir -Filter "backup_${Database}_*" | Where-Object { $_.LastWriteTime -lt $CutoffDate }

    foreach ($old in $OldBackups) {
        Write-Host "[ROTATION] Removing expired backup: $($old.Name)" -ForegroundColor DarkGray
        Remove-Item -Path $old.FullName -Force
    }

    Write-Host "==========================================================" -ForegroundColor Cyan
    exit 0
} catch {
    Write-Host "[ERROR] Backup failed: $_" -ForegroundColor Red
    if (Test-Path $DumpFilePath) {
        Remove-Item -Path $DumpFilePath -Force -ErrorAction SilentlyContinue
    }
    Write-Host "==========================================================" -ForegroundColor Red
    exit 1
}
