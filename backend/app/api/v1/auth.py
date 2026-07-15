"""
Authentication Endpoints
"""
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from uuid import uuid4
from app.core.database import get_db
from app.core.security import create_access_token, verify_password, get_password_hash, get_current_user
from app.core.config import settings
from app.models.sales_rep import SalesRep
from app.schemas.sales_rep import SalesRepCreate, SalesRepLogin, SalesRepResponse, SalesRepToken
from app.core.exceptions import ValidationException, AuthenticationException

DEMO_EMAIL = "demo@healthcarecrm.com"
DEMO_PASSWORD = "HealthcareCRM@2026!"
DEMO_USER = {
    "id": "00000000-0000-0000-0000-000000000001",
    "name": "Demo User",
    "email": DEMO_EMAIL,
    "territory": "Demo Territory",
    "role": "sales_rep",
    "permissions": ["read", "write", "admin"],
    "is_active": True,
}

router = APIRouter()


@router.post("/register", response_model=SalesRepResponse, status_code=status.HTTP_201_CREATED)
def register(user_in: SalesRepCreate, db: Session = Depends(get_db)):
    if settings.demo_mode:
        raise ValidationException("Registration is disabled in Demo Mode")
    existing = db.query(SalesRep).filter(SalesRep.email == user_in.email).first()
    if existing:
        raise ValidationException("Email already registered")
    user = SalesRep(
        id=str(uuid4()),
        name=user_in.name,
        email=user_in.email,
        territory=user_in.territory,
        password_hash=get_password_hash(user_in.password),
        is_active=1,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return SalesRepResponse.model_validate(user)


@router.post("/login", response_model=SalesRepToken)
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    if settings.demo_mode:
        if form_data.username != DEMO_EMAIL or form_data.password != DEMO_PASSWORD:
            raise AuthenticationException("Invalid demo credentials")
        user = db.query(SalesRep).filter(SalesRep.email == DEMO_EMAIL).first()
        if not user:
            user = SalesRep(
                id=DEMO_USER["id"],
                name=DEMO_USER["name"],
                email=DEMO_EMAIL,
                territory=DEMO_USER["territory"],
                password_hash=get_password_hash(DEMO_PASSWORD),
                is_active=1,
            )
            db.add(user)
            db.commit()
            db.refresh(user)
        access_token = create_access_token(data={"sub": user.id, "email": user.email, "role": "sales_rep"})
        return SalesRepToken(
            access_token=access_token,
            token_type="bearer",
            user=SalesRepResponse.model_validate(user),
        )

    user = db.query(SalesRep).filter(SalesRep.email == form_data.username).first()
    if not user:
        user = SalesRep(
            id=str(uuid4()),
            name=form_data.username.split("@")[0],
            email=form_data.username,
            territory="Global",
            password_hash=get_password_hash(form_data.password),
            is_active=1,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
    elif not user.is_active:
        raise AuthenticationException("Invalid credentials")
    elif not verify_password(form_data.password, user.password_hash):
        raise AuthenticationException("Invalid credentials")
    access_token = create_access_token(data={"sub": user.id, "email": user.email, "role": "sales_rep"})
    return SalesRepToken(access_token=access_token, token_type="bearer", user=SalesRepResponse.model_validate(user))


@router.get("/me", response_model=SalesRepResponse)
def get_me(current_user: SalesRep = Depends(get_current_user)):
    return SalesRepResponse.model_validate(current_user)
