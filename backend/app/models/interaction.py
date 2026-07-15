"""
Interaction Model
"""
from sqlalchemy import Column, String, DateTime, Date, Integer, Text, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
from app.core.database import Base


class Interaction(Base):
    __tablename__ = "interaction"

    id = Column(String(36), primary_key=True, index=True)
    hcp_id = Column(String(36), ForeignKey("hcp.id", ondelete="RESTRICT"), nullable=False, index=True)
    rep_id = Column(String(36), ForeignKey("sales_rep.id", ondelete="CASCADE"), nullable=False, index=True)
    interaction_type = Column(String(50), nullable=False, index=True)
    visit_date = Column(Date, nullable=False, index=True)
    duration = Column(Integer, nullable=False)
    raw_notes = Column(Text, nullable=False)
    ai_summary = Column(Text)
    sentiment = Column(String(50))
    next_action = Column(Text)
    follow_up_date = Column(Date)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow, index=True)
    updated_at = Column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)

    hcp = relationship("HCP", back_populates="interactions")
    sales_rep = relationship("SalesRep", back_populates="interactions")
    products = relationship("InteractionProduct", back_populates="interaction", cascade="all, delete-orphan")
    entities = relationship("InteractionEntity", back_populates="interaction", cascade="all, delete-orphan")
    audit_logs = relationship("AuditLog", back_populates="interaction", cascade="all, delete-orphan")
