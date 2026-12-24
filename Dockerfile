# LEGIT X — monorepo install + build
FROM node:22-alpine AS base
WORKDIR /app
RUN apk add --no-cache python3 make g++

# ---- deps ----
FROM base AS deps
COPY package.json package-lock.json* ./
COPY packages/shared/package.json packages/shared/
COPY apps/secure-aim-x/package.json apps/secure-aim-x/
COPY apps/aim-music/package.json apps/aim-music/
COPY apps/aim-stay/package.json apps/aim-stay/
COPY apps/aim-talks/package.json apps/aim-talks/
RUN npm install --workspaces --if-present

# ---- build shared ----
FROM deps AS build
COPY . .
RUN npm run build:shared

# ---- bots runtime ----
FROM base AS bots
WORKDIR /app
COPY --from=build /app ./
# each bot runs via: node --import tsx apps/<name>/src/index.ts
CMD ["node", "scripts/start-all.mjs"]
