FROM node:24-slim AS frontend-build
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
# Rewrites are baked in at build time; both processes share one container.
ENV API_ORIGIN=http://127.0.0.1:8000
RUN npm run build

FROM node:24-slim
RUN apt-get update \
    && apt-get install -y --no-install-recommends python3 python3-venv tini \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app

COPY backend/pyproject.toml backend/
RUN python3 -m venv /opt/venv \
    && /opt/venv/bin/pip install --no-cache-dir \
       "fastapi==0.167.0" "uvicorn[standard]==0.56.0" "pydantic==2.14.4" \
       "pydantic-settings==2.16.4" "pyyaml==6.0.4" "sqlalchemy==2.1.10" "alembic==1.20.1" \
       "psycopg[binary]==3.3.11"

COPY backend/app backend/app
COPY backend/alembic backend/alembic
COPY backend/alembic.ini backend/
COPY content content
COPY --from=frontend-build /app/frontend frontend
COPY deploy/start.sh /app/start.sh

ENV ARCADE_CONTENT_DIR=/app/content \
    ARCADE_DATABASE_URL=sqlite:////data/arcade.db \
    ARCADE_COOKIE_SECURE=true \
    NODE_ENV=production \
    NODE_OPTIONS=--max-old-space-size=256 \
    NEXT_TELEMETRY_DISABLED=1
VOLUME /data
EXPOSE 3000
ENTRYPOINT ["tini", "--"]
CMD ["sh", "/app/start.sh"]
