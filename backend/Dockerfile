FROM node:20-alpine AS builder

WORKDIR /app

ARG FRONTEND_URL
ENV FRONTEND_URL=$FRONTEND_URL

COPY package*.json ./
RUN npm ci

COPY tsconfig.json ./
COPY src/ ./src/

RUN npm run build

FROM node:20-alpine

WORKDIR /app

RUN apk add --no-cache ffmpeg

ARG FRONTEND_URL
ENV FRONTEND_URL=$FRONTEND_URL

COPY package*.json ./
RUN npm ci --omit=dev

COPY --from=builder /app/dist ./dist

RUN mkdir -p logs

EXPOSE 4000

CMD ["node", "dist/index.js"]
