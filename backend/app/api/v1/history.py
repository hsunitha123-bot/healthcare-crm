"""
History API Endpoints
"""
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session
from typing import Optional
from datetime import date
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.sales_rep import SalesRep
from app.models.interaction import Interaction
from app.models.hcp import HCP
from app.models.follow_up import FollowUp
from app.models.audit_log import AuditLog

router = APIRouter()


@router.get("")
def get_history(
    hcp_id: Optional[str] = None,
    interaction_type: Optional[str] = None,
    from_date: Optional[date] = None,
    to_date: Optional[date] = None,
    search: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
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
        query = query.filter(Interaction.raw_notes.ilike(f"%{search}%") | Interaction.ai_summary.ilike(f"%{search}%"))

    total = query.count()
    total_pages = max(1, (total + page_size - 1) // page_size)
    items = query.order_by(Interaction.created_at.desc()).offset((page - 1) * page_size).limit(page_size).all()

    results = []
    for interaction in items:
        hcp = db.query(HCP).filter(HCP.id == interaction.hcp_id).first()
        results.append({
            "id": interaction.id,
            "hcp_id": interaction.hcp_id,
            "hcp_name": f"{hcp.first_name} {hcp.last_name}" if hcp else "Unknown",
            "hospital": hcp.hospital if hcp else "Unknown",
            "interaction_type": interaction.interaction_type,
            "visit_date": interaction.visit_date.isoformat(),
            "duration": interaction.duration,
            "sentiment": interaction.sentiment,
            "ai_summary": interaction.ai_summary,
            "next_action": interaction.next_action,
            "follow_up_date": interaction.follow_up_date.isoformat() if interaction.follow_up_date else None,
            "created_at": interaction.created_at.isoformat(),
        })

    follow_ups = db.query(FollowUp).filter(FollowUp.rep_id == current_user.id, FollowUp.status == "pending").order_by(FollowUp.due_date.asc()).limit(10).all()
    follow_up_results = [
        {
            "id": fu.id,
            "interaction_id": fu.interaction_id,
            "hcp_id": fu.hcp_id,
            "description": fu.description,
            "due_date": fu.due_date.isoformat(),
            "status": fu.status,
            "created_at": fu.created_at.isoformat(),
        }
        for fu in follow_ups
    ]

    return {
        "interactions": results,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
        "upcoming_follow_ups": follow_up_results,
    }
