"""
HCP Endpoints
"""
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from typing import Optional
from uuid import uuid4
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.sales_rep import SalesRep
from app.models.hcp import HCP
from app.schemas.hcp import HCPCreate, HCPUpdate, HCPResponse
from app.core.exceptions import NotFoundException, ValidationException

router = APIRouter()


@router.post("", response_model=HCPResponse, status_code=status.HTTP_201_CREATED)
def create_hcp(hcp_in: HCPCreate, current_user: SalesRep = Depends(get_current_user), db: Session = Depends(get_db)):
    existing = db.query(HCP).filter(HCP.email == hcp_in.email).first() if hcp_in.email else None
    if existing:
        raise ValidationException("HCP with this email already exists")
    hcp = HCP(id=str(uuid4()), **hcp_in.model_dump())
    db.add(hcp)
    db.commit()
    db.refresh(hcp)
    return HCPResponse.model_validate(hcp)


@router.get("", response_model=list[HCPResponse])
def list_hcp(
    search: Optional[str] = None,
    speciality: Optional[str] = None,
    city: Optional[str] = None,
    hospital: Optional[str] = None,
    current_user: SalesRep = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(HCP)
    if search:
        query = query.filter(HCP.first_name.ilike(f"%{search}%") | HCP.last_name.ilike(f"%{search}%") | HCP.hospital.ilike(f"%{search}%"))
    if speciality:
        query = query.filter(HCP.speciality == speciality)
    if city:
        query = query.filter(HCP.city == city)
    if hospital:
        query = query.filter(HCP.hospital == hospital)
    return query.order_by(HCP.last_name).all()


@router.get("/{hcp_id}", response_model=HCPResponse)
def get_hcp(hcp_id: str, current_user: SalesRep = Depends(get_current_user), db: Session = Depends(get_db)):
    hcp = db.query(HCP).filter(HCP.id == hcp_id).first()
    if not hcp:
        raise NotFoundException("HCP")
    return HCPResponse.model_validate(hcp)


@router.put("/{hcp_id}", response_model=HCPResponse)
def update_hcp(hcp_id: str, hcp_in: HCPUpdate, current_user: SalesRep = Depends(get_current_user), db: Session = Depends(get_db)):
    hcp = db.query(HCP).filter(HCP.id == hcp_id).first()
    if not hcp:
        raise NotFoundException("HCP")
    update_data = hcp_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(hcp, field, value)
    db.add(hcp)
    db.commit()
    db.refresh(hcp)
    return HCPResponse.model_validate(hcp)


@router.delete("/{hcp_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_hcp(hcp_id: str, current_user: SalesRep = Depends(get_current_user), db: Session = Depends(get_db)):
    hcp = db.query(HCP).filter(HCP.id == hcp_id).first()
    if not hcp:
        raise NotFoundException("HCP")
    db.delete(hcp)
    db.commit()
    return None
