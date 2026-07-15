"""
HCP (Healthcare Professional) Model
"""
from sqlalchemy import Column, String, DateTime
from sqlalchemy.orm import relationship
from datetime import datetime
from app.core.database import Base


class HCP(Base):
    __tablename__ = "hcp"

    id = Column(String(36), primary_key=True, index=True)
    first_name = Column(String(255), nullable=False)
    last_name = Column(String(255), nullable=False)
    speciality = Column(String(255), nullable=False, index=True)
    hospital = Column(String(500), nullable=False, index=True)
    city = Column(String(255), nullable=False, index=True)
    email = Column(String(255))
    phone = Column(String(50))
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)
    updated_at = Column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)

    interactions = relationship("Interaction", back_populates="hcp", cascade="all, delete-orphan")
