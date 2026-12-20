from enum import Enum
from typing import Any, Dict, Optional
from pydantic import BaseModel, ConfigDict, Field


class Verdict(str, Enum):
    ALLOW = "ALLOW"
    DENY = "DENY"
    PENDING_HUMAN_APPROVAL = "PENDING_HUMAN_APPROVAL"


class UserContext(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    tenant_id: str = Field(..., min_length=1, max_length=64)
    user_id: Optional[str] = Field(default=None, max_length=64)


class AuthorizeRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    org_id: str = Field(..., min_length=1, max_length=64)
    agent_id: str = Field(..., min_length=1, max_length=64)
    user_context: UserContext
    tool_name: str = Field(..., min_length=1, max_length=64)
    tool_args: Dict[str, Any]


class AuthorizeResponse(BaseModel):
    verdict: Verdict
    reason_code: str
    detail: str
    approval_token: Optional[str] = None
    latency_ms: float