"""
Follow-up Schemas
"""
from pydantic import BaseModel
from datetime import datetime, date
from typing import Optional


class FollowUpBase(BaseModel):
    interaction_id: str
    hcp_id: str
    description: str
    due_date: date
    status: str = "pending"


class FollowUpCreate(FollowUpBase):
    pass


class FollowUpUpdate(BaseModel):
    description: Optional[str] = None
    due_date: Optional[date] = None
    status: Optional[str] = None
    completed_at: Optional[datetime] = None


class FollowUpResponse(FollowUpBase):
    id: str
    rep_id: str
    completed_at: Optional[str] = None
    created_at: str
    updated_at: str

    class Config:
        from_attributes = True
