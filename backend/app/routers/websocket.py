from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from app.services.event_processor import add_connection, remove_connection
from app.core.auth import verify_token

router = APIRouter()

@router.websocket("/ws/{token}")
async def websocket_endpoint(websocket: WebSocket, token: str):
    await websocket.accept()
    user_id = None
    try:
        token_data = verify_token(token)
        user_id = str(token_data.user_id)
        await add_connection(user_id, websocket)
        await websocket.send_json({"event": "connected", "user_id": user_id})
        
        while True:
            data = await websocket.receive_text()
            if data == "ping":
                await websocket.send_text("pong")
    except WebSocketDisconnect:
        if user_id:
            await remove_connection(user_id, websocket)
    except Exception:
        await websocket.close(code=1008)
