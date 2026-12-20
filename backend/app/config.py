from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # Secret key used to sign human-approval tokens (overridden via .env in production)
    hmac_secret_key: str = "ironclad-dev-secret-change-in-production-9f8e7d"
    approval_token_ttl_seconds: int = 900  # 15 minutes
    max_auto_refund_inr: float = 500.0
    allowed_egress_domains: set[str] = {"company.com"}


settings = Settings()