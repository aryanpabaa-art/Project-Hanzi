FROM node:22-bookworm-slim AS web
WORKDIR /site
ENV NEXT_TELEMETRY_DISABLED=1 HANZI_API=http://api:8000
COPY package.json ./
RUN npm install --no-audit --no-fund
COPY app app
COPY ui ui
COPY lib lib
COPY public public
COPY scripts scripts
COPY tsconfig.json next.config.mjs postcss.config.js tailwind.config.js ./
RUN npm run build && chown -R node:node .next
USER node
EXPOSE 3000
CMD ["npm","run","start"]

FROM python:3.13-slim AS api
WORKDIR /api
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY backend backend
USER 10001
EXPOSE 8000
CMD ["python","-m","uvicorn","backend.main:app","--host","0.0.0.0","--port","8000"]
