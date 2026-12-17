# Stage 1: Build optimized React + Vite production bundle
FROM node:24-slim AS frontend-builder

WORKDIR /build/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci

COPY frontend/ ./
RUN npm run build


# Stage 2: Single-origin FastAPI runtime serving /api and frontend/dist
FROM python:3.14-slim AS runtime

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    CIVIC_ATLAS_ENV=production \
    CIVIC_ATLAS_SERVE_FRONTEND=true \
    CIVIC_ATLAS_FRONTEND_DIST_DIR=/app/frontend/dist \
    CIVIC_ATLAS_DATABASE_URL=sqlite:////data/civic_atlas.db \
    CIVIC_ATLAS_ENGINE_VERSION=member2-v2.0

RUN groupadd --system civicatlas && useradd --system --gid civicatlas --create-home civicatlas

WORKDIR /app
COPY backend/requirements.txt ./backend/requirements.txt
RUN pip install --no-cache-dir --prefer-binary -r backend/requirements.txt

COPY backend/ ./backend/
COPY member2_integration/final_reference/raw_properties.csv ./member2_integration/final_reference/raw_properties.csv
COPY member2_integration/extracted/processed_properties.csv ./member2_integration/extracted/processed_properties.csv
COPY --from=frontend-builder /build/frontend/dist ./frontend/dist

RUN mkdir -p /data && chown -R civicatlas:civicatlas /app /data

USER civicatlas
WORKDIR /app/backend

VOLUME ["/data"]
EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/api/health', timeout=3)"

# Single worker avoids SQLite write-lock contention; trust forwarded headers only via $FORWARDED_ALLOW_IPS (defaults to 127.0.0.1,::1).
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "1", "--proxy-headers"]
