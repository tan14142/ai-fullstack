FROM node:24-alpine3.23

RUN corepack enable && corepack prepare yarn@stable --activate

WORKDIR /app

COPY package.json yarn.lock .yarnrc.yml ./
COPY frontend ./frontend

RUN yarn workspaces focus frontend

WORKDIR /app/frontend

ARG FRONTEND_PORT=5173
EXPOSE ${FRONTEND_PORT}

CMD ["sh", "-c", "yarn dev"]
