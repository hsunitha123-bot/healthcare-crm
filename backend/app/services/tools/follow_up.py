"""
Follow-Up Recommendation Tool
"""
from sqlalchemy.orm import Session
from typing import Optional, Dict, Any, List
from datetime import date, timedelta
from app.models.interaction import Interaction
from app.models.hcp import HCP
from app.services.ai.groq_service import GroqService
from app.services.ai.prompts import get_recommendation_prompt


class FollowUpRecommendationTool:
    def __init__(self, db: Session):
        self.db = db
        self.groq = GroqService()

    def execute(self, interaction_id: Optional[str] = None, hcp_id: Optional[str] = None, rep_id: str) -> Dict[str, Any]:
        current_interaction = None
        historical_context = ""
        if interaction_id:
            current_interaction = self.db.query(Interaction).filter(Interaction.id == interaction_id, Interaction.rep_id == rep_id).first()
        elif hcp_id:
            current_interaction = self.db.query(Interaction).filter(Interaction.hcp_id == hcp_id, Interaction.rep_id == rep_id).order_by(Interaction.visit_date.desc()).first()
        if not current_interaction:
            return {"message": "No interaction found for recommendations"}
        hcp = self.db.query(HCP).filter(HCP.id == current_interaction.hcp_id).first()
        past = self.db.query(Interaction).filter(Interaction.hcp_id == current_interaction.hcp_id, Interaction.rep_id == rep_id, Interaction.id != current_interaction.id).order_by(Interaction.visit_date.desc()).limit(5).all()
        historical_parts = []
        for p in past:
            historical_parts.append(f"- {p.visit_date.isoformat()}: {p.ai_summary or p.raw_notes[:200]} (sentiment: {p.sentiment or 'N/A'})")
        historical_context = "\n".join(historical_parts) if historical_parts else "No previous interactions."
        current_data = {
            "id": current_interaction.id,
            "hcp_name": f"{hcp.first_name} {hcp.last_name}" if hcp else "Unknown",
            "hospital": hcp.hospital if hcp else "Unknown",
            "interaction_type": current_interaction.interaction_type,
            "visit_date": current_interaction.visit_date.isoformat(),
            "sentiment": current_interaction.sentiment,
            "ai_summary": current_interaction.ai_summary,
            "next_action": current_interaction.next_action,
            "follow_up_date": current_interaction.follow_up_date.isoformat() if current_interaction.follow_up_date else None,
            "products": [{"name": p.product_name, "type": p.discussion_type} for p in current_interaction.products],
        }
        prompt = get_recommendation_prompt(current_data, historical_context)
        try:
            recommendations = self.groq.generate_json([{"role": "user", "content": prompt}], temperature=0.3)
        except Exception as e:
            raise ValueError(f"Failed to generate recommendations: {e}")
        if not current_interaction.follow_up_date:
            default_followup = date.today() + timedelta(days=14)
            recommendations.setdefault("next_meeting_suggestion", f"Schedule follow-up visit on {default_followup.isoformat()}")
            recommendations["suggested_follow_up_date"] = default_followup.isoformat()
        else:
            recommendations.setdefault("next_meeting_suggestion", f"Follow up on {current_interaction.follow_up_date.isoformat()}")
            recommendations["suggested_follow_up_date"] = current_interaction.follow_up_date.isoformat()
        return recommendations
