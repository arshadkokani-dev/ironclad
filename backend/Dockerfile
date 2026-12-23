# Stage 1: Build dependencies in an isolated builder image
FROM python:3.11-slim AS builder

WORKDIR /build
COPY requirements.txt .
RUN pip wheel --no-cache-dir --no-deps --wheel-dir /build/wheels -r requirements.txt

# Stage 2: Hardened minimal runtime image
FROM python:3.11-slim

# Create a dedicated non-root system user and group (Zero-Trust container hardening)
RUN groupadd --system appgroup && useradd --system --gid appgroup --create-home appuser

WORKDIR /app

# Install pre-built wheels without leaving build tools in the final image
COPY --from=builder /build/wheels /wheels
RUN pip install --no-cache-dir /wheels/* && rm -rf /wheels

# Copy application source and assign ownership to appuser
COPY --chown=appuser:appgroup ./app ./app

# Drop root privileges permanently before starting the server
USER appuser

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD python -c "import urllib.request; urllib.request.urlopen('http://localhost:8000/health')" || exit 1

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]