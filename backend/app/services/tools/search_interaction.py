"""
Search Interaction Tool
"""
from sqlalchemy.orm import Session
from typing import Optional, Dict, Any, List
from datetime import date
from app.models.interaction import Interaction
from app.models.hcp import HCP
from app.services.ai.groq_service import GroqService
from app.services.ai.prompts import SYSTEM_PROMPT


class SearchInteractionTool:
    def __init__(self, db: Session):
        self.db = db
        self.groq = GroqService()

    def execute(self, rep_id: str, query: Optional[str] = None, hcp_id: Optional[str] = None, from_date: Optional[date] = None, to_date: Optional[date] = None, limit: int = 20) -> Dict[str, Any]:
        q = self.db.query(Interaction).filter(Interaction.rep_id == rep_id)
        if hcp_id:
            q = q.filter(Interaction.hcp_id == hcp_id)
        if from_date:
            q = q.filter(Interaction.visit_date >= from_date)
        if to_date:
            q = q.filter(Interaction.visit_date <= to_date)
        if query:
            q = q.filter(Interaction.raw_notes.ilike(f"%{query}%") | Interaction.ai_summary.ilike(f"%{query}%"))
        interactions = q.order_by(Interaction.visit_date.desc()).limit(limit).all()
        results = []
        for interaction in interactions:
            hcp = self.db.query(HCP).filter(HCP.id == interaction.hcp_id).first()
            results.append({
                "id": interaction.id,
                "hcp_name": f"{hcp.first_name} {hcp.last_name}" if hcp else "Unknown",
                "hospital": hcp.hospital if hcp else "Unknown",
                "visit_date": interaction.visit_date.isoformat(),
                "interaction_type": interaction.interaction_type,
                "sentiment": interaction.sentiment,
                "ai_summary": interaction.ai_summary,
                "next_action": interaction.next_action,
                "follow_up_date": interaction.follow_up_date.isoformat() if interaction.follow_up_date else None,
            })
        timeline_summary = self._generate_timeline_summary(results) if results else "No interactions found."
        return {"interactions": results, "count": len(results), "timeline_summary": timeline_summary}

    def _generate_timeline_summary(self, interactions: List[Dict[str, Any]]) -> str:
        if not interactions:
            return "No interactions found."
        hcps = {}
        for i in interactions:
            hcp = i.get("hcp_name", "Unknown")
            hcps.setdefault(hcp, []).append(i)
        parts = []
        for hcp_name, hcp_interactions in hcps.items():
            latest = hcp_interactions[0]
            sentiment = latest.get("sentiment", "neutral") or "neutral"
            date_str = latest.get("visit_date", "unknown date")
            parts.append(f"{hcp_name} (last: {date_str}, sentiment: {sentiment})")
        return f"Found {len(interactions)} interactions across {len(hcps)} HCPs. " + "; ".join(parts)
