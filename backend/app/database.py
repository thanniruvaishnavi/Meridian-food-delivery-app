import asyncio
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import declarative_base

from sqlalchemy import text
from app.config import settings

engine = create_async_engine(settings.DATABASE_URL, echo=False)
AsyncSessionLocal = async_sessionmaker(bind=engine, class_=AsyncSession, expire_on_commit=False)

Base = declarative_base()

async def get_db():
    async with AsyncSessionLocal() as session:
        yield session

async def init_db():
    async with engine.begin() as conn:
        # await conn.run_sync(Base.metadata.drop_all)
        await conn.run_sync(Base.metadata.create_all)
        
        # Safe migration for newly added columns if table already exists in postgres
        alter_statements = [
            # User columns
            "ALTER TABLE users ADD COLUMN IF NOT EXISTS profile_picture_url VARCHAR;",
            "ALTER TABLE users ADD COLUMN IF NOT EXISTS dietary_preferences VARCHAR DEFAULT 'All';",
            "ALTER TABLE users ADD COLUMN IF NOT EXISTS allergies VARCHAR DEFAULT '';",
            "ALTER TABLE users ADD COLUMN IF NOT EXISTS membership_plan VARCHAR DEFAULT 'Meridian One';",
            "ALTER TABLE users ADD COLUMN IF NOT EXISTS savings_amount FLOAT DEFAULT 165.0;",
            "ALTER TABLE users ADD COLUMN IF NOT EXISTS wallet_balance FLOAT DEFAULT 250.0;",
            "ALTER TABLE users ADD COLUMN IF NOT EXISTS saved_address VARCHAR DEFAULT 'Flat 402, Sunshine Heights, Jubilee Hills, Hyderabad';",
            "ALTER TABLE users ADD COLUMN IF NOT EXISTS vouchers_count INTEGER DEFAULT 4;",
            # Delivery partner columns
            "ALTER TABLE delivery_partner_profiles ADD COLUMN IF NOT EXISTS vehicle_number VARCHAR;",
            "ALTER TABLE delivery_partner_profiles ADD COLUMN IF NOT EXISTS driving_license_no VARCHAR;",
            "ALTER TABLE delivery_partner_profiles ADD COLUMN IF NOT EXISTS aadhaar_no VARCHAR;",
            "ALTER TABLE delivery_partner_profiles ADD COLUMN IF NOT EXISTS emergency_contact VARCHAR;",
            "ALTER TABLE delivery_partner_profiles ADD COLUMN IF NOT EXISTS city VARCHAR DEFAULT 'Hyderabad';",
            # Restaurant columns
            "ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS place VARCHAR;",
            "ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS fssai_license VARCHAR;",
            "ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS pan_number VARCHAR;",
            "ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS gstin VARCHAR;",
            "ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS bank_name VARCHAR;",
            "ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS bank_account_no VARCHAR;",
            "ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS bank_ifsc VARCHAR;",
            "ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS bank_account_holder VARCHAR;",
            "ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS local_trade_license VARCHAR;",
            "ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS owner_name VARCHAR;",
            "ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS owner_kyc_type VARCHAR;",
            "ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS owner_kyc_number VARCHAR;",
            "ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS is_verified BOOLEAN DEFAULT TRUE;",
            "ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS verification_status VARCHAR DEFAULT 'Verified';"
        ]
        for stmt in alter_statements:
            try:
                await conn.execute(text(stmt))
            except Exception:
                pass
