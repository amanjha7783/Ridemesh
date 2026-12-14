#!/bin/bash
set -e

# Configure .pgpass for scram-sha-256 Citus inter-node connections
PGPASS_FILE="${HOME:-/var/lib/postgresql}/.pgpass"
cat > "$PGPASS_FILE" <<EOF
*:*:*:${POSTGRES_USER}:${POSTGRES_PASSWORD}
EOF
chmod 600 "$PGPASS_FILE"

# Create isolated test database alongside primary database
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<-EOSQL
  SELECT 'CREATE DATABASE ridemesh_test OWNER ' || quote_ident('${POSTGRES_USER}')
  WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'ridemesh_test')\gexec
EOSQL

for db in "$POSTGRES_DB" "ridemesh_test"; do
  psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$db" <<-EOSQL
    CREATE EXTENSION IF NOT EXISTS citus;
    CREATE EXTENSION IF NOT EXISTS postgis;
    CREATE EXTENSION IF NOT EXISTS pgcrypto;
    CREATE EXTENSION IF NOT EXISTS pg_stat_statements;
EOSQL
done
