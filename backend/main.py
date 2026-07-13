from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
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

app = FastAPI(title="Kiama-Secure API", version="1.0.0")

# CORS configuration
# In production, set this to your frontend URLs (e.g., https://ticketing-q5nf.vercel.app)
CORS_ORIGINS = [
    origin.strip() for origin in os.getenv(
        "CORS_ORIGINS", 
        "http://localhost:5173,http://localhost:5174,https://ticketing-q5nf.vercel.app,https://ticketing-frontend.vercel.app"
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
    uvicorn.run("main:app", host=host, port=port, reload=True)
