from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from ..models.user import User, UserRole
from ..models.service import Service
from ..auth.security import get_password_hash

async def seed_data(db: AsyncSession):
    # Ensure Admin and Provider exist
    result = await db.execute(select(User).filter(User.email == "admin@serviceflow.com"))
    admin = result.scalars().first()
    if not admin:
        admin = User(
            full_name="Admin User",
            email="admin@serviceflow.com",
            hashed_password=get_password_hash("admin123"),
            role=UserRole.ADMIN
        )
        db.add(admin)

    result = await db.execute(select(User).filter(User.email == "provider@serviceflow.com"))
    provider = result.scalars().first()
    if not provider:
        provider = User(
            full_name="Elite Salon",
            email="provider@serviceflow.com",
            hashed_password=get_password_hash("provider123"),
            role=UserRole.PROVIDER
        )
        db.add(provider)
    
    await db.flush()

    # Check service count
    result = await db.execute(select(Service))
    existing_services = result.scalars().all()
    if len(existing_services) >= 10:
        return
    
    # Clear and re-seed services for consistency if count is less than 10
    from sqlalchemy import delete
    await db.execute(delete(Service))

    # Create Services
    services = [
        Service(
            name="Premium Haircut",
            category="Grooming",
            price=45.0,
            duration=45,
            description="High-end styling and grooming session by master barbers.",
            provider_id=provider.id
        ),
        Service(
            name="Deep Tissue Massage",
            category="Wellness",
            price=85.0,
            duration=60,
            description="Therapeutic massage focused on relaxing deep muscle layers.",
            provider_id=provider.id
        ),
        Service(
            name="Yoga Flow Session",
            category="Fitness",
            price=25.0,
            duration=60,
            description="Morning mindfulness and flexibility training.",
            provider_id=provider.id
        ),
        Service(
            name="Emergency Plumbing",
            category="Home Repair",
            price=120.0,
            duration=90,
            description="Expert leak repair and pipe maintenance services.",
            provider_id=provider.id
        ),
        Service(
            name="Smart Home Setup",
            category="Technology",
            price=150.0,
            duration=120,
            description="Complete installation and optimization of smart home devices.",
            provider_id=provider.id
        ),
        Service(
            name="Professional Photography",
            category="Creative",
            price=200.0,
            duration=120,
            description="High-quality portrait and product photography sessions.",
            provider_id=provider.id
        ),
        Service(
            name="Personal Training",
            category="Fitness",
            price=60.0,
            duration=60,
            description="One-on-one fitness coaching tailored to your goals.",
            provider_id=provider.id
        ),
        Service(
            name="House Cleaning",
            category="Cleaning",
            price=80.0,
            duration=180,
            description="Deep cleaning service for a sparkling home environment.",
            provider_id=provider.id
        ),
        Service(
            name="Laptop Repair",
            category="Technology",
            price=90.0,
            duration=60,
            description="Hardware and software troubleshooting for all laptop brands.",
            provider_id=provider.id
        ),
        Service(
            name="Gardening & Landscaping",
            category="Home Services",
            price=110.0,
            duration=120,
            description="Professional garden maintenance and design services.",
            provider_id=provider.id
        )
    ]
    db.add_all(services)
    await db.commit()
