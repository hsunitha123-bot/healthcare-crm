"""
InteractionEntity Model
"""
from sqlalchemy import Column, String, Float, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
from app.core.database import Base


class InteractionEntity(Base):
    __tablename__ = "interaction_entities"

    id = Column(String(36), primary_key=True, index=True)
    interaction_id = Column(String(36), ForeignKey("interaction.id", ondelete="CASCADE"), nullable=False, index=True)
    entity_type = Column(String(100), nullable=False, index=True)
    entity_value = Column(String(500), nullable=False)
    confidence = Column(Float, nullable=False, default=0.0)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)

    interaction = relationship("Interaction", back_populates="entities")
