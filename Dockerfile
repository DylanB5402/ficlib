FROM node:26-bookworm-slim AS build
WORKDIR /app
RUN npm install --global pnpm@12.23.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY web/package.json web/package.json
COPY worker/package.json worker/package.json
COPY packages/ packages/
RUN pnpm install --frozen-lockfile
COPY tsconfig.base.json ./
COPY web/ web/
COPY worker/ worker/
RUN pnpm --filter @fic/db --filter @fic/queue --filter @fic/storage build
RUN pnpm --filter @fic/worker build
# The normal build script loads a local .env file; CI supplies no such file.
RUN pnpm --filter @fic/web exec astro build

FROM node:26-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build --chown=node:node /app/ /app/
USER node

FROM runtime AS web
ENV HOST=0.0.0.0 PORT=4321
EXPOSE 4321
CMD ["node", "web/dist/server/entry.mjs"]

FROM runtime AS worker
CMD ["node", "worker/dist/index.js"]
