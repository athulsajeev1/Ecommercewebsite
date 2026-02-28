from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from ..database import get_db
from ..models.user import User
from ..models.review import Review
from ..schemas.review import ReviewCreate, ReviewResponse
from ..auth.dependencies import get_current_user

router = APIRouter(prefix="/reviews", tags=["Reviews"])

@router.post("/", response_model=ReviewResponse)
async def create_review(
    review_in: ReviewCreate, 
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Check if user already reviewed this service (simplified)
    db_review = Review(
        **review_in.model_dump(),
        user_id=current_user.id
    )
    db.add(db_review)
    await db.commit()
    await db.refresh(db_review)
    return db_review

@router.get("/service/{service_id}", response_model=list[ReviewResponse])
async def list_service_reviews(service_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Review).filter(Review.service_id == service_id))
    return result.scalars().all()
