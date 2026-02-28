import enum
from sqlalchemy import Column, String, Integer, Enum, Boolean
from sqlalchemy.orm import relationship
from ..database import Base

class UserRole(str, enum.Enum):
    USER = "user"
    PROVIDER = "provider"
    ADMIN = "admin"

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    role = Column(Enum(UserRole), default=UserRole.USER)
    is_active = Column(Boolean, default=True)

    bookings = relationship("Booking", back_populates="user")
    services = relationship("Service", back_populates="provider")
    reviews = relationship("Review", back_populates="user")
