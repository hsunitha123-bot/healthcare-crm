"""
Healthcare CRM - Configuration
"""
import os
from typing import Optional
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    database_url: str = "mysql+pymysql://crm_user:crm_password@localhost:3306/healthcare_crm"
    secret_key: str = "change-me-in-production-use-a-real-secret-key-min-32-chars"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 1440
    groq_api_key: str = ""
    primary_model: str = "gemma2-9b-it"
    fallback_model: str = "llama-3.3-70b-versatile"
    groq_timeout: int = 60
    groq_max_retries: int = 3
    environment: str = "development"
    cors_origins: str = "http://localhost:3000,http://localhost:5173"
    demo_mode: bool = False

    @property
    def cors_origins_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


settings = Settings()
