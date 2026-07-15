"""
Chat Schemas
"""
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime
from uuid import uuid4


class ChatMessage(BaseModel):
    role: str = Field(..., pattern="^(user|assistant|system)$")
    content: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=5000)
    session_id: Optional[str] = None
    context: Optional[Dict[str, Any]] = None
    rep_id: str


class ChatResponse(BaseModel):
    message: str
    session_id: str
    state: Optional[str] = None
    structured_data: Optional[Dict[str, Any]] = None
    action_required: bool = False
    suggested_actions: List[str] = []
    created_at: datetime = Field(default_factory=datetime.utcnow)
