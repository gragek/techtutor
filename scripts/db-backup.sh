#!/usr/bin/env bash
# Postgres backup runbook for TechTutor.
# Usage: DATABASE_URL=postgresql://... ./scripts/db-backup.sh [output_dir]
set -euo pipefail

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "DATABASE_URL is required." >&2
  exit 1
fi

OUT_DIR="${1:-./backups}"
mkdir -p "$OUT_DIR"

STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
FILE="$OUT_DIR/techtutor-${STAMP}.sql.gz"

echo "Writing backup to $FILE"
pg_dump "$DATABASE_URL" --no-owner --no-acl | gzip > "$FILE"

echo "Done. Restore with: gunzip -c $FILE | psql \"\$DATABASE_URL\""
