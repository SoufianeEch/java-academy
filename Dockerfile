# ============================================================================
# Java Academy — Hugging Face Spaces Docker Image (Free · 2 vCPU · 16 GB RAM)
# Inclut : Node.js 22 + OpenJDK 21 (javac/java) + Eclipse JDT Language Server
# ============================================================================
FROM node:22-bookworm-slim

ENV DEBIAN_FRONTEND=noninteractive \
    PORT=7860 \
    HOST=0.0.0.0 \
    JDTLS_BIN=/opt/jdtls/bin/jdtls \
    CORS_ORIGINS=https://soufianeech.github.io

RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    curl \
    python3 \
    tar \
    openjdk-21-jdk-headless \
  && rm -rf /var/lib/apt/lists/*

# Installer Eclipse JDT Language Server (jdtls)
RUN mkdir -p /opt/jdtls && \
    curl -fsSL "https://download.eclipse.org/jdtls/snapshots/jdt-language-server-latest.tar.gz" \
    | tar -xz -C /opt/jdtls && \
    chmod +x /opt/jdtls/bin/jdtls

# Utilisateur non-root requis par Hugging Face Spaces (UID 1000)
RUN useradd -m -u 1000 user
WORKDIR /app

COPY --chown=user:user package.json server.js projects.json index.html java.html base-de-donnees.html reviews.html ./
COPY --chown=user:user server ./server
COPY --chown=user:user css ./css
COPY --chown=user:user js ./js
COPY --chown=user:user data ./data
COPY --chown=user:user assets ./assets
COPY --chown=user:user vendor ./vendor

RUN mkdir -p /app/.data /home/user/.cache && chown -R user:user /app/.data /home/user/.cache /opt/jdtls

USER user
EXPOSE 7860

CMD ["node", "server.js"]
