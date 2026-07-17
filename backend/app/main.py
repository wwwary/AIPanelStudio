"""FastAPI 入口"""

import os
from pathlib import Path

# 自动加载 .env 文件（优先 backend/.env，其次项目根目录 .env）
try:
    from dotenv import load_dotenv

    _backend_env = Path(__file__).resolve().parent.parent / ".env"
    _root_env = Path(__file__).resolve().parent.parent.parent / ".env"
    for _env_path in (_backend_env, _root_env):
        if _env_path.exists():
            load_dotenv(_env_path)
except ImportError:
    pass

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from .database import create_db_and_tables, AsyncSessionLocal
from .schemas import (
    RoomCreateRequest,
    RoomResponse,
    CharacterResponse,
    new_uuid,
)
from .services import db_service, llm_service

app = FastAPI(title="AI Panel Studio API")

# CORS — 允许前端开发跨域
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],  # Vite 默认端口
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup():
    create_db_and_tables()


# ============================================================
# Health
# ============================================================

@app.get("/health")
def health_check():
    return {"status": "ok"}


# ============================================================
# Room — 辩论房间 CRUD
# ============================================================

@app.post("/api/rooms", response_model=RoomResponse, status_code=201)
async def create_room(body: RoomCreateRequest):
    """创建辩论房间（状态初始为 preparing）。"""
    room_id = new_uuid()
    async with AsyncSessionLocal() as session:
        room = await db_service.create_room(
            session,
            room_id=room_id,
            topic=body.topic,
            expert_count=body.expert_count,
        )
        return RoomResponse(
            id=room.id,
            topic=room.topic,
            expert_count=room.expert_count,
            status=room.status,
            created_at=room.created_at,
            characters=[],
        )


@app.get("/api/rooms/{room_id}", response_model=RoomResponse)
async def get_room(room_id: str):
    """获取房间详情（含已生成的角色列表）。"""
    async with AsyncSessionLocal() as session:
        room = await db_service.get_room(session, room_id=room_id)
        if room is None:
            raise HTTPException(status_code=404, detail=f"Room not found: {room_id}")

        characters = await db_service.get_characters(session, room_id=room_id)

        return RoomResponse(
            id=room.id,
            topic=room.topic,
            expert_count=room.expert_count,
            status=room.status,
            created_at=room.created_at,
            characters=[CharacterResponse.model_validate(c) for c in characters],
        )


# ============================================================
# Character — AI 角色阵容生成
# ============================================================

@app.post("/api/rooms/{room_id}/generate")
async def generate_characters_for_room(room_id: str):
    """调用 DeepSeek API 生成角色阵容并持久化。

    如果房间已有角色，会先删除旧角色再生成新角色（支持"重新生成"）。
    房间状态保持 preparing，用户确认后才激活。
    """
    async with AsyncSessionLocal() as session:
        # 验证房间存在且状态正确
        room = await db_service.get_room(session, room_id=room_id)
        if room is None:
            raise HTTPException(status_code=404, detail=f"Room not found: {room_id}")
        if room.status != "preparing":
            raise HTTPException(
                status_code=409,
                detail=f"Room status is '{room.status}', expected 'preparing'",
            )

        # 删除旧角色（支持重新生成）
        await db_service.delete_characters_by_room(session, room_id=room_id)

        # 调用 LLM 生成新角色
        try:
            char_dicts = await llm_service.generate_characters(room.topic, room.expert_count)
        except RuntimeError as exc:
            raise HTTPException(status_code=503, detail=str(exc))
        except ValueError as exc:
            raise HTTPException(status_code=502, detail=str(exc))

        # 持久化
        saved = await db_service.save_characters(
            session, room_id=room_id, characters=char_dicts,
        )

        return {
            "room_id": room_id,
            "topic": room.topic,
            "characters": [CharacterResponse.model_validate(c) for c in saved],
        }


# ============================================================
# Confirm — 用户确认角色阵容
# ============================================================

@app.post("/api/rooms/{room_id}/confirm")
async def confirm_room(room_id: str):
    """确认角色阵容，激活房间进入辩论状态。

    只有处于 preparing 状态且至少有一个角色的房间才能激活。
    """
    async with AsyncSessionLocal() as session:
        room = await db_service.get_room(session, room_id=room_id)
        if room is None:
            raise HTTPException(status_code=404, detail=f"Room not found: {room_id}")
        if room.status != "preparing":
            raise HTTPException(
                status_code=409,
                detail=f"Room status is '{room.status}', expected 'preparing'",
            )

        characters = await db_service.get_characters(session, room_id=room_id)
        if not characters:
            raise HTTPException(
                status_code=400,
                detail="No characters generated yet. Call /generate first.",
            )

        await db_service.update_room_status(session, room_id=room_id, status="active")

        return {
            "room_id": room_id,
            "status": "active",
            "message": (
                f"Debate room activated with {len(characters)} characters. "
                f"Subscribe to /api/rooms/{room_id}/stream for live updates."
            ),
        }
