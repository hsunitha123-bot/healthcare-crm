"""
Healthcare CRM - Pydantic Schemas
"""
from .sales_rep import *
from .hcp import *
from .interaction import *
from .audit_log import *
from .product import *
from .follow_up import *
from .chat import *

__all__ = [
    # SalesRep
    "SalesRepBase",
    "SalesRepCreate",
    "SalesRepLogin",
    "SalesRepResponse",
    "SalesRepUpdate",
    # HCP
    "HCPBase",
    "HCPCreate",
    "HCPUpdate",
    "HCPResponse",
    # Interaction
    "InteractionBase",
    "InteractionCreate",
    "InteractionUpdate",
    "InteractionResponse",
    "InteractionListResponse",
    "InteractionProducts",
    "InteractionProductsCreate",
    # InteractionEntity
    "InteractionEntityResponse",
    # AuditLog
    "AuditLogBase",
    "AuditLogCreate",
    "AuditLogResponse",
    # Product
    "ProductBase",
    "ProductCreate",
    "ProductUpdate",
    "ProductResponse",
    # FollowUp
    "FollowUpBase",
    "FollowUpCreate",
    "FollowUpUpdate",
    "FollowUpResponse",
    # Chat
    "ChatRequest",
    "ChatResponse",
    "ChatMessage",
    "StructuredInteraction",
]
