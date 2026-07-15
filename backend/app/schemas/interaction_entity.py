"""
Interaction Entity Schemas
"""
from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional
from uuid import uuid4


class InteractionEntityResponse(BaseModel):
    id: str
    interaction_id: str
    entity_type: str
    entity_value: str
    confidence: float
    created_at: str

    class Config:
        from_attributes = True
