"""
Interaction Schemas
"""
from pydantic import BaseModel, Field, validator, field_validator
from datetime import datetime, date
from typing import Optional, List
from enum import Enum
from uuid import uuid4

from .interaction_product import InteractionProductsCreate, InteractionProductsResponse
from .interaction_entity import InteractionEntityResponse


class InteractionType(str, Enum):
    IN_PERSON = "in_person"
    PHONE_CALL = "phone_call"
    VIDEO_CALL = "video_call"
    EMAIL = "email"
    CONFERENCE = "conference"
    OTHER = "other"


class SentimentType(str, Enum):
    VERY_POSITIVE = "very_positive"
    POSITIVE = "positive"
    NEUTRAL = "neutral"
    NEGATIVE = "negative"
    VERY_NEGATIVE = "very_negative"


def interaction_id():
    return str(uuid4())


class InteractionBase(BaseModel):
    hcp_id: str
    rep_id: str
    interaction_type: InteractionType
    visit_date: date
    duration: int = Field(..., gt=0, description="Duration in minutes")
    raw_notes: str = Field(..., min_length=10)
    products: Optional[List[InteractionProductsCreate]] = []
    next_action: Optional[str] = None
    follow_up_date: Optional[date] = None

    @field_validator("duration")
    @classmethod
    def validate_duration(cls, v):
        if v <= 0:
            raise ValueError("Duration must be greater than 0")
        if v > 480:
            raise ValueError("Duration cannot exceed 8 hours (480 minutes)")
        return v

    @field_validator("raw_notes")
    @classmethod
    def validate_raw_notes(cls, v):
        if len(v.strip()) < 10:
            raise ValueError("Notes must be at least 10 characters")
        return v.strip()


class InteractionCreate(InteractionBase):
    pass


class InteractionUpdate(BaseModel):
    interaction_type: Optional[InteractionType] = None
    visit_date: Optional[date] = None
    duration: Optional[int] = Field(None, gt=0, le=480)
    raw_notes: Optional[str] = Field(None, min_length=10)
    products: Optional[List[InteractionProductsCreate]] = None
    next_action: Optional[str] = None
    follow_up_date: Optional[date] = None

    @field_validator("raw_notes")
    @classmethod
    def validate_raw_notes(cls, v):
        if v is not None and len(v.strip()) < 10:
            raise ValueError("Notes must be at least 10 characters")
        return v.strip() if v else v


class InteractionResponse(InteractionBase):
    id: str
    ai_summary: Optional[str] = None
    sentiment: Optional[SentimentType] = None
    created_at: datetime
    updated_at: datetime
    products: List[InteractionProductsResponse] = []
    entities: List[InteractionEntityResponse] = []

    class Config:
        from_attributes = True


class InteractionListResponse(BaseModel):
    items: List[InteractionResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class StructuredInteraction(BaseModel):
    """Output from AI processing"""
    interaction_type: str
    visit_date: str
    duration: int
    hcp_name: Optional[str] = None
    hospital: Optional[str] = None
    city: Optional[str] = None
    products: List[dict] = []
    competitors: List[str] = []
    objections: List[str] = []
    sentiment: str = "neutral"
    next_action: Optional[str] = None
    follow_up_date: Optional[str] = None
    summary: str = ""
    raw_notes: str = ""
