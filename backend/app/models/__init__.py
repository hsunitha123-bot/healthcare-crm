"""
Healthcare CRM - Models
"""
from .sales_rep import SalesRep
from .hcp import HCP
from .interaction import Interaction
from .interaction_product import InteractionProduct
from .interaction_entity import InteractionEntity
from .audit_log import AuditLog
from .product import Product
from .follow_up import FollowUp
from .ai_conversation import AIConversation

__all__ = [
    "SalesRep",
    "HCP",
    "Interaction",
    "InteractionProduct",
    "InteractionEntity",
    "AuditLog",
    "Product",
    "FollowUp",
    "AIConversation",
]
