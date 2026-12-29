FROM mwader/static-ffmpeg:8.0.1@sha256:252705ff88532fa338e7065c21792756552f8fe7c212f84bc503d3c340689594 AS codecs
FROM node:24-bookworm-slim AS base
WORKDIR /app
ENV ONNXRUNTIME_NODE_INSTALL=skip

FROM base AS deps
COPY package.json package-lock.json ./
RUN --mount=type=secret,id=ca if [ -f /run/secrets/ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/ca; fi && npm ci --no-audit --no-fund

FROM deps AS build
COPY --from=codecs /ffmpeg /ffprobe /usr/local/bin/
RUN --mount=type=bind,source=.,target=/source \
    cp -R /source/. /app/ && npm run build:release && npm prune --omit=dev --no-audit --no-fund && \
    mkdir -p /release/public && cp public/manifest.webmanifest /release/public/ && \
    mkdir /tmp/candidates && mv src/libraryData.ts src/libraryPreview.ts src/motion /tmp/candidates/ && \
    mv dist node_modules src server models package.json /release/

FROM base AS runtime
COPY --from=codecs /ffmpeg /usr/local/bin/ffmpeg
RUN install -d -o node -g node -m 700 /data /keys
ENV NODE_ENV=production PORT=3000 DATA_DIR=/data ASSESSMENT_KEY_FILE=/keys/assessments.key
COPY --chown=node:node --from=build /release/ /app/
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 CMD ["node","-e","fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1))"]
CMD ["node","server/app.ts"]
