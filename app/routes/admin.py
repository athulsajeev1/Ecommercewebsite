from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import func
from ..database import get_db
from ..models.user import User, UserRole
from ..models.booking import Booking
from ..auth.dependencies import RoleChecker

router = APIRouter(prefix="/admin", tags=["Admin"])

@router.get("/stats")
async def get_platform_stats(db: AsyncSession = Depends(get_db), current_user: User = Depends(RoleChecker([UserRole.ADMIN]))):
    user_count = await db.execute(select(func.count(User.id)))
    booking_count = await db.execute(select(func.count(Booking.id)))
    revenue = await db.execute(select(func.sum(Booking.total_price)))
    
    return {
        "total_users": user_count.scalar(),
        "total_bookings": booking_count.scalar(),
        "total_revenue": revenue.scalar() or 0
    }

@router.get("/users")
async def list_all_users(db: AsyncSession = Depends(get_db), current_user: User = Depends(RoleChecker([UserRole.ADMIN]))):
    result = await db.execute(select(User))
    return result.scalars().all()
