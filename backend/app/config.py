from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    hmac_secret_key: str = "ironclad-dev-secret-change-in-production-9f8e7d"
    approval_token_ttl_seconds: int = 900
    max_auto_refund_inr: float = 500.0
    allowed_egress_domains: set[str] = {"company.com"}
    # Uses PostgreSQL when DATABASE_URL is set (e.g., postgresql://user:pass@localhost:5432/ironclad)
    # Defaults to local SQLite file so pytest & local runs work out of the box with zero friction
    database_url: str = "sqlite:///./ironclad_audit.db"

settings = Settings()