from typing import List, Optional

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime configuration, read from environment variables or ``backend/.env``.

    Secrets deliberately have no default: the application refuses to start
    without them instead of silently running with a publicly known value.
    """

    PROJECT_NAME: str = "AI Content Automation & Multi-Platform Publishing System"
    API_V1_STR: str = "/api/v1"
    CORS_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://localhost:5174",
        "http://localhost:3000",
    ]

    # Database
    DATABASE_URL: str

    # JWT authentication
    JWT_SECRET_KEY: str = Field(min_length=32)
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440  # 24 hours

    # Failed logins allowed per email and client address within the window
    LOGIN_MAX_FAILURES: int = 5
    LOGIN_WINDOW_SECONDS: int = 900

    # n8n
    N8N_WEBHOOK_URL_PUBLISH: str = "http://localhost:5678/webhook/publish"
    # Shared secret n8n sends in the X-Webhook-Secret header. While it is unset,
    # the endpoints meant for n8n reject every request.
    N8N_SHARED_SECRET: Optional[str] = None

    # Optional: used only when the `openai` package is installed
    OPENAI_API_KEY: Optional[str] = None

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )


settings = Settings()
