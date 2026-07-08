from typing import List

try:
    from pydantic_settings import BaseSettings, SettingsConfigDict

    class Settings(BaseSettings):
        PROJECT_NAME: str = "AI Content Automation & Multi-Platform Publishing System"
        API_V1_STR: str = "/api/v1"
        CORS_ORIGINS: List[str] = [
            "http://localhost:5173",
            "http://localhost:5174",
            "http://localhost:3000",
        ]

        # Database
        DATABASE_URL: str = "postgresql://postgres:postgres_secret_2024@localhost:5432/ai_content_db"

        # JWT Authentication
        JWT_SECRET_KEY: str = "super-secret-jwt-key-change-in-production-2024"
        JWT_ALGORITHM: str = "HS256"
        ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440  # 24 hours

        # n8n Webhooks
        N8N_WEBHOOK_URL_PUBLISH: str = "http://localhost:5678/webhook/publish"
        N8N_WEBHOOK_URL_STATUS: str = "http://localhost:5678/webhook/status"

        model_config = SettingsConfigDict(
            env_file=".env",
            env_file_encoding="utf-8",
            case_sensitive=True,
            extra="ignore",
        )

except ImportError:

    class Settings:
        PROJECT_NAME: str = "AI Content Automation & Multi-Platform Publishing System"
        API_V1_STR: str = "/api/v1"
        CORS_ORIGINS: List[str] = [
            "http://localhost:5173",
            "http://localhost:5174",
            "http://localhost:3000",
        ]
        DATABASE_URL: str = "postgresql://postgres:postgres_secret_2024@localhost:5432/ai_content_db"
        JWT_SECRET_KEY: str = "super-secret-jwt-key-change-in-production-2024"
        JWT_ALGORITHM: str = "HS256"
        ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440
        N8N_WEBHOOK_URL_PUBLISH: str = "http://localhost:5678/webhook/publish"
        N8N_WEBHOOK_URL_STATUS: str = "http://localhost:5678/webhook/status"


settings = Settings()
