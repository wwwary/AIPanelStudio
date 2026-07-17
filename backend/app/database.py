"""SQLite 连接与 SQLModel 配置 — 同步建表 + 异步运行时"""

from sqlmodel import SQLModel, create_engine
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker

# ============================================================
# 同步引擎 — 仅用于 create_db_and_tables()
# ============================================================

SYNC_DATABASE_URL = "sqlite:///./ai_panel.db"
_sync_engine = create_engine(SYNC_DATABASE_URL, echo=False)


def create_db_and_tables():
    """创建所有表（开发环境自动建表）"""
    SQLModel.metadata.create_all(_sync_engine)


# ============================================================
# 异步引擎 — 运行时 CRUD
# ============================================================

ASYNC_DATABASE_URL = "sqlite+aiosqlite:///./ai_panel.db"
async_engine = create_async_engine(ASYNC_DATABASE_URL, echo=False)

AsyncSessionLocal = async_sessionmaker(
    bind=async_engine,
    class_=AsyncSession,
    expire_on_commit=False,
)


async def get_session() -> AsyncSession:
    """返回一个异步 session（调用方负责关闭）"""
    return AsyncSessionLocal()
