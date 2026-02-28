from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from ..database import get_db
from ..models.user import User, UserRole
from ..models.booking import Booking
from ..models.service import Service
from ..auth.dependencies import RoleChecker

router = APIRouter(prefix="/provider", tags=["Provider"])

@router.get("/bookings")
async def list_provider_bookings(db: AsyncSession = Depends(get_db), current_user: User = Depends(RoleChecker([UserRole.PROVIDER]))):
    # Join Booking with Service to filter by provider_id
    query = select(Booking).join(Service).filter(Service.provider_id == current_user.id)
    result = await db.execute(query)
    return result.scalars().all()
