import asyncio
import json
import redis.asyncio as aioredis
from app.config import settings
from fastapi import WebSocket

active_connections: dict[str, list[WebSocket]] = {}

async def add_connection(user_id: str, websocket: WebSocket):
    if user_id not in active_connections:
        active_connections[user_id] = []
    active_connections[user_id].append(websocket)

async def remove_connection(user_id: str, websocket: WebSocket):
    if user_id in active_connections:
        active_connections[user_id] = [ws for ws in active_connections[user_id] if ws != websocket]
        if not active_connections[user_id]:
            del active_connections[user_id]

async def broadcast_to_user(user_id: str, message: dict):
    if user_id in active_connections:
        dead = []
        for ws in active_connections[user_id]:
            try:
                await ws.send_json(message)
            except Exception:
                dead.append(ws)
        for ws in dead:
            active_connections[user_id].remove(ws)
        if not active_connections[user_id]:
            del active_connections[user_id]

async def redis_subscriber():
    """Background task: subscribe to Redis pub/sub and forward events to WebSocket clients."""
    while True:
        try:
            # Use a dedicated connection for pub/sub
            r = aioredis.from_url(settings.REDIS_URL, decode_responses=True)
            pubsub = r.pubsub()
            await pubsub.psubscribe("user:*", "order:*")
            async for message in pubsub.listen():
                if message["type"] == "pmessage":
                    try:
                        channel = message["channel"]
                        data = json.loads(message["data"])
                        if channel.startswith("user:"):
                            user_id = channel.split(":", 1)[1]
                            await broadcast_to_user(user_id, data)
                    except Exception as e:
                        print(f"Redis message handling error: {e}")
        except asyncio.CancelledError:
            break
        except Exception as e:
            print(f"Redis subscriber error: {e}. Reconnecting in 5s...")
            await asyncio.sleep(5)
