from datetime import datetime, timedelta
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import and_, or_
from ..models.booking import Booking, BookingStatus
from ..models.service import Service
from ..schemas.booking import BookingCreate

async def check_booking_conflict(db: AsyncSession, service_id: int, start_time: datetime, end_time: datetime):
    # Logic: A conflict exists if another booking for the SAME SERVICE OR SAME PROVIDER overlaps
    # For simplicity, we check if the service is available. 
    # Real-world: Check if the PROVIDER of the service has any other booking at that time.
    
    # Get the provider of the service
    service_result = await db.execute(select(Service).filter(Service.id == service_id))
    service = service_result.scalars().first()
    if not service:
        return True # Treat as conflict if service doesn't exist
        
    provider_id = service.provider_id

    # Conflict query:
    # (ExistingStart < NewEnd) AND (ExistingEnd > NewStart)
    query = select(Booking).join(Service).filter(
        and_(
            Service.provider_id == provider_id,
            Booking.status != BookingStatus.CANCELLED,
            Booking.start_time < end_time,
            Booking.end_time > start_time
        )
    )
    
    result = await db.execute(query)
    conflict = result.scalars().first()
    return conflict is not None

async def create_booking(db: AsyncSession, user_id: int, booking_in: BookingCreate):
    # 1. Get service details
    result = await db.execute(select(Service).filter(Service.id == booking_in.service_id))
    service = result.scalars().first()
    if not service:
        return None
        
    # 2. Calculate end time
    end_time = booking_in.start_time + timedelta(minutes=service.duration)
    
    # 3. Check for conflicts
    if await check_booking_conflict(db, booking_in.service_id, booking_in.start_time, end_time):
        return "conflict"
        
    # 4. Create booking
    db_booking = Booking(
        user_id=user_id,
        service_id=booking_in.service_id,
        start_time=booking_in.start_time,
        end_time=end_time,
        total_price=service.price,
        status=BookingStatus.PENDING
    )
    db.add(db_booking)
    await db.commit()
    await db.refresh(db_booking)
    return db_booking
