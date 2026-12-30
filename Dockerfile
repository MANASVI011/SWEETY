FROM node:24-bookworm-slim
WORKDIR /app
RUN --mount=type=bind,target=/src \
    cp -r /src/package*.json /src/tsconfig.json /src/api /src/db /src/client /src/server /src/shared . && \
    npm ci --no-audit --no-fund && npm run build && chmod -R a+rX db client server shared package*.json tsconfig.json
USER node
EXPOSE 3000
CMD ["sh","-c","node db/setup.mjs && node db/seed.mjs && exec node --import tsx server/index.ts"]
