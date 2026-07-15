"""
Audit Log Schemas
"""
from pydantic import BaseModel
from datetime import datetime
from typing import Optional
from uuid import uuid4


class AuditLogBase(BaseModel):
    interaction_id: str
    action: str
    old_value: Optional[dict] = None
    new_value: Optional[dict] = None
    user: str


class AuditLogCreate(AuditLogBase):
    pass


class AuditLogResponse(AuditLogBase):
    id: str
    created_at: str

    class Config:
        from_attributes = True
