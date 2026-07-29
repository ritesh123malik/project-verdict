# Multi-stage build for minimal attack surface and fast cold-start performance

# Stage 1: Dependency builder stage
FROM node:22-alpine AS builder

# Install build dependencies & python tools into clean wheels
RUN apk add --no-cache python3 py3-pip && \
    python3 -m venv /opt/venv && \
    /opt/venv/bin/pip install --no-cache-dir \
      pytest \
      pytest-json-report \
      pytest-cov \
      flake8 \
      flake8-json

# Stage 2: Final minimal production runtime image
FROM node:22-alpine AS runtime

# Copy pre-built Python virtualenv from builder stage
COPY --from=builder /opt/venv /opt/venv

# Install minimal python runtime without build toolchain
RUN apk add --no-cache python3 && \
    addgroup -S sandboxgroup && \
    adduser -S sandboxuser -G sandboxgroup && \
    mkdir -p /sandbox/workspace && \
    chown -R sandboxuser:sandboxgroup /sandbox

# Add virtualenv to PATH for sandboxuser
ENV PATH="/opt/venv/bin:$PATH"

WORKDIR /sandbox

# Drop root privileges immediately
USER sandboxuser

CMD ["sh"]
