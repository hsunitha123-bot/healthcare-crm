"""
Chat Routes
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.schemas.chat import ChatRequest, ChatResponse
from app.services.ai.chat_service import ChatService
from app.core.database import get_db
from app.models.sales_rep import SalesRep
from app.core.security import get_current_user

router = APIRouter(prefix="/chat", tags=["AI Chat"])


@router.post("", response_model=ChatResponse)
async def chat(request: ChatRequest, current_user: SalesRep = Depends(get_current_user), db: Session = Depends(get_db)):
    try:
        service = ChatService(db)
        response = await service.process_message(request, current_user)
        return response
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Chat processing failed: {e!s}")
