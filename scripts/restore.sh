#!/usr/bin/env bash
# ==============================================================================
# SUVARNA ERP - Database Restore Script (Linux / Bash)
# ==============================================================================

set -euo pipefail

CONTAINER_NAME="${CONTAINER_NAME:-jewellery_erp_postgres}"
DATABASE="${DATABASE:-jewellery_erp}"
USER="${USER:-postgres}"
FORCE="${FORCE:-0}"

if [ "$#" -lt 1 ]; then
  echo "Usage: $0 <backup-file.sql[.gz]> [-y]" >&2
  exit 1
fi

BACKUP_FILE="$1"
if [ "$#" -ge 2 ] && [ "$2" = "-y" ]; then
  FORCE=1
fi

if [ ! -f "${BACKUP_FILE}" ]; then
  echo "[ERROR] Backup file not found: ${BACKUP_FILE}" >&2
  exit 1
fi

echo "=========================================================="
echo " SUVARNA ERP - DATABASE RESTORE UTILITY"
echo " Database:   ${DATABASE}"
echo " Source:     ${BACKUP_FILE}"
echo "=========================================================="

if [ "${FORCE}" -ne 1 ]; then
  echo -n "WARNING: Restoring will overwrite existing data. Type 'RESTORE' to proceed: "
  read -r CONFIRMATION
  if [ "${CONFIRMATION}" != "RESTORE" ]; then
    echo "[ABORTED] Restoration aborted by user."
    exit 0
  fi
fi

SQL_PATH="${BACKUP_FILE}"
TEMP_UNZIPPED=0

if [[ "${BACKUP_FILE}" == *.gz ]]; then
  echo "[INFO] Decompressing ${BACKUP_FILE}..."
  SQL_PATH="${BACKUP_FILE%.gz}"
  gzip -d -k -f "${BACKUP_FILE}"
  TEMP_UNZIPPED=1
fi

DOCKER_RUNNING=0
if command -v docker >/dev/null 2>&1; then
  if docker ps --filter "name=${CONTAINER_NAME}" --filter "status=running" --format "{{.Names}}" | grep -q "${CONTAINER_NAME}"; then
    DOCKER_RUNNING=1
  fi
fi

if [ "${DOCKER_RUNNING}" -eq 1 ]; then
  echo "[INFO] Restoring via container '${CONTAINER_NAME}'..."
  TEMP_CONTAINER_PATH="/tmp/$(basename "${SQL_PATH}")"
  docker cp "${SQL_PATH}" "${CONTAINER_NAME}:${TEMP_CONTAINER_PATH}"
  docker exec "${CONTAINER_NAME}" psql -U "${USER}" -d "${DATABASE}" -f "${TEMP_CONTAINER_PATH}"
  docker exec "${CONTAINER_NAME}" rm -f "${TEMP_CONTAINER_PATH}"
else
  echo "[INFO] Restoring via host psql..."
  psql -U "${USER}" -d "${DATABASE}" -f "${SQL_PATH}"
fi

if [ "${TEMP_UNZIPPED}" -eq 1 ]; then
  rm -f "${SQL_PATH}"
fi

echo "[SUCCESS] Database restored successfully from ${BACKUP_FILE}"
