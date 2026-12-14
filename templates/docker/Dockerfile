FROM node:20-alpine

WORKDIR /app

COPY package*.json ./

# No lockfile is generated, so install (not ci); --omit=dev is the
# npm 9+ replacement for the removed --only production flag
RUN npm install --omit=dev --no-audit --no-fund

COPY . .

ENV NODE_ENV=production

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "require('http').get('http://127.0.0.1:' + (process.env.PORT || 3000) + '/health', function (res) { process.exit(res.statusCode === 200 ? 0 : 1); }).on('error', function () { process.exit(1); });"

CMD ["node", "./bin/www"]
