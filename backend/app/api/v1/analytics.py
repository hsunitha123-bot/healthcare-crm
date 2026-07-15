"""
Analytics Endpoints
"""
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session
from datetime import date, datetime, timedelta
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.sales_rep import SalesRep
from app.models.interaction import Interaction
from app.models.hcp import HCP
from sqlalchemy import func, extract
from typing import Optional

router = APIRouter()


@router.get("/dashboard")
def get_dashboard_analytics(current_user: SalesRep = Depends(get_current_user), db: Session = Depends(get_db)):
    today = date.today()
    week_start = today - timedelta(days=today.weekday())
    month_start = today.replace(day=1)

    total_interactions = db.query(func.count(Interaction.id)).filter(Interaction.rep_id == current_user.id).scalar() or 0
    total_hcps = db.query(func.count(func.distinct(Interaction.hcp_id))).filter(Interaction.rep_id == current_user.id).scalar() or 0

    today_count = db.query(func.count(Interaction.id)).filter(Interaction.rep_id == current_user.id, Interaction.visit_date == today).scalar() or 0
    week_count = db.query(func.count(Interaction.id)).filter(Interaction.rep_id == current_user.id, Interaction.visit_date >= week_start).scalar() or 0
    month_count = db.query(func.count(Interaction.id)).filter(Interaction.rep_id == current_user.id, Interaction.visit_date >= month_start).scalar() or 0

    recent_interactions = (
        db.query(Interaction).filter(Interaction.rep_id == current_user.id).order_by(Interaction.created_at.desc()).limit(5).all()
    )

    return {
        "summary": {
            "total_interactions": total_interactions,
            "total_hcps": total_hcps,
            "today_count": today_count,
            "week_count": week_count,
            "month_count": month_count,
        },
        "recent_interactions": [
            {
                "id": i.id,
                "hcp_id": i.hcp_id,
                "interaction_type": i.interaction_type,
                "visit_date": i.visit_date.isoformat(),
                "sentiment": i.sentiment,
                "ai_summary": i.ai_summary,
                "created_at": i.created_at.isoformat(),
            }
            for i in recent_interactions
        ],
    }


@router.get("/interactions/trends")
def get_interaction_trends(days: int = 30, current_user: SalesRep = Depends(get_current_user), db: Session = Depends(get_db)):
    start_date = date.today() - timedelta(days=days)
    results = (
        db.query(Interaction.visit_date, func.count(Interaction.id))
        .filter(Interaction.rep_id == current_user.id, Interaction.visit_date >= start_date)
        .group_by(Interaction.visit_date)
        .order_by(Interaction.visit_date)
        .all()
    )
    return {"trends": [{"date": r[0].isoformat(), "count": r[1]} for r in results]}


@router.get("/sentiment/distribution")
def get_sentiment_distribution(current_user: SalesRep = Depends(get_current_user), db: Session = Depends(get_db)):
    results = (
        db.query(Interaction.sentiment, func.count(Interaction.id))
        .filter(Interaction.rep_id == current_user.id, Interaction.sentiment.isnot(None))
        .group_by(Interaction.sentiment)
        .all()
    )
    return {"distribution": [{"sentiment": r[0], "count": r[1]} for r in results]}


@router.get("/hcp/top")
def get_top_hcps(limit: int = 10, current_user: SalesRep = Depends(get_current_user), db: Session = Depends(get_db)):
    results = (
        db.query(Interaction.hcp_id, func.count(Interaction.id).label("count"), func.max(Interaction.visit_date).label("last_visit"))
        .filter(Interaction.rep_id == current_user.id)
        .group_by(Interaction.hcp_id)
        .order_by(func.count(Interaction.id).desc())
        .limit(limit)
        .all()
    )
    hcp_data = []
    for hcp_id, count, last_visit in results:
        hcp = db.query(HCP).filter(HCP.id == hcp_id).first()
        if hcp:
            hcp_data.append({"hcp_id": hcp.id, "name": f"{hcp.first_name} {hcp.last_name}", "hospital": hcp.hospital, "interaction_count": count, "last_visit": last_visit.isoformat() if last_visit else None})
    return {"top_hcps": hcp_data}


@router.get("/products/popular")
def get_popular_products(limit: int = 10, current_user: SalesRep = Depends(get_current_user), db: Session = Depends(get_db)):
    interaction_ids = [i.id for i in db.query(Interaction.id).filter(Interaction.rep_id == current_user.id).all()]
    if not interaction_ids:
        return {"products": []}
    results = (
        db.query(InteractionProduct.product_name, func.count(InteractionProduct.id).label("count"))
        .filter(InteractionProduct.interaction_id.in_(interaction_ids))
        .group_by(InteractionProduct.product_name)
        .order_by(func.count(InteractionProduct.id).desc())
        .limit(limit)
        .all()
    )
    return {"products": [{"product_name": r[0], "count": r[1]} for r in results]}
