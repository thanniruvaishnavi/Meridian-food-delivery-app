from datetime import datetime, timedelta
from jose import jwt, JWTError
import bcrypt
from app.config import settings
from app.schemas.user import TokenData
from uuid import UUID
from app.models.user import UserRole

# Use bcrypt directly — passlib[bcrypt] is incompatible with bcrypt 4.x
# (passlib looks for bcrypt.__about__ which no longer exists)

def get_password_hash(password: str) -> str:
    password_bytes = password.encode("utf-8")
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password_bytes, salt).decode("utf-8")

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return bcrypt.checkpw(
        plain_password.encode("utf-8"),
        hashed_password.encode("utf-8")
    )

def create_access_token(data: dict, expires_delta: timedelta | None = None) -> str:
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
    return encoded_jwt

def verify_token(token: str) -> TokenData:
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        user_id_str: str = payload.get("sub")
        role_str: str = payload.get("role")
        if user_id_str is None or role_str is None:
            raise JWTError("Invalid payload")
        return TokenData(user_id=UUID(user_id_str), role=UserRole(role_str))
    except JWTError:
        raise ValueError("Invalid token")
