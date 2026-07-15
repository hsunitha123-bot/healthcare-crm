"""
PostgreSQL Checkpointer for LangGraph memory persistence
"""
from typing import Optional
from sqlalchemy.orm import Session
from app.models.ai_conversation import AIConversation


class PostgresCheckpointer:
    """Stores LangGraph checkpoint data in PostgreSQL for persistence across restarts."""

    def __init__(self, db: Session):
        self.db = db

    def get(self, config: dict) -> Optional[dict]:
        thread_id = config.get("configurable", {}).get("thread_id")
        if not thread_id:
            return None
        conversation = (
            self.db.query(AIConversation)
            .filter(AIConversation.session_id == thread_id)
            .order_by(AIConversation.created_at.asc())
            .all()
        )
        if not conversation:
            return None
        return {
            "channel_values": {
                "messages": [
                    {"role": c.role, "content": c.content}
                    for c in conversation
                ]
            }
        }

    def put(self, config: dict, checkpoint: dict) -> None:
        pass  # Persistence handled via AIConversation inserts in the chat endpoint
