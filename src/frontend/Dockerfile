FROM node:22-slim

WORKDIR /app

COPY package*.json ./
RUN npm install

# The source code is mounted as a volume by docker compose (see docker-compose.yml)
COPY . .

CMD ["npm", "run", "dev"]
