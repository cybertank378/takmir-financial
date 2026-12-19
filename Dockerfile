# =============================================================================
# TakmirAmanah (takmir-financial) — Multi-Stage Dockerfile (PM2 + SSH + nano)
# =============================================================================
ARG NODE_VERSION=24

FROM node:${NODE_VERSION}-alpine AS base
WORKDIR /app
RUN apk add --no-cache libc6-compat openssl

FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci

FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

ARG NEXT_PUBLIC_APP_URL=https://app.ltmnukotatangerang.com
ARG NEXT_PUBLIC_BASE_DOMAIN=ltmnukotatangerang.com
ARG NEXT_PUBLIC_TAKMIR_DIGITAL_URL=https://takmirdigital.ltmnukotatangerang.com
ARG NEXT_PUBLIC_DEMO_MODE_ENABLED=false
ARG NEXT_PUBLIC_R2_PUBLIC_URL=

ENV NEXT_TELEMETRY_DISABLED=1
ENV DATABASE_URL="postgresql://dummy:dummy@localhost:5432/dummy"
ENV NEXT_PUBLIC_APP_URL=${NEXT_PUBLIC_APP_URL}
ENV NEXT_PUBLIC_BASE_DOMAIN=${NEXT_PUBLIC_BASE_DOMAIN}
ENV NEXT_PUBLIC_TAKMIR_DIGITAL_URL=${NEXT_PUBLIC_TAKMIR_DIGITAL_URL}
ENV NEXT_PUBLIC_DEMO_MODE_ENABLED=${NEXT_PUBLIC_DEMO_MODE_ENABLED}
ENV NEXT_PUBLIC_R2_PUBLIC_URL=${NEXT_PUBLIC_R2_PUBLIC_URL}

RUN npx prisma generate
RUN npm run build

FROM node:${NODE_VERSION}-alpine AS runner
WORKDIR /app

RUN apk add --no-cache libc6-compat openssl wget curl bash nano openssh tailscale \
  && npm install -g pm2 \
  && mkdir -p /app/logs /app/storage /var/run/tailscale /var/lib/tailscale /var/run/sshd

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=2011
ENV HOSTNAME="0.0.0.0"

COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY ecosystem.config.js ./ecosystem.config.js
COPY entrypoint.sh /entrypoint.sh

RUN sed -i 's/\r$//' /entrypoint.sh && chmod +x /entrypoint.sh

EXPOSE 2011

HEALTHCHECK --interval=15s --timeout=5s --start-period=25s --retries=3 \
  CMD wget -qO- http://127.0.0.1:2011/api/health || exit 1

ENTRYPOINT ["/entrypoint.sh"]
