"""
InteractionProduct Model
"""
from sqlalchemy import Column, String, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
from app.core.database import Base


class InteractionProduct(Base):
    __tablename__ = "interaction_products"

    id = Column(String(36), primary_key=True, index=True)
    interaction_id = Column(String(36), ForeignKey("interaction.id", ondelete="CASCADE"), nullable=False, index=True)
    product_name = Column(String(255), nullable=False)
    discussion_type = Column(String(100), nullable=False)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)

    interaction = relationship("Interaction", back_populates="products")
