from pydantic import BaseModel
from typing import Optional

class ServiceBase(BaseModel):
    name: str
    category: str
    price: float
    duration: int
    description: Optional[str] = None

class ServiceCreate(ServiceBase):
    pass

class ServiceResponse(ServiceBase):
    id: int
    provider_id: int

    class Config:
        from_attributes = True
