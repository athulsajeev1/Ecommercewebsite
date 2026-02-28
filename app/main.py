from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from .database import engine, Base
from .routes import auth, services, bookings, admin, provider, reviews
from .utils.logging import setup_logging
from .utils.seed import seed_data
from .database import get_db

import logging

logger = logging.getLogger("booking_app")

# Ensure models are registered for table creation
from .models.user import User
from .models.service import Service
from .models.booking import Booking
from .models.review import Review

# Create tables (only for development/SQLite)
# In production, use Alembic migrations
async def create_tables():
    logger.info(f"Registered tables: {list(Base.metadata.tables.keys())}")
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    logger.info("Database tables created/verified.")

app = FastAPI(
    title="Online Service Booking System",
    description="A production-level FastAPI project for service booking and management.",
    version="1.0.0"
)

# Startup event to create tables
@app.on_event("startup")
async def on_startup():
    await create_tables()
    # Seed data
    from .database import SessionLocal
    async with SessionLocal() as session:
        await seed_data(session)

# Setup logging
setup_logging()

# Mount Static Files
app.mount("/static", StaticFiles(directory="static"), name="static")

# Include Routers
app.include_router(auth.router)
app.include_router(services.router)
app.include_router(bookings.router)
app.include_router(admin.router)
app.include_router(provider.router)
app.include_router(reviews.router)

@app.get("/")
async def root():
    return FileResponse("static/index.html")
