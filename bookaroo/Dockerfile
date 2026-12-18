# Bookaroo as one web service: the server answers /api and also hands out the app's pages.

# 1. Build the Angular app.
FROM node:20-slim AS app
WORKDIR /build
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY angular.json tsconfig*.json tailwind.config.js postcss.config.js ./
COPY public ./public
COPY src ./src
RUN npx ng build --configuration production

# 2. Run the server, with the built app alongside it.
FROM python:3.11-slim
WORKDIR /app
RUN pip install --no-cache-dir poetry && poetry config virtualenvs.create false
COPY server/pyproject.toml server/poetry.lock ./
RUN poetry install --no-root --only main --no-interaction
COPY server/ ./
COPY --from=app /build/dist/bookaroo/browser ./static

ENV BOOKAROO_STATIC_DIR=/app/static
EXPOSE 8000

# Apply any database changes (only ever touches the bookaroo schema), then serve.
# The seed is NOT run here: it would wipe the bookaroo tables.
CMD ["sh", "-c", "alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000} --proxy-headers --forwarded-allow-ips='*'"]
