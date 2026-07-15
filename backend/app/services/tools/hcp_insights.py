"""
HCP Insights Tool
"""
from sqlalchemy.orm import Session
from typing import Optional, Dict, Any, List
from app.models.interaction import Interaction
from app.models.hcp import HCP
from app.models.interaction_product import InteractionProduct
from app.services.ai.groq_service import GroqService
from app.services.ai.prompts import get_insight_prompt


class HCPInsightsTool:
    def __init__(self, db: Session):
        self.db = db
        self.groq = GroqService()

    def execute(self, hcp_id: str, rep_id: str) -> Dict[str, Any]:
        hcp = self.db.query(HCP).filter(HCP.id == hcp_id).first()
        if not hcp:
            raise ValueError(f"HCP {hcp_id} not found")
        interactions = self.db.query(Interaction).filter(Interaction.hcp_id == hcp_id, Interaction.rep_id == rep_id).order_by(Interaction.visit_date.desc()).all()
        hcp_profile = {
            "name": f"{hcp.first_name} {hcp.last_name}",
            "speciality": hcp.speciality,
            "hospital": hcp.hospital,
            "city": hcp.city,
            "email": hcp.email,
            "phone": hcp.phone,
            "total_interactions": len(interactions),
            "first_interaction": interactions[-1].visit_date.isoformat() if interactions else None,
            "last_interaction": interactions[0].visit_date.isoformat() if interactions else None,
        }
        history_parts = []
        for interaction in interactions:
            products = [p.product_name for p in interaction.products]
            history_parts.append(f"- {interaction.visit_date.isoformat()} ({interaction.interaction_type}): {interaction.ai_summary or interaction.raw_notes[:300]} | Sentiment: {interaction.sentiment or 'N/A'} | Products: {', '.join(products) if products else 'None'}")
        historical_context = "\n".join(history_parts) if history_parts else "No previous interactions."
        prompt = get_insight_prompt(hcp_profile, historical_context)
        try:
            insights = self.groq.generate_json([{"role": "user", "content": prompt}], temperature=0.3, max_tokens=3000)
        except Exception as e:
            raise ValueError(f"Failed to generate insights: {e}")
        insights.setdefault("doctor_profile", f"{hcp.first_name} {hcp.last_name} is a {hcp.speciality} at {hcp.hospital} in {hcp.city}.")
        insights.setdefault("preferred_products", [])
        insights.setdefault("sentiment_trend", "stable")
        insights.setdefault("interaction_frequency", "medium")
        insights.setdefault("recommendation_score", 5)
        insights.setdefault("key_insights", [])
        insights.setdefault("risk_factors", [])
        insights.setdefault("suggested_actions", [])
        return {"hcp": hcp_profile, "insights": insights, "interaction_count": len(interactions)}
