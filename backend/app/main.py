"""CIVIC ATLAS FastAPI application entry point."""

import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.analytics import dashboard_router, gis_router
from app.api.data import data_router
from app.api.health import router as health_router
from app.api.operations import assessment_router, audit_router
from app.api.properties import router as properties_router
from app.database.session import SessionLocal, init_db
from app.services.seed_data import seed_member2_dataset


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    with SessionLocal() as db:
        seed_member2_dataset(db)
    yield


app = FastAPI(
    title="CIVIC ATLAS — Municipal Property Tax GIS API",
    version="1.0.0",
    description=(
        "Backend API for CIVIC ATLAS Municipal Property Tax GIS Assessment & Audit Tool, "
        "powered live by Member 2's preprocess_data -> calculate_tax -> detect_discrepancies engine."
    ),
    lifespan=lifespan,
)

raw_origins = os.getenv("CIVIC_ATLAS_CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173")
allowed_origins = [origin.strip() for origin in raw_origins.split(",") if origin.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)


@app.exception_handler(HTTPException)
async def structured_http_exception_handler(_request: Request, exc: HTTPException) -> JSONResponse:
    if isinstance(exc.detail, dict) and "code" in exc.detail and "message" in exc.detail:
        payload = {"error": exc.detail}
    else:
        payload = {"error": {"code": f"HTTP_{exc.status_code}", "message": str(exc.detail)}}
    return JSONResponse(status_code=exc.status_code, content=payload)


app.include_router(health_router, prefix="/api")
app.include_router(properties_router, prefix="/api")
app.include_router(dashboard_router, prefix="/api")
app.include_router(gis_router, prefix="/api")
app.include_router(data_router, prefix="/api")
app.include_router(assessment_router, prefix="/api")
app.include_router(audit_router, prefix="/api")
