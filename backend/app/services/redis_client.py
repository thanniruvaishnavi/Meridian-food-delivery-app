import redis.asyncio as aioredis
import json
from datetime import datetime
from app.config import settings

_redis: aioredis.Redis | None = None

async def get_redis() -> aioredis.Redis:
    global _redis
    if _redis is None:
        _redis = aioredis.from_url(settings.REDIS_URL, decode_responses=True)
    return _redis

async def publish_event(channel: str, event_type: str, data: dict):
    """Publish event to Redis channel"""
    r = await get_redis()

    def default_serializer(obj):
        if isinstance(obj, datetime):
            return obj.isoformat()
        return str(obj)

    payload = json.dumps(
        {"event": event_type, "data": data, "timestamp": datetime.utcnow().isoformat()},
        default=default_serializer
    )
    await r.publish(channel, payload)

async def set_cache(key: str, value: str, ttl: int = 300):
    r = await get_redis()
    await r.set(key, value, ex=ttl)

async def get_cache(key: str) -> str | None:
    r = await get_redis()
    return await r.get(key)

async def delete_cache(key: str):
    r = await get_redis()
    await r.delete(key)
