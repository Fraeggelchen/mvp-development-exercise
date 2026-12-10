# Learning variant: same package and source as core, different entry point.
FROM oven/bun:1.3.11
WORKDIR /app
COPY package.json ./
COPY src ./src
COPY public ./public
ENV NODE_ENV=production PORT=3000 DATABASE_PATH=/data/learning.sqlite
EXPOSE 3000
CMD ["bun", "src/server-learning.js"]
