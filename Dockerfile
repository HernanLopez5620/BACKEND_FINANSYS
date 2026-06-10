# ============================================================
# FINANSYS – Dockerfile optimizado
# Multi-stage build: imagen final lo más pequeña posible
# Corre como usuario no-root (requerimiento del profesor)
# ============================================================
 
# ── STAGE 1: dependencias ────────────────────────────────────
FROM node:20-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --only=production
 
# ── STAGE 2: imagen final ─────────────────────────────────────
FROM node:20-alpine AS runner
 
LABEL maintainer="FinanSys Team"
LABEL description="FinanSys API – arquitectura hexagonal"
 
WORKDIR /app
 
COPY --from=deps /app/node_modules ./node_modules
COPY src/ ./src/
COPY package.json ./
 
# ── Seguridad: usuario no-root ────────────────────────────────
RUN addgroup -S finansys && adduser -S finansys -G finansys \
    && mkdir -p /app/logs \
    && chown -R finansys:finansys /app
 
USER finansys
 
EXPOSE 3000
 
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD wget -qO- http://localhost:3000/health || exit 1
 
CMD ["node", "src/index.js"]