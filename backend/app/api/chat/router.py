"""
Chat API - LangGraph-powered conversational interface
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import Optional
from uuid import uuid4
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.sales_rep import SalesRep
from app.models.ai_conversation import AIConversation
from app.schemas.chat import ChatRequest, ChatResponse
from app.services.ai.langgraph_agent import LangGraphAgent
from app.core.exceptions import AuthenticationException

router = APIRouter()


@router.post("", response_model=ChatResponse)
async def chat(
    chat_request: ChatRequest,
    current_user: SalesRep = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        agent = LangGraphAgent()
        result = await agent.process_message(
            message=chat_request.message,
            rep_id=current_user.id,
            session_id=chat_request.session_id,
            context=chat_request.context,
            db=db,
        )

        if chat_request.session_id:
            conversation = AIConversation(
                id=str(uuid4()),
                session_id=chat_request.session_id,
                rep_id=current_user.id,
                role="user",
                content=chat_request.message,
            )
            db.add(conversation)
            assistant_message = result.get("message", "")
            if assistant_message:
                assistant_conversation = AIConversation(
                    id=str(uuid4()),
                    session_id=chat_request.session_id,
                    rep_id=current_user.id,
                    role="assistant",
                    content=assistant_message,
                )
                db.add(assistant_conversation)
            db.commit()

        return ChatResponse(
            message=result.get("message", ""),
            session_id=result.get("session_id", chat_request.session_id),
            structured_data=result.get("structured_data"),
            action_required=result.get("action_required", False),
            suggested_actions=result.get("suggested_actions", []),
        )
    except AuthenticationException:
        raise
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"Chat processing failed: {str(e)}")
