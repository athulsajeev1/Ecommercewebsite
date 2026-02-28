from pydantic import BaseModel
from datetime import datetime
from typing import Optional
from ..models.booking import BookingStatus

class BookingBase(BaseModel):
    service_id: int
    start_time: datetime

class BookingCreate(BookingBase):
    pass

class BookingResponse(BookingBase):
    id: int
    user_id: int
    end_time: datetime
    status: BookingStatus
    total_price: float
    payment_status: str

    class Config:
        from_attributes = True

class BookingUpdate(BaseModel):
    status: Optional[BookingStatus] = None
    payment_status: Optional[str] = None
