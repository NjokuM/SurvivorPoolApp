from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
import os
from dotenv import load_dotenv
from .models import Base

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")

# Railway's Postgres drops connections that sit idle, and the cron only calls
# every 15-30 minutes - pre_ping swaps a dead pooled connection for a fresh
# one instead of failing the request with a 500, and recycle retires
# connections before they get old enough to be dropped.
engine = create_async_engine(DATABASE_URL, echo=True, pool_pre_ping=True, pool_recycle=300)

async_session = sessionmaker(
    engine, expire_on_commit=False, class_=AsyncSession
)

async def get_db():
    async with async_session() as session:
        yield session

async def create_tables():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)