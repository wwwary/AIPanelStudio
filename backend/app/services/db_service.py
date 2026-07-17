"""核心 CRUD 服务 — Room / Character / Transcript

所有数据库操作均采用异步方式，防止阻塞事件循环。
"""

from __future__ import annotations

import logging
from typing import List, Sequence

from sqlalchemy import select, delete as sa_delete
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Room, Character, Transcript

logger = logging.getLogger(__name__)


# ============================================================
# ROOM
# ============================================================

async def create_room(
    session: AsyncSession,
    *,
    room_id: str,
    topic: str,
    expert_count: int,
) -> Room:
    """创建新房间，状态初始化为 'preparing'。

    Args:
        session: 异步数据库会话
        room_id: 预生成的房间 UUID
        topic:  辩论主题
        expert_count: 专家人数

    Returns:
        新创建的 Room 实例（已 flush 至数据库）
    """
    room = Room(
        id=room_id,
        topic=topic,
        expert_count=expert_count,
        status="preparing",
    )
    session.add(room)
    await session.commit()
    await session.refresh(room)

    logger.info("Room created: id=%s, topic=%s", room.id, room.topic)
    return room


async def get_room(session: AsyncSession, *, room_id: str) -> Room | None:
    """按 ID 获取房间详情。

    Returns:
        Room 实例，不存在时返回 None
    """
    result = await session.execute(select(Room).where(Room.id == room_id))
    room = result.scalar_one_or_none()
    if room is None:
        logger.warning("Room not found: id=%s", room_id)
    return room


async def update_room_status(
    session: AsyncSession,
    *,
    room_id: str,
    status: str,
) -> Room | None:
    """更新房间状态。

    Returns:
        更新后的 Room 实例，不存在时返回 None
    """
    room = await get_room(session, room_id=room_id)
    if room is None:
        return None
    room.status = status
    session.add(room)
    await session.commit()
    await session.refresh(room)
    logger.info("Room %s status → %s", room_id, status)
    return room


# ============================================================
# CHARACTER
# ============================================================

async def save_characters(
    session: AsyncSession,
    *,
    room_id: str,
    characters: List[dict],
) -> List[Character]:
    """批量保存角色到数据库。

    Args:
        session: 异步数据库会话
        room_id: 所属房间 ID
        characters: 角色字典列表，每项至少含 id/name/title/stance/color_code/role_type

    Returns:
        保存后的 Character 实例列表
    """
    saved: list[Character] = []

    for c in characters:
        char = Character(
            id=c["id"],
            room_id=room_id,
            name=c["name"],
            title=c["title"],
            stance=c["stance"],
            color_code=c["color_code"],
            role_type=c["role_type"],
            status=c.get("status", "idle"),
        )
        session.add(char)
        saved.append(char)

    await session.commit()

    logger.info(
        "Saved %d characters for room=%s", len(saved), room_id,
    )
    return saved


async def get_characters(
    session: AsyncSession,
    *,
    room_id: str,
) -> Sequence[Character]:
    """获取某个房间的所有角色（主持人和专家）。"""
    result = await session.execute(
        select(Character).where(Character.room_id == room_id)
    )
    return result.scalars().all()


async def update_character_status(
    session: AsyncSession,
    *,
    character_id: str,
    status: str,
) -> Character | None:
    """更新单个角色的状态。

    Args:
        session: 异步数据库会话
        character_id: 角色 ID
        status: 新状态 (idle | preparing | speaking)

    Returns:
        更新后的 Character 实例，不存在时返回 None
    """
    result = await session.execute(
        select(Character).where(Character.id == character_id)
    )
    char = result.scalar_one_or_none()

    if char is None:
        logger.warning("Character not found: id=%s", character_id)
        return None

    char.status = status
    session.add(char)
    await session.commit()
    await session.refresh(char)

    logger.debug("Character %s status → %s", character_id, status)
    return char


async def delete_characters_by_room(
    session: AsyncSession,
    *,
    room_id: str,
) -> int:
    """删除房间下所有角色（用于重新生成阵容）。

    Returns:
        被删除的记录数
    """
    stmt = sa_delete(Character).where(Character.room_id == room_id)
    result = await session.execute(stmt)
    await session.commit()
    logger.info("Deleted %d characters for room=%s", result.rowcount, room_id)
    return result.rowcount


# ============================================================
# TRANSCRIPT
# ============================================================

async def add_transcript(
    session: AsyncSession,
    *,
    room_id: str,
    speaker_id: str,
    content: str,
    action: str,
    public_thought: str | None = None,
) -> Transcript:
    """记录一条发言。

    Args:
        session: 异步数据库会话
        room_id: 所属房间 ID
        speaker_id: 发言角色 ID
        content: 发言正文
        action: 发言动作 (intro | refute | supplement | summary)
        public_thought: 公开思考内容（可选）

    Returns:
        新创建的 Transcript 实例
    """
    t = Transcript(
        room_id=room_id,
        speaker_id=speaker_id,
        content=content,
        action=action,
        public_thought=public_thought,
    )
    session.add(t)
    await session.commit()
    await session.refresh(t)

    logger.debug(
        "Transcript added: room=%s speaker=%s action=%s", room_id, speaker_id, action,
    )
    return t


async def get_transcripts(
    session: AsyncSession,
    *,
    room_id: str,
) -> Sequence[Transcript]:
    """获取某个房间所有的发言历史，按时间正序排列。"""
    result = await session.execute(
        select(Transcript)
        .where(Transcript.room_id == room_id)
        .order_by(Transcript.created_at.asc())
    )
    return result.scalars().all()
