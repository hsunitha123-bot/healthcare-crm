"""
Interaction Endpoints
"""
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from typing import Optional
from datetime import date, datetime
from uuid import uuid4
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.sales_rep import SalesRep
from app.models.interaction import Interaction
from app.models.interaction_product import InteractionProduct
from app.models.interaction_entity import InteractionEntity
from app.models.audit_log import AuditLog
from app.schemas.interaction import InteractionCreate, InteractionUpdate, InteractionResponse, InteractionListResponse
from app.core.exceptions import NotFoundException, ValidationException

router = APIRouter()


def _serialize_interaction(interaction: Interaction) -> dict:
    return {
        "id": interaction.id,
        "hcp_id": interaction.hcp_id,
        "rep_id": interaction.rep_id,
        "interaction_type": interaction.interaction_type,
        "visit_date": interaction.visit_date.isoformat(),
        "duration": interaction.duration,
        "raw_notes": interaction.raw_notes,
        "ai_summary": interaction.ai_summary,
        "sentiment": interaction.sentiment,
        "next_action": interaction.next_action,
        "follow_up_date": interaction.follow_up_date.isoformat() if interaction.follow_up_date else None,
        "created_at": interaction.created_at.isoformat(),
        "updated_at": interaction.updated_at.isoformat(),
        "products": [
            {
                "id": p.id,
                "interaction_id": p.interaction_id,
                "product_name": p.product_name,
                "discussion_type": p.discussion_type,
                "created_at": p.created_at.isoformat(),
            }
            for p in interaction.products
        ],
        "entities": [
            {
                "id": e.id,
                "interaction_id": e.interaction_id,
                "entity_type": e.entity_type,
                "entity_value": e.entity_value,
                "confidence": e.confidence,
                "created_at": e.created_at.isoformat(),
            }
            for e in interaction.entities
        ],
    }


@router.post("", response_model=InteractionResponse, status_code=status.HTTP_201_CREATED)
def create_interaction(interaction_in: InteractionCreate, current_user: SalesRep = Depends(get_current_user), db: Session = Depends(get_db)):
    interaction = Interaction(
        id=str(uuid4()),
        hcp_id=interaction_in.hcp_id,
        rep_id=current_user.id,
        interaction_type=interaction_in.interaction_type.value,
        visit_date=interaction_in.visit_date,
        duration=interaction_in.duration,
        raw_notes=interaction_in.raw_notes,
    )
    for p in interaction_in.products:
        product = InteractionProduct(id=str(uuid4()), interaction_id=interaction.id, product_name=p.product_name, discussion_type=p.discussion_type)
        interaction.products.append(product)
    if interaction_in.next_action:
        interaction.next_action = interaction_in.next_action
    if interaction_in.follow_up_date:
        interaction.follow_up_date = interaction_in.follow_up_date
    db.add(interaction)
    db.commit()
    db.refresh(interaction)
    return InteractionResponse(**_serialize_interaction(interaction))


@router.get("", response_model=InteractionListResponse)
def list_interactions(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    hcp_id: Optional[str] = None,
    rep_id: Optional[str] = None,
    interaction_type: Optional[str] = None,
    from_date: Optional[date] = None,
    to_date: Optional[date] = None,
    search: Optional[str] = None,
    current_user: SalesRep = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(Interaction).filter(Interaction.rep_id == current_user.id)
    if hcp_id:
        query = query.filter(Interaction.hcp_id == hcp_id)
    if interaction_type:
        query = query.filter(Interaction.interaction_type == interaction_type)
    if from_date:
        query = query.filter(Interaction.visit_date >= from_date)
    if to_date:
        query = query.filter(Interaction.visit_date <= to_date)
    if search:
        query = query.filter(Interaction.raw_notes.ilike(f"%{search}%"))
    total = query.count()
    total_pages = max(1, (total + page_size - 1) // page_size)
    items = query.order_by(Interaction.created_at.desc()).offset((page - 1) * page_size).limit(page_size).all()
    return InteractionListResponse(items=[InteractionResponse(**_serialize_interaction(i)) for i in items], total=total, page=page, page_size=page_size, total_pages=total_pages)


@router.get("/{interaction_id}", response_model=InteractionResponse)
def get_interaction(interaction_id: str, current_user: SalesRep = Depends(get_current_user), db: Session = Depends(get_db)):
    interaction = db.query(Interaction).filter(Interaction.id == interaction_id, Interaction.rep_id == current_user.id).first()
    if not interaction:
        raise NotFoundException("Interaction")
    return InteractionResponse(**_serialize_interaction(interaction))


@router.put("/{interaction_id}", response_model=InteractionResponse)
def update_interaction(interaction_id: str, interaction_in: InteractionUpdate, current_user: SalesRep = Depends(get_current_user), db: Session = Depends(get_db)):
    interaction = db.query(Interaction).filter(Interaction.id == interaction_id, Interaction.rep_id == current_user.id).first()
    if not interaction:
        raise NotFoundException("Interaction")
    old_values = _serialize_interaction(interaction)
    update_data = interaction_in.model_dump(exclude_unset=True)
    if "interaction_type" in update_data:
        interaction.interaction_type = update_data["interaction_type"].value
    if "visit_date" in update_data:
        interaction.visit_date = update_data["visit_date"]
    if "duration" in update_data:
        interaction.duration = update_data["duration"]
    if "raw_notes" in update_data:
        interaction.raw_notes = update_data["raw_notes"]
    if "next_action" in update_data:
        interaction.next_action = update_data["next_action"]
    if "follow_up_date" in update_data:
        interaction.follow_up_date = update_data["follow_up_date"]
    if "products" in update_data:
        db.query(InteractionProduct).filter(InteractionProduct.interaction_id == interaction.id).delete()
        for p in update_data["products"]:
            product = InteractionProduct(id=str(uuid4()), interaction_id=interaction.id, product_name=p.product_name, discussion_type=p.discussion_type)
            interaction.products.append(product)
    db.add(interaction)
    db.commit()
    db.refresh(interaction)
    new_values = _serialize_interaction(interaction)
    audit = AuditLog(id=str(uuid4()), interaction_id=interaction.id, action="update", old_value=old_values, new_value=new_values, user=current_user.email)
    db.add(audit)
    db.commit()
    return InteractionResponse(**_serialize_interaction(interaction))


@router.delete("/{interaction_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_interaction(interaction_id: str, current_user: SalesRep = Depends(get_current_user), db: Session = Depends(get_db)):
    interaction = db.query(Interaction).filter(Interaction.id == interaction_id, Interaction.rep_id == current_user.id).first()
    if not interaction:
        raise NotFoundException("Interaction")
    audit = AuditLog(id=str(uuid4()), interaction_id=interaction.id, action="delete", old_value=_serialize_interaction(interaction), new_value=None, user=current_user.email)
    db.add(audit)
    db.delete(interaction)
    db.commit()
    return None
