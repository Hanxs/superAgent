# 超级探员 Dockerfile（Fastify API）
FROM node:20-alpine

WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci --omit=dev || npm install --omit=dev

COPY src ./src
# 案件数据与静态资源（图片/配音）由 compose.api.yml 挂载覆盖，这里只保底代码包
COPY data/cases ./data/cases

ENV PORT=3001
EXPOSE 3001
CMD ["node", "src/server.js"]
