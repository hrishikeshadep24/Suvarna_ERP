#!/usr/bin/env bash
# ==============================================================================
# SUVARNA ERP - Automated PostgreSQL Database Backup Script (Linux / Bash)
# Features:
# - Supports Dockerized PostgreSQL and native pg_dump
# - Automatic gzip compression
# - 14-day retention rotation
# - Non-zero exit code validation and integrity check
# ==============================================================================

set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-backups}"
CONTAINER_NAME="${CONTAINER_NAME:-jewellery_erp_postgres}"
DATABASE="${DATABASE:-jewellery_erp}"
USER="${USER:-postgres}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
WORKSPACE_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
TARGET_DIR="${WORKSPACE_ROOT}/${BACKUP_DIR}"

mkdir -p "${TARGET_DIR}"

TIMESTAMP="$(date +"%Y-%m-%d_%H%M%S")"
DUMP_FILENAME="backup_${DATABASE}_${TIMESTAMP}.sql"
DUMP_FILEPATH="${TARGET_DIR}/${DUMP_FILENAME}"
GZ_FILEPATH="${DUMP_FILEPATH}.gz"

echo "=========================================================="
echo " SUVARNA ERP - PostgreSQL Database Backup"
echo " Database:   ${DATABASE}"
echo " Target:     ${DUMP_FILEPATH}"
echo " Timestamp:  $(date +"%Y-%m-%d %H:%M:%S")"
echo "=========================================================="

# Check if Docker container is running
DOCKER_RUNNING=0
if command -v docker >/dev/null 2>&1; then
  if docker ps --filter "name=${CONTAINER_NAME}" --filter "status=running" --format "{{.Names}}" | grep -q "${CONTAINER_NAME}"; then
    DOCKER_RUNNING=1
  fi
fi

if [ "${DOCKER_RUNNING}" -eq 1 ]; then
  echo "[INFO] Detected running Docker container '${CONTAINER_NAME}'. Executing pg_dump via container..."
  TEMP_CONTAINER_PATH="/tmp/${DUMP_FILENAME}"
  docker exec "${CONTAINER_NAME}" pg_dump -U "${USER}" -d "${DATABASE}" -F p -f "${TEMP_CONTAINER_PATH}"
  docker cp "${CONTAINER_NAME}:${TEMP_CONTAINER_PATH}" "${DUMP_FILEPATH}"
  docker exec "${CONTAINER_NAME}" rm -f "${TEMP_CONTAINER_PATH}"
else
  echo "[INFO] Container not detected. Attempting host pg_dump..."
  if ! command -v pg_dump >/dev/null 2>&1; then
    echo "[ERROR] Neither Docker container '${CONTAINER_NAME}' is running nor is 'pg_dump' found on PATH." >&2
    exit 1
  fi
  pg_dump -U "${USER}" -d "${DATABASE}" -f "${DUMP_FILEPATH}"
fi

# Verify dump file
if [ ! -s "${DUMP_FILEPATH}" ]; then
  echo "[ERROR] Backup file is empty or was not created: ${DUMP_FILEPATH}" >&2
  rm -f "${DUMP_FILEPATH}"
  exit 1
fi

FINAL_PATH="${DUMP_FILEPATH}"
if command -v gzip >/dev/null 2>&1; then
  echo "[INFO] Compressing with gzip..."
  gzip -9 "${DUMP_FILEPATH}"
  FINAL_PATH="${GZ_FILEPATH}"
fi

FILE_SIZE="$(du -h "${FINAL_PATH}" | cut -f1)"
echo "[SUCCESS] Backup created successfully!"
echo " File: ${FINAL_PATH} (${FILE_SIZE})"

# Retention Rotation
echo "[INFO] Cleaning backups older than ${RETENTION_DAYS} days..."
find "${TARGET_DIR}" -name "backup_${DATABASE}_*.sql*" -type f -mtime "+${RETENTION_DAYS}" -exec rm -f {} +

echo "=========================================================="
