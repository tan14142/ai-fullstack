FROM node:24-alpine3.23

# 1. Enable Corepack to use the Yarn version specified in package.json
RUN corepack enable && corepack prepare yarn@stable --activate

WORKDIR /app

COPY package.json yarn.lock .yarnrc.yml ./

COPY backend ./backend

RUN yarn workspaces focus backend

WORKDIR /app/backend

ARG BACKEND_PORT=3001
EXPOSE ${BACKEND_PORT}

CMD ["sh", "-c", "yarn db:migrate && yarn dev"]
