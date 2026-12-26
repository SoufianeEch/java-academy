# ============================================================================
# Java Academy — Full Docker Image for Railway (Node 22 + JDK 21 + Eclipse jdtls)
# ============================================================================
FROM node:22-bookworm-slim AS node-bin

FROM eclipse-temurin:21-jdk-noble

ENV DEBIAN_FRONTEND=noninteractive \
    PORT=8080 \
    HOST=0.0.0.0 \
    JDTLS_BIN=/opt/jdtls/bin/jdtls \
    CORS_ORIGINS=https://soufianeech.github.io

# Copier le binaire Node.js 22 (serveur zéro dépendance)
COPY --from=node-bin /usr/local/bin/node /usr/local/bin/node

RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    curl \
    python3 \
    tar \
  && rm -rf /var/lib/apt/lists/*

# Installer Eclipse JDT Language Server (jdtls)
# Version figée : 1.61.0 est la dernière release testée qui démarre sur JDK 21
# (1.62+ et les snapshots exigent un JDK plus récent).
RUN mkdir -p /opt/jdtls && \
    curl -fsSL "https://download.eclipse.org/jdtls/milestones/1.61.0/jdt-language-server-1.61.0-202609031315.tar.gz" \
    | tar -xz -C /opt/jdtls && \
    chmod +x /opt/jdtls/bin/jdtls

RUN useradd -m appuser
WORKDIR /app

COPY --chown=appuser:appuser package.json server.js projects.json index.html java.html base-de-donnees.html reviews.html ./
COPY --chown=appuser:appuser server ./server
COPY --chown=appuser:appuser css ./css
COPY --chown=appuser:appuser js ./js
COPY --chown=appuser:appuser data ./data
COPY --chown=appuser:appuser assets ./assets
COPY --chown=appuser:appuser vendor ./vendor

RUN mkdir -p /app/.data /home/appuser/.cache && \
    chown -R appuser:appuser /app/.data /home/appuser/.cache /opt/jdtls

USER appuser
EXPOSE 8080

CMD ["node", "server.js"]
