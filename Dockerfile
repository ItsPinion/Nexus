FROM node:22-bookworm-slim

ENV PNPM_HOME="/pnpm"
ENV PATH="${PNPM_HOME}:${PATH}"
ENV NODE_ENV=production
ENV API_PORT=3000

RUN corepack enable
WORKDIR /workspace

# Copy workspace manifests first so dependency installation is cacheable.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json ./apps/api/package.json
COPY apps/web/package.json ./apps/web/package.json
COPY packages/db/package.json ./packages/db/package.json
COPY packages/shared/package.json ./packages/shared/package.json

# Keep only the API and its workspace dependency graph in this image.
# tsx is intentionally included because workspace packages export TypeScript source.
RUN pnpm install --filter "@nexus/api..." --frozen-lockfile --prod=false

COPY apps/api ./apps/api
COPY packages/db ./packages/db
COPY packages/shared ./packages/shared

WORKDIR /workspace/apps/api
EXPOSE 3000

CMD ["pnpm", "start"]
