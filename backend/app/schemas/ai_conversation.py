"""
AI Conversation Schemas
"""
from pydantic import BaseModel
from datetime import datetime
from typing import Optional


class AIConversationBase(BaseModel):
    session_id: str
    rep_id: str
    role: str
    content: str


class AIConversationCreate(AIConversationBase):
    pass


class AIConversationResponse(AIConversationBase):
    id: str
    created_at: str

    class Config:
        from_attributes = True
