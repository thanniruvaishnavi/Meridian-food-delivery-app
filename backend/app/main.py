from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import asyncio

from app.config import settings
from app.database import init_db
from app.services.redis_client import get_redis
from app.services.rag_service import rag_service
from app.services.event_processor import redis_subscriber
from app.routers import auth, restaurants, orders, delivery, support, admin, websocket

# Import all models so SQLAlchemy Base registers them before create_all
import app.models  # noqa: F401

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    await init_db()
    await rag_service.initialize()
    # Start Redis subscriber in background
    asyncio.create_task(redis_subscriber())
    yield
    # Shutdown

app = FastAPI(
    title="Meridian API",
    description="Distributed Real-Time Food Delivery Order Orchestration Platform with AI-Powered RAG Support",
    version="1.0.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api/auth", tags=["Authentication"])
app.include_router(restaurants.router, prefix="/api/restaurants", tags=["Restaurants"])
app.include_router(orders.router, prefix="/api/orders", tags=["Orders"])
app.include_router(delivery.router, prefix="/api/delivery", tags=["Delivery"])
app.include_router(support.router, prefix="/api/support", tags=["Support"])
app.include_router(admin.router, prefix="/api/admin", tags=["Admin"])
app.include_router(websocket.router, tags=["WebSocket"])

@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": "Meridian API"}
