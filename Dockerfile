FROM node:22-slim AS build

WORKDIR /app

COPY package.json ./
RUN npm install

COPY tsconfig.json ./
COPY sources ./sources
COPY client ./client
RUN npm run build && npm prune --omit=dev


FROM node:22-slim AS run

ENV NODE_ENV=production PORT=3000 BLACKLIST_PATH=/app/data/blacklist.txt

WORKDIR /app

COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/server ./server
COPY --from=build /app/models ./models
COPY --from=build /app/client ./client
COPY package.json ./

# Folder for the files written at runtime (blacklist), mounted as a volume
RUN mkdir -p /app/data && chown node:node /app/data

ARG GIT_SHA=dev
ENV GIT_SHA=$GIT_SHA

USER node

EXPOSE 3000
CMD ["node", "server/main.js"]
