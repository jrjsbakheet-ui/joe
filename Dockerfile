# مصنع الكتب وخطط الأعمال بالذكاء الاصطناعي — ملايين AI
# Stage 1: build the React/Vite frontend
FROM node:26-alpine AS build
WORKDIR /app

RUN apk upgrade --no-cache

COPY package*.json ./
RUN npm install --no-audit --no-fund

COPY tsconfig.json vite.config.ts index.html ./
COPY src ./src
RUN npm run build

# Stage 2: runtime
FROM node:26-alpine AS runtime
WORKDIR /app

RUN echo "os-refresh 2026-12-13" && apk upgrade --no-cache

ENV NODE_ENV=production
ENV PORT=3000

COPY package*.json ./
RUN npm install --omit=dev --no-audit --no-fund && npm cache clean --force

COPY server ./server
COPY --from=build /app/dist ./dist

RUN addgroup -S app && adduser -S app -G app && chown -R app:app /app
USER app

EXPOSE 3000
CMD ["node", "server/index.js"]
