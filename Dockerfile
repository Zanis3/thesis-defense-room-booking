
FROM node:22-bookworm-slim

WORKDIR /app

# Enable pnpm
RUN corepack enable

# Configure pnpm to keep its store inside the Docker node_modules volume
ENV npm_config_store_dir=/app/node_modules/.pnpm-store

# Match the host user's UID and GID
ARG UID=1000
ARG GID=1000

RUN groupmod --gid ${GID} node \
    && usermod --uid ${UID} --gid ${GID} node

# Copy dependency manifests
COPY package.json pnpm-lock.yaml ./

# Install dependencies
RUN pnpm install --frozen-lockfile

# Prepare writable application directories
RUN mkdir -p /app/.next \
    && chown -R node:node /app

# Run as non-root user
USER node

EXPOSE 3000

CMD ["pnpm", "dev", "--hostname", "0.0.0.0"]
