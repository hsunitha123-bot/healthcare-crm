"""
Follow-ups API Endpoints
"""
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from typing import Optional, List
from uuid import uuid4
from datetime import date, datetime
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.sales_rep import SalesRep
from app.models.follow_up import FollowUp
from app.models.interaction import Interaction
from app.models.hcp import HCP
from app.schemas.follow_up import FollowUpCreate, FollowUpUpdate, FollowUpResponse
from app.core.exceptions import NotFoundException, ValidationException

router = APIRouter()


@router.get("", response_model=List[FollowUpResponse])
def list_follow_ups(
    status_filter: Optional[str] = Query(None, alias="status"),
    hcp_id: Optional[str] = None,
    from_date: Optional[date] = None,
    to_date: Optional[date] = None,
    current_user: SalesRep = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(FollowUp).filter(FollowUp.rep_id == current_user.id)
    if status_filter:
        query = query.filter(FollowUp.status == status_filter)
    if hcp_id:
        query = query.filter(FollowUp.hcp_id == hcp_id)
    if from_date:
        query = query.filter(FollowUp.due_date >= from_date)
    if to_date:
        query = query.filter(FollowUp.due_date <= to_date)
    return query.order_by(FollowUp.due_date.asc()).all()


@router.post("", response_model=FollowUpResponse, status_code=status.HTTP_201_CREATED)
def create_follow_up(
    follow_up_in: FollowUpCreate,
    current_user: SalesRep = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    interaction = db.query(Interaction).filter(Interaction.id == follow_up_in.interaction_id, Interaction.rep_id == current_user.id).first()
    if not interaction:
        raise NotFoundException("Interaction")
    hcp = db.query(HCP).filter(HCP.id == follow_up_in.hcp_id).first()
    if not hcp:
        raise NotFoundException("HCP")
    follow_up = FollowUp(
        id=str(uuid4()),
        interaction_id=follow_up_in.interaction_id,
        rep_id=current_user.id,
        hcp_id=follow_up_in.hcp_id,
        description=follow_up_in.description,
        due_date=follow_up_in.due_date,
        status=follow_up_in.status,
    )
    db.add(follow_up)
    db.commit()
    db.refresh(follow_up)
    return FollowUpResponse.model_validate(follow_up)


@router.put("/{follow_up_id}", response_model=FollowUpResponse)
def update_follow_up(
    follow_up_id: str,
    follow_up_in: FollowUpUpdate,
    current_user: SalesRep = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    follow_up = db.query(FollowUp).filter(FollowUp.id == follow_up_id, FollowUp.rep_id == current_user.id).first()
    if not follow_up:
        raise NotFoundException("FollowUp")
    update_data = follow_up_in.model_dump(exclude_unset=True)
    if "status" in update_data and update_data["status"] == "completed" and not follow_up.completed_at:
        follow_up.completed_at = datetime.utcnow()
    for field, value in update_data.items():
        setattr(follow_up, field, value)
    db.add(follow_up)
    db.commit()
    db.refresh(follow_up)
    return FollowUpResponse.model_validate(follow_up)


@router.delete("/{follow_up_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_follow_up(
    follow_up_id: str,
    current_user: SalesRep = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    follow_up = db.query(FollowUp).filter(FollowUp.id == follow_up_id, FollowUp.rep_id == current_user.id).first()
    if not follow_up:
        raise NotFoundException("FollowUp")
    db.delete(follow_up)
    db.commit()
    return None
