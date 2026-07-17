"""API 输入输出模型 (Pydantic V2)"""

from __future__ import annotations

from datetime import datetime
from typing import Literal, Optional
from uuid import UUID, uuid4

from pydantic import BaseModel, Field


# ============================================================
# 枚举类型
# ============================================================

RoomStatus = Literal["preparing", "active", "finished"]
"""房间状态: preparing=准备中, active=辩论中, finished=已结束"""

RoleType = Literal["host", "expert"]
"""角色类型: host=主持人, expert=专家"""

CharacterStatus = Literal["idle", "preparing", "speaking"]
"""角色状态: idle=空闲, preparing=准备发言, speaking=发言中"""

TranscriptAction = Literal["intro", "refute", "supplement", "summary"]
"""发言动作: intro=开场, refute=反驳, supplement=补充, summary=总结"""


# ============================================================
# 工厂函数
# ============================================================

def new_uuid() -> str:
    """生成短 UUID 作为主键"""
    return uuid4().hex[:12]


# ============================================================
# CHARACTER — 角色
# ============================================================

class CharacterResponse(BaseModel):
    """角色响应（嵌套在 RoomResponse 或单独返回）"""

    id: str
    room_id: str
    name: str
    title: str
    stance: str
    color_code: str
    role_type: RoleType
    status: CharacterStatus

    model_config = {"from_attributes": True}


# ============================================================
# ROOM — 辩论房间
# ============================================================

class RoomCreateRequest(BaseModel):
    """创建房间请求"""

    topic: str = Field(
        ..., min_length=1, max_length=200,
        description="辩论主题",
        examples=["AI 是否应该拥有法律人格？"],
    )
    expert_count: int = Field(
        ..., ge=2, le=8,
        description="专家人数 (2-8)",
    )


class RoomResponse(BaseModel):
    """房间响应（创建 / 查询）"""

    id: str
    topic: str
    expert_count: int
    status: RoomStatus
    created_at: datetime
    characters: list[CharacterResponse] = Field(default_factory=list)

    model_config = {"from_attributes": True}


class RoomListResponse(BaseModel):
    """房间列表响应"""

    rooms: list[RoomResponse]
    total: int


# ============================================================
# TRANSCRIPT — 发言记录
# ============================================================

class TranscriptResponse(BaseModel):
    """单条发言响应"""

    id: int
    room_id: str
    speaker_id: str
    content: str
    action: TranscriptAction
    public_thought: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class TranscriptListResponse(BaseModel):
    """按房间查询发言记录"""

    room_id: str
    transcripts: list[TranscriptResponse]
    total: int


# ============================================================
# SSE 流式事件（供后续面板生成使用）
# ============================================================

class SSEEvent(BaseModel):
    """SSE 推送的单条事件"""

    event: str = Field(..., description="事件类型: character, transcript, status, error")
    data: dict = Field(default_factory=dict, description="事件负载")
