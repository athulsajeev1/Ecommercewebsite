from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from ..database import get_db
from ..models.user import User, UserRole
from ..models.service import Service
from ..schemas.service import ServiceCreate, ServiceResponse
from ..auth.dependencies import get_current_user, RoleChecker

router = APIRouter(prefix="/services", tags=["Services"])

@router.post("/", response_model=ServiceResponse)
async def create_service(
    service_in: ServiceCreate, 
    db: AsyncSession = Depends(get_db), 
    current_user: User = Depends(RoleChecker([UserRole.PROVIDER]))
):
    db_service = Service(**service_in.model_dump(), provider_id=current_user.id)
    db.add(db_service)
    await db.commit()
    await db.refresh(db_service)
    return db_service

@router.get("/", response_model=list[ServiceResponse])
async def list_services(q: str = None, skip: int = 0, limit: int = 100, db: AsyncSession = Depends(get_db)):
    query = select(Service)
    if q:
        query = query.where(
            (Service.name.ilike(f"%{q}%")) | (Service.category.ilike(f"%{q}%"))
        )
    result = await db.execute(query.offset(skip).limit(limit))
    return result.scalars().all()

@router.get("/{service_id}", response_model=ServiceResponse)
async def get_service(service_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Service).filter(Service.id == service_id))
    service = result.scalars().first()
    if not service:
        raise HTTPException(status_code=404, detail="Service not found")
    return service
