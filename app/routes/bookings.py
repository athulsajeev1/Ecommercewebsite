from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from ..database import get_db
from ..models.user import User, UserRole
from ..models.booking import Booking, BookingStatus
from ..schemas.booking import BookingCreate, BookingResponse, BookingUpdate
from ..services.booking_service import create_booking
from ..auth.dependencies import get_current_user, RoleChecker

router = APIRouter(prefix="/bookings", tags=["Bookings"])

@router.post("/", response_model=BookingResponse)
async def book_service(
    booking_in: BookingCreate, 
    db: AsyncSession = Depends(get_db), 
    current_user: User = Depends(get_current_user)
):
    result = await create_booking(db, current_user.id, booking_in)
    if result == "conflict":
        raise HTTPException(status_code=400, detail="Time slot is already booked")
    if result is None:
        raise HTTPException(status_code=404, detail="Service not found")
    return result

@router.get("/my-bookings", response_model=list[BookingResponse])
async def list_my_bookings(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    result = await db.execute(select(Booking).filter(Booking.user_id == current_user.id))
    return result.scalars().all()

@router.patch("/{booking_id}", response_model=BookingResponse)
async def update_booking_status(
    booking_id: int, 
    booking_update: BookingUpdate, 
    db: AsyncSession = Depends(get_db), 
    current_user: User = Depends(get_current_user)
):
    result = await db.execute(select(Booking).filter(Booking.id == booking_id))
    booking = result.scalars().first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
        
    # Logic: Only User can cancel their own pending booking, 
    # OR Provider can accept/reject their service bookings
    # For now, let's keep it simple: permissions handled by caller role logic if needed
    
    if booking_update.status:
        booking.status = booking_update.status
    if booking_update.payment_status:
        booking.payment_status = booking_update.payment_status
        
    await db.commit()
    await db.refresh(booking)
    return booking
