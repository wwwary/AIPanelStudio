"""数据模型 (SQLModel)"""

from typing import Optional
from sqlmodel import SQLModel, Field


# TODO: 定义数据库表模型
class Example(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    name: str
