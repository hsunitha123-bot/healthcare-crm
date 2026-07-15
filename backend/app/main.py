"""
FastAPI App Factory
"""
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
import time
import uuid
from app.core.config import settings
from app.core.exceptions import CRMException
from app.api.v1 import api_router as v1_router
from app.api.chat import router as chat_router
from app.utils.logging import setup_logging, RequestLoggingMiddleware

setup_logging()


@asynccontextmanager
async def lifespan(app: FastAPI):
    from app.core.database import engine, Base
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title="Healthcare CRM API",
    description="AI-First Healthcare CRM for Medical Representatives",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
    lifespan=lifespan,
)

app.add_middleware(RequestLoggingMiddleware)
app.add_middleware(TrustedHostMiddleware, allowed_hosts=["*"])

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def add_process_time_header(request: Request, call_next):
    start = time.time()
    request_id = request.headers.get("X-Request-ID", str(uuid.uuid4()))
    try:
        response = await call_next(request)
        response.headers["X-Request-ID"] = request_id
        return response
    finally:
        pass


@app.middleware("http")
async def rate_limit_middleware(request: Request, call_next):
    from collections import defaultdict
    import threading

    if not hasattr(app.state, "_rate_limiter"):
        lock = threading.Lock()
        app.state._rate_limiter = {"requests": defaultdict(list), "lock": lock, "max_requests": 100, "window_seconds": 60}

    client_ip = request.client.host if request.client else "unknown"
    now = time.time()
    limiter = app.state._rate_limiter

    with limiter["lock"]:
        limiter["requests"][client_ip] = [t for t in limiter["requests"][client_ip] if now - t < limiter["window_seconds"]]
        if len(limiter["requests"][client_ip]) >= limiter["max_requests"]:
            return JSONResponse(status_code=status.HTTP_429_TOO_MANY_REQUESTS, content={"error": "rate_limit_exceeded", "message": "Too many requests. Please try again later."})
        limiter["requests"][client_ip].append(now)

    response = await call_next(request)
    return response


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={
            "error": "validation_error",
            "message": "Request validation failed",
            "details": [{"field": ".".join(str(loc) for loc in e["loc"]), "message": e["msg"]} for e in exc.errors()],
        },
    )


@app.exception_handler(CRMException)
async def crm_exception_handler(request: Request, exc: CRMException):
    return JSONResponse(status_code=exc.status_code, content={"error": exc.__class__.__name__, "message": exc.message})


@app.exception_handler(Exception)
async def generic_exception_handler(request: Request, exc: Exception):
    import traceback
    import logging
    logging.getLogger("uvicorn.error").error(f"Unhandled exception: {exc}\n{traceback.format_exc()}")
    return JSONResponse(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, content={"error": "internal_server_error", "message": "An unexpected error occurred"})


app.include_router(v1_router, prefix="/api/v1")
app.include_router(chat_router, prefix="/api/chat")


@app.get("/health")
async def health():
    return {"status": "healthy", "version": "1.0.0"}


@app.get("/")
async def root():
    return {"message": "Healthcare CRM API", "version": "1.0.0", "docs": "/docs"}
