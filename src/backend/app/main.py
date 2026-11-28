"""Application entry point: creates the FastAPI app and registers the routers."""

from fastapi import FastAPI

from app.api import health

app = FastAPI(title="Secret Santa")

app.include_router(health.router)
