"""
Healthcare CRM - Backend Core
"""
from .database import engine, Base, get_db
from .security import create_access_token, get_password_hash, verify_password, get_current_user
from .exceptions import (HTTPException, CRMException, NotFoundException, ValidationException,
                         AuthenticationException, AuthorizationException, DatabaseException, AIException)
from .config import settings

__all__ = [
    "engine",
    "Base",
    "get_db",
    "create_access_token",
    "get_password_hash",
    "verify_password",
    "get_current_user",
    "HTTPException",
    "CRMException",
    "NotFoundException",
    "ValidationException",
    "AuthenticationException",
    "AuthorizationException",
    "DatabaseException",
    "AIException",
    "settings",
]
