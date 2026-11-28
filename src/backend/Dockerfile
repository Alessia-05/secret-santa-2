FROM python:3.12-slim

# uv: Python package and project manager
COPY --from=ghcr.io/astral-sh/uv:0.9.30 /uv /usr/local/bin/uv

WORKDIR /code

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    # The virtual environment lives outside /code, so the volume mounted by
    # docker compose does not hide it
    UV_PROJECT_ENVIRONMENT=/opt/venv \
    PATH="/opt/venv/bin:$PATH"

# Install the dependencies exactly as pinned in uv.lock (including the dev group)
COPY pyproject.toml uv.lock ./
RUN uv sync --frozen

# The source code is mounted as a volume by docker compose (see docker-compose.yml)
COPY . .

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--reload"]
