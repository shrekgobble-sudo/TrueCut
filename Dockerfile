FROM node:22-slim
RUN apt-get update && apt-get install -y ffmpeg ca-certificates
WORKDIR /app
COPY . .
RUN npm install --omit=dev
CMD ["node","server.js"]
