
FROM node:22-bookworm-slim

WORKDIR /app

# Enable pnpm
RUN corepack enable

# Configure pnpm store outside the project directory
RUN pnpm config set store-dir /home/node/.local/share/pnpm/store

# Copy dependency manifests
COPY package.json pnpm-lock.yaml ./

# Install dependencies
RUN pnpm install --frozen-lockfile

# Match the host user's UID and GID
ARG UID=1000
ARG GID=1000

RUN groupmod --gid ${GID} node \
    && usermod --uid ${UID} --gid ${GID} node

# Switch to non-root user
USER node

EXPOSE 3000

CMD ["pnpm", "dev", "--hostname", "0.0.0.0"]
