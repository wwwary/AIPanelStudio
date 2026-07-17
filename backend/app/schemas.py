"""API 响应与请求模型 (Pydantic)"""

from typing import Optional
from pydantic import BaseModel


# TODO: 定义请求/响应 schema
class ExampleCreate(BaseModel):
    name: str


class ExampleRead(BaseModel):
    id: int
    name: str
