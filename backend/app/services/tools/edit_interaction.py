"""
Edit Interaction Tool
"""
from sqlalchemy.orm import Session
from uuid import uuid4
from typing import Optional, Dict, Any
from app.models.interaction import Interaction
from app.models.interaction_product import InteractionProduct
from app.models.audit_log import AuditLog
from app.services.ai.groq_service import GroqService
from app.services.ai.prompts import get_edit_prompt


class EditInteractionTool:
    def __init__(self, db: Session):
        self.db = db
        self.groq = GroqService()

    def execute(self, interaction_id: str, edit_request: str, current_data: Dict[str, Any], user: str) -> Dict[str, Any]:
        interaction = self.db.query(Interaction).filter(Interaction.id == interaction_id).first()
        if not interaction:
            raise ValueError(f"Interaction {interaction_id} not found")
        prompt = get_edit_prompt(current_data, edit_request)
        try:
            changes = self.groq.generate_json([{"role": "user", "content": prompt}], temperature=0.1)
        except Exception as e:
            raise ValueError(f"Failed to process edit request: {e}")
        if not changes or not isinstance(changes, dict) or len(changes) == 0:
            return {"message": "No changes detected or needed", "interaction_id": interaction_id}
        old_values = {}
        for field, value in changes.items():
            if hasattr(interaction, field):
                old_values[field] = getattr(interaction, field)
                setattr(interaction, field, value)
        self.db.add(interaction)
        self.db.commit()
        self.db.refresh(interaction)
        audit = AuditLog(id=str(uuid4()), interaction_id=interaction.id, action="edit", old_value=old_values, new_value=changes, user=user)
        self.db.add(audit)
        self.db.commit()
        return {"message": "Interaction updated successfully", "interaction_id": interaction.id, "updated_fields": list(changes.keys())}
