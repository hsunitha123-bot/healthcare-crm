"""
Healthcare CRM - API
"""
from fastapi import APIRouter
from app.api.v1 import auth, interactions, hcp, analytics, products, follow_ups, history

api_router = APIRouter()
api_router.include_router(auth.router, prefix="/auth", tags=["Authentication"])
api_router.include_router(interactions.router, prefix="/interactions", tags=["Interactions"])
api_router.include_router(hcp.router, prefix="/hcp", tags=["HCP"])
api_router.include_router(analytics.router, prefix="/analytics", tags=["Analytics"])
api_router.include_router(products.router, prefix="/products", tags=["Products"])
api_router.include_router(follow_ups.router, prefix="/follow-ups", tags=["Follow-ups"])
api_router.include_router(history.router, prefix="/history", tags=["History"])
