FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production
COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund && npm cache clean --force
COPY signature.js handler.js server.js products.json ./
USER node
EXPOSE 8080
CMD ["node", "server.js"]
