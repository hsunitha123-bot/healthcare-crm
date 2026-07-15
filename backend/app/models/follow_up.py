"""
Follow-up Model
"""
from sqlalchemy import Column, String, DateTime, Date, Text
from sqlalchemy.orm import relationship
from datetime import datetime
from app.core.database import Base


class FollowUp(Base):
    __tablename__ = "follow_ups"

    id = Column(String(36), primary_key=True, index=True)
    interaction_id = Column(String(36), nullable=False, index=True)
    rep_id = Column(String(36), nullable=False, index=True)
    hcp_id = Column(String(36), nullable=False, index=True)
    description = Column(Text, nullable=False)
    due_date = Column(Date, nullable=False, index=True)
    status = Column(String(20), nullable=False, default="pending", index=True)
    completed_at = Column(DateTime)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow, index=True)
    updated_at = Column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)
