# Multi-stage build: 1) build the React app, 2) run the Express API that also serves it.

# ---------- stage 1: React build ----------
FROM node:22-alpine AS frontend
WORKDIR /build/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# ---------- stage 2: Express runtime ----------
FROM node:22-alpine
ENV NODE_ENV=production \
    PORT=5000 \
    STATIC_DIR=/app/public
WORKDIR /app
COPY backend/package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY backend/ ./
COPY --from=frontend /build/frontend/dist ./public

# Run as the unprivileged "node" user that ships with the image
USER node
EXPOSE 5000
# PORT is set by Render; defaults to 5000 inside the VM
CMD ["node", "src/server.js"]
