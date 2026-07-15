"""
Chat Service
"""
from typing import Optional, Dict, Any
from uuid import uuid4
from app.services.ai.langgraph_agent import LangGraphAgent
from app.models.sales_rep import SalesRep
from sqlalchemy.orm import Session
from app.schemas.chat import ChatResponse


class ChatService:
    def __init__(self, db: Session):
        self.db = db
        self.agent = LangGraphAgent()

    async def process_message(self, request, current_user: SalesRep) -> ChatResponse:
        session_id = request.session_id or str(uuid4())
        result = await self.agent.process_message(
            message=request.message,
            rep_id=current_user.id,
            session_id=session_id,
            context=request.context or {},
            db=self.db,
        )
        return ChatResponse(**result)
