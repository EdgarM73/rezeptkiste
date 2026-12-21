# --- Build ---
# Volles Image: enthält python3/make/g++ zum Kompilieren von better-sqlite3
FROM node:26-bookworm AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

# --- Laufzeit ---
FROM node:26-bookworm-slim
ENV NODE_ENV=production \
    PORT=3000 \
    DATA_DIR=/data \
    BODY_SIZE_LIMIT=260M
WORKDIR /app
COPY --from=build /app/build ./build
COPY --from=build /app/node_modules ./node_modules
COPY package.json ./
RUN mkdir -p /data && chown node:node /data
USER node
VOLUME /data
EXPOSE 3000
# Commit und Build-Zeit für „Über diese Installation“ (setzt der Image-Build); erst hier, damit der Cache davor greift
ARG REZEPTKISTE_COMMIT=""
ARG REZEPTKISTE_BUILT=""
ENV REZEPTKISTE_COMMIT=$REZEPTKISTE_COMMIT \
    REZEPTKISTE_BUILT=$REZEPTKISTE_BUILT
HEALTHCHECK --interval=30s --timeout=5s CMD node -e "fetch('http://127.0.0.1:3000/login').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "build"]
