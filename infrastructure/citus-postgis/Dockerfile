FROM citusdata/citus:13.0-pg16

RUN apt-get update && \
    apt-get install -y --no-install-recommends \
      postgresql-16 \
      postgresql-client-16 \
      postgresql-16-citus-13.0 \
      postgresql-16-postgis-3 \
      postgresql-16-postgis-3-scripts && \
    rm -rf /var/lib/apt/lists/*

COPY init/01-init-db.sh /tmp/01-init-db.sh
RUN rm -f /docker-entrypoint-initdb.d/*extension* && \
    tr -d '\r' < /tmp/01-init-db.sh > /docker-entrypoint-initdb.d/01-init-db.sh && \
    chmod +x /docker-entrypoint-initdb.d/01-init-db.sh && \
    rm -f /tmp/01-init-db.sh
