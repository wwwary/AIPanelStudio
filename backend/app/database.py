"""SQLite 连接与 SQLModel 配置"""

from sqlmodel import SQLModel, create_engine

DATABASE_URL = "sqlite:///./ai_panel.db"
engine = create_engine(DATABASE_URL, echo=True)


def create_db_and_tables():
    """创建所有表（开发环境自动建表）"""
    SQLModel.metadata.create_all(engine)
