from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    hmac_secret_key: str = "ironclad-dev-secret-change-in-production-9f8e7d"
    approval_token_ttl_seconds: int = 900
    max_auto_refund_inr: float = 500.0
    allowed_egress_domains: set[str] = {"company.com"}
    database_url: str = "sqlite:///./ironclad_audit.db"
    cors_origins: list[str] = ["http://localhost:3000"]

settings = Settings()