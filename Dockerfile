# ============================================================
# FINANSYS — Dockerfile optimizado
# Multi-stage build: imagen final lo más pequeña posible
# Corre como usuario no-root (requerimiento del profesor)
# ============================================================

# ── STAGE 1: dependencias ────────────────────────────────────
FROM node:20-alpine AS deps

WORKDIR /app

# Copiar solo package*.json primero (aprovecha cache de Docker)
# Si el código cambia pero las deps no, esta capa no se reconstruye
COPY package.json package-lock.json ./

# Instalar solo dependencias de producción
RUN npm ci --only=production

# ── STAGE 2: imagen final ─────────────────────────────────────
FROM node:20-alpine AS runner

# Metadata
LABEL maintainer="FinanSys Team"
LABEL description="FinanSys API — arquitectura hexagonal"

WORKDIR /app

# Copiar dependencias ya instaladas del stage anterior
COPY --from=deps /app/node_modules ./node_modules

# Copiar solo el código fuente (no node_modules, no .env, no tests)
COPY src/ ./src/
COPY package.json ./

# ── Seguridad: usuario no-root ────────────────────────────────
# El profesor pidió explícitamente no correr como root
RUN addgroup -S finansys && adduser -S finansys -G finansys
USER finansys

# Puerto expuesto (solo documentación, no abre el puerto)
EXPOSE 3000

# Health check — Docker sabe si el contenedor está sano
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD wget -qO- http://localhost:3000/health || exit 1

# Comando de inicio
CMD ["node", "src/index.js"]
