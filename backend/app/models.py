"""数据模型 (SQLModel) — Room / Character / Transcript"""

from datetime import datetime, timezone
from typing import Optional

from sqlmodel import SQLModel, Field, Relationship
from sqlalchemy.orm import Mapped


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


# ============================================================
# ROOM — 辩论房间
# ============================================================

class Room(SQLModel, table=True):
    __tablename__ = "room"

    id: str = Field(primary_key=True)
    topic: str = Field(nullable=False)
    expert_count: int = Field(nullable=False)
    status: str = Field(default="preparing", nullable=False)
    created_at: datetime = Field(default_factory=_utcnow)

    # 关联
    characters: Mapped[list["Character"]] = Relationship(
        back_populates="room",
        sa_relationship_kwargs={"cascade": "all, delete-orphan"},
    )
    transcripts: Mapped[list["Transcript"]] = Relationship(
        back_populates="room",
        sa_relationship_kwargs={"cascade": "all, delete-orphan"},
    )


# ============================================================
# CHARACTER — 角色
# ============================================================

class Character(SQLModel, table=True):
    __tablename__ = "character"

    id: str = Field(primary_key=True)
    room_id: str = Field(foreign_key="room.id", nullable=False)
    name: str = Field(nullable=False)
    title: str = Field(nullable=False)
    stance: str = Field(nullable=False)
    color_code: str = Field(nullable=False)
    role_type: str = Field(nullable=False)  # "host" | "expert"
    status: str = Field(default="idle", nullable=False)  # "idle" | "preparing" | "speaking"

    # 关联
    room: Mapped["Room"] = Relationship(back_populates="characters")
    transcripts: Mapped[list["Transcript"]] = Relationship(
        back_populates="speaker",
        sa_relationship_kwargs={"cascade": "all, delete-orphan"},
    )


# ============================================================
# TRANSCRIPT — 发言记录
# ============================================================

class Transcript(SQLModel, table=True):
    __tablename__ = "transcript"

    id: Optional[int] = Field(default=None, primary_key=True)
    room_id: str = Field(foreign_key="room.id", nullable=False)
    speaker_id: str = Field(foreign_key="character.id", nullable=False)
    content: str = Field(nullable=False)
    action: str = Field(nullable=False)  # intro | refute | supplement | summary | none
    public_thought: Optional[str] = Field(default=None)
    created_at: datetime = Field(default_factory=_utcnow)

    # 关联
    room: Mapped["Room"] = Relationship(back_populates="transcripts")
    speaker: Mapped["Character"] = Relationship(back_populates="transcripts")
