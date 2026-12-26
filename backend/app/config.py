from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    DATABASE_URL: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/meridian"
    REDIS_URL: str = "redis://localhost:6379"
    CHROMA_HOST: str = "localhost"
    CHROMA_PORT: int = 8001
    SECRET_KEY: str = "09d25e094faa6ca2556c818166b7a9563b93f7099f6f0f4caa6cf63b88e8d3e7"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440
    MISTRAL_API_KEY: str = "your-mistral-api-key"
    MISTRAL_MODEL: str = "mistral-tiny"
    MISTRAL_EMBED_MODEL: str = "mistral-embed"
    # Keep as plain str — pydantic-settings v2 tries to JSON-decode List[str] from env
    # which breaks when value is a plain URL like "http://localhost:3000"
    CORS_ORIGINS: str = "http://localhost:3000,http://localhost:5173"
    ENVIRONMENT: str = "development"

    @property
    def cors_origins_list(self) -> list[str]:
        """Parse CORS_ORIGINS from comma-separated string or JSON array."""
        v = self.CORS_ORIGINS.strip()
        if v.startswith("["):
            import json
            return json.loads(v)
        return [o.strip() for o in v.split(",") if o.strip()]

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

settings = Settings()
