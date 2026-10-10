from fastapi import FastAPI, Depends, HTTPException, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from starlette.middleware.base import BaseHTTPMiddleware
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from limiter import limiter
from database import engine, Base, get_db
from routers import auth, organizer, marketplace, tickets, agent, gate
import uvicorn

import os
from dotenv import load_dotenv

import logging

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

load_dotenv()
logger.info("Environment variables loaded.")

is_dev = os.getenv("ENVIRONMENT", "development").lower() not in ["production", "prod"]
enable_docs = os.getenv("ENABLE_DOCS", "true" if is_dev else "false").lower() == "true"

app = FastAPI(
    title="Kiama-Secure API", 
    version="1.0.0",
    docs_url="/docs" if enable_docs else None,
    redoc_url="/redoc" if enable_docs else None,
    openapi_url="/openapi.json" if enable_docs else None,
)

# Attach Rate Limiter to FastAPI state
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# Security Headers Middleware
class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        response: Response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["X-XSS-Protection"] = "1; mode=block"
        response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        return response

app.add_middleware(SecurityHeadersMiddleware)

# CORS configuration
# In production, set this to your frontend URLs (e.g., https://ticketing-q5nf.vercel.app)
CORS_ORIGINS = [
    origin.strip() for origin in os.getenv(
        "CORS_ORIGINS", 
        "http://localhost:5173,http://localhost:5174,http://localhost:5175,https://ticketing-q5nf.vercel.app,https://ticketing-frontend.vercel.app"
    ).split(",")
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
async def startup():
    logger.info("Starting up and creating tables...")
    try:
        # Create tables
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
            try:
                from sqlalchemy import text
                await conn.execute(text("ALTER TABLE tickets ADD COLUMN row_signature VARCHAR;"))
                logger.info("Added row_signature column to tickets table.")
            except Exception as ex:
                logger.info(f"row_signature column check: {str(ex)}")
        logger.info("Database tables verified/created.")
    except Exception as e:
        logger.error(f"Startup failed: {str(e)}")
        raise e

@app.get("/")
async def root():
    return {"message": "Welcome to Kiama-Secure Backend API", "status": "online"}

# Include Routers
app.include_router(auth.router, prefix="/api/auth", tags=["Authentication"])
app.include_router(organizer.router, prefix="/api/organizer", tags=["Organizer"])
app.include_router(marketplace.router, prefix="/api/marketplace", tags=["Marketplace"])
app.include_router(tickets.router, prefix="/api/tickets", tags=["Tickets"])
app.include_router(agent.router, prefix="/api/agent", tags=["Agent"])
app.include_router(gate.router, tags=["Gate / Scanner"])

if __name__ == "__main__":
    port = int(os.getenv("PORT", 8000))
    host = os.getenv("HOST", "0.0.0.0")
    is_dev = os.getenv("ENVIRONMENT", "development").lower() not in ["production", "prod"]
    uvicorn.run("main:app", host=host, port=port, reload=is_dev)
