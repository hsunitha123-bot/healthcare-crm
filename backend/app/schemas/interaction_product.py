"""
Interaction Product Schemas
"""
from pydantic import BaseModel, Field
from typing import Optional
from uuid import uuid4


class InteractionProductsBase(BaseModel):
    product_name: str = Field(..., min_length=1, max_length=255)
    discussion_type: str = Field(..., min_length=1, max_length=100)


class InteractionProductsCreate(InteractionProductsBase):
    pass


class InteractionProductsResponse(InteractionProductsBase):
    id: str
    interaction_id: str
    created_at: str

    class Config:
        from_attributes = True
