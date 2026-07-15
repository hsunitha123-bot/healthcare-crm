"""
Log Interaction Tool
"""
from sqlalchemy.orm import Session
from uuid import uuid4
from datetime import datetime, date
from typing import Optional, List, Dict, Any
import json
from app.models.interaction import Interaction
from app.models.interaction_product import InteractionProduct
from app.models.interaction_entity import InteractionEntity
from app.models.audit_log import AuditLog
from app.models.hcp import HCP
from app.schemas.interaction import StructuredInteraction
from app.services.ai.groq_service import GroqService
from app.services.ai.prompts import get_interaction_extraction_prompt


class LogInteractionTool:
    def __init__(self, db: Session):
        self.db = db
        self.groq = GroqService()

    def execute(self, raw_notes: str, rep_id: str, extra_context: Optional[Dict[str, Any]] = None, session_id: Optional[str] = None) -> Dict[str, Any]:
        today_str = date.today().isoformat()
        conversation = raw_notes
        if extra_context:
            conversation += f"\nAdditional context: {json.dumps(extra_context)}"
        prompt = get_interaction_extraction_prompt(conversation, today_str)
        try:
            structured_data = self.groq.generate_json([{"role": "user", "content": prompt}], temperature=0.1)
        except Exception as e:
            raise ValueError(f"Failed to extract structured data: {e}")
        try:
            validated = StructuredInteraction(**structured_data)
        except Exception as e:
            raise ValueError(f"Invalid structured data: {e}")
        hcp = self._find_or_create_hcp(validated)
        interaction = self._create_interaction(validated, hcp, rep_id)
        self._create_entities(interaction.id, validated)
        audit = AuditLog(id=str(uuid4()), interaction_id=interaction.id, action="create", old_value=None, new_value={"raw_notes": interaction.raw_notes, "ai_summary": interaction.ai_summary}, user=rep_id)
        self.db.add(audit)
        self.db.commit()
        return {
            "interaction_id": interaction.id,
            "hcp_id": hcp.id,
            "hcp_name": data.hcp_name,
            "interaction_type": data.interaction_type,
            "summary": interaction.ai_summary,
            "sentiment": data.sentiment,
            "products": [p.get("product_name", p) if isinstance(p, dict) else p for p in data.products],
            "competitors": data.competitors or [],
            "objections": data.objections or [],
            "materials_shared": data.materials_shared or [],
            "next_action": data.next_action,
            "follow_up_date": data.follow_up_date,
            "visit_date": data.visit_date,
            "hospital": data.hospital,
            "medical_terms": data.medical_terms or [],
            "opportunity_signals": data.opportunity_signals or [],
            "missing_fields": data.missing_fields or [],
            "confidence_score": data.confidence_score or 0.8,
            "message": f"Successfully logged interaction with {hcp.first_name} {hcp.last_name}",
        }

    def _find_or_create_hcp(self, data: StructuredInteraction) -> HCP:
        if data.hcp_name:
            name_parts = data.hcp_name.strip().split(" ", 1)
            first = name_parts[0]
            last = name_parts[1] if len(name_parts) > 1 else ""
            if data.hospital:
                hcp = self.db.query(HCP).filter(HCP.first_name.ilike(first), HCP.last_name.ilike(last), HCP.hospital.ilike(data.hospital)).first()
            else:
                hcp = self.db.query(HCP).filter(HCP.first_name.ilike(first), HCP.last_name.ilike(last)).first()
            if hcp:
                return hcp
        hcp = HCP(id=str(uuid4()), first_name=data.hcp_name.split(" ")[0] if data.hcp_name else "Unknown", last_name=data.hcp_name.split(" ")[1] if data.hcp_name and " " in data.hcp_name else "", speciality="Not specified", hospital=data.hospital or "Not specified", city=data.city or "Not specified")
        self.db.add(hcp)
        self.db.commit()
        self.db.refresh(hcp)
        return hcp

    def _create_interaction(self, data: StructuredInteraction, hcp: HCP, rep_id: str) -> Interaction:
        visit_date = date.today()
        try:
            visit_date = date.fromisoformat(data.visit_date)
        except (ValueError, TypeError):
            pass
        interaction = Interaction(
            id=str(uuid4()),
            hcp_id=hcp.id,
            rep_id=rep_id,
            interaction_type=data.interaction_type,
            visit_date=visit_date,
            duration=data.duration,
            raw_notes=data.raw_notes,
            ai_summary=data.summary,
            sentiment=data.sentiment,
            next_action=data.next_action,
            follow_up_date=date.fromisoformat(data.follow_up_date) if data.follow_up_date else None,
        )
        self.db.add(interaction)
        for p in data.products:
            product_name = p.get("product_name", p) if isinstance(p, dict) else str(p)
            discussion_type = p.get("discussion_type", "discussed") if isinstance(p, dict) else "discussed"
            product = InteractionProduct(id=str(uuid4()), interaction_id=interaction.id, product_name=product_name, discussion_type=discussion_type)
            interaction.products.append(product)
        self.db.commit()
        self.db.refresh(interaction)
        return interaction

    def _create_entities(self, interaction_id: str, data: StructuredInteraction) -> None:
        entities = []
        for competitor in data.competitors:
            entities.append(InteractionEntity(id=str(uuid4()), interaction_id=interaction_id, entity_type="competitor", entity_value=competitor, confidence=0.9))
        for objection in data.objections:
            entities.append(InteractionEntity(id=str(uuid4()), interaction_id=interaction_id, entity_type="objection", entity_value=objection, confidence=0.85))
        for product in data.products:
            entities.append(InteractionEntity(id=str(uuid4()), interaction_id=interaction_id, entity_type="product", entity_value=product.get("product_name", ""), confidence=0.95))
        if data.hospital:
            entities.append(InteractionEntity(id=str(uuid4()), interaction_id=interaction_id, entity_type="hospital", entity_value=data.hospital, confidence=0.9))
        if data.hcp_name:
            entities.append(InteractionEntity(id=str(uuid4()), interaction_id=interaction_id, entity_type="hcp_name", entity_value=data.hcp_name, confidence=0.95))
        self.db.add_all(entities)
