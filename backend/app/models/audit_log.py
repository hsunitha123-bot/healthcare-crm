"""
AuditLog Model
"""
from sqlalchemy import Column, String, DateTime, JSON, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
from app.core.database import Base


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(String(36), primary_key=True, index=True)
    interaction_id = Column(String(36), ForeignKey("interaction.id", ondelete="CASCADE"), nullable=False, index=True)
    action = Column(String(100), nullable=False)
    old_value = Column(JSON)
    new_value = Column(JSON)
    user = Column(String(255), nullable=False)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow, index=True)

    interaction = relationship("Interaction", back_populates="audit_logs")
