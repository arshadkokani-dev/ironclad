import uuid
from datetime import datetime, timedelta, timezone
from sqlalchemy import Column, DateTime, Float, ForeignKey, Index, JSON, String
from app.db.database import Base

def utc_now() -> datetime:
    return datetime.now(timezone.utc)

def default_expiry() -> datetime:
    # WHY: Grants new organizations a 30-day active subscription window upon signup
    return datetime.now(timezone.utc) + timedelta(days=30)

class Organization(Base):
    __tablename__ = "orgs"
    id = Column(String(64), primary_key=True)
    name = Column(String(128), nullable=False)
    # WHY: Unique gateway API key issued to paying organizations (rotatable if leaked)
    api_key = Column(String(96), nullable=False, default=lambda: f"ic_live_{uuid.uuid4().hex}")
    # WHY: Tracks B2B subscription tier for quota enforcement and billing display
    plan_tier = Column(String(32), nullable=False, default="PRO_ENTERPRISE")
    # WHY: Enforces automatic 402 cutoff when an organization's billing cycle expires
    plan_expires_at = Column(DateTime(timezone=True), nullable=False, default=default_expiry)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

class PolicyConfig(Base):
    __tablename__ = "policies"
    id = Column(String(64), primary_key=True, default=lambda: f"pol_{uuid.uuid4().hex[:12]}")
    org_id = Column(String(64), ForeignKey("orgs.id"), nullable=False, unique=True, index=True)
    max_auto_refund_inr = Column(Float, default=500.0, nullable=False)
    allowed_domains = Column(JSON, default=lambda: ["company.com"], nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

class ActionAuditLog(Base):
    __tablename__ = "action_audit_logs"
    id = Column(String(64), primary_key=True, default=lambda: f"log_{uuid.uuid4().hex[:12]}")
    org_id = Column(String(64), nullable=False, index=True)
    agent_id = Column(String(64), nullable=False, index=True)
    tenant_id = Column(String(64), nullable=False, index=True)
    tool_name = Column(String(64), nullable=False)
    redacted_args = Column(JSON, nullable=False)
    verdict = Column(String(32), nullable=False, index=True)
    reason_code = Column(String(64), nullable=False)
    detail = Column(String(512), nullable=False)
    latency_ms = Column(Float, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    __table_args__ = (Index("ix_audit_org_created", "org_id", "created_at"),)

class ApprovalTokenRecord(Base):
    __tablename__ = "approval_tokens"
    id = Column(String(64), primary_key=True, default=lambda: f"apr_{uuid.uuid4().hex[:12]}")
    org_id = Column(String(64), nullable=False, index=True)
    tenant_id = Column(String(64), nullable=False)
    agent_id = Column(String(64), nullable=False)
    tool_name = Column(String(64), nullable=False)
    redacted_args = Column(JSON, nullable=False)
    token_signature = Column(String(128), nullable=False, unique=True, index=True)
    status = Column(String(24), default="PENDING", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    decided_at = Column(DateTime(timezone=True), nullable=True)