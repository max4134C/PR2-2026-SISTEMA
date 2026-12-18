FROM node:24-alpine
WORKDIR /app
COPY src ./src
RUN mkdir /app/data && chown node:node /app/data
USER node
VOLUME ["/app/data"]
EXPOSE 3000
CMD ["node", "src/server.js"]
