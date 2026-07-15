"""
Sales Representative Schemas
"""
from pydantic import BaseModel, EmailStr, Field
from datetime import datetime
from typing import Optional
from uuid import uuid4


def sales_rep_id():
    return str(uuid4())


class SalesRepBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    email: EmailStr = Field(..., max_length=255)
    territory: str = Field(..., min_length=1, max_length=255)


class SalesRepCreate(SalesRepBase):
    password: str = Field(..., min_length=6, max_length=100)


class SalesRepLogin(BaseModel):
    email: EmailStr
    password: str


class SalesRepUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    email: Optional[EmailStr] = Field(None, max_length=255)
    territory: Optional[str] = Field(None, min_length=1, max_length=255)


class SalesRepResponse(SalesRepBase):
    id: str
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


class SalesRepToken(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: SalesRepResponse
