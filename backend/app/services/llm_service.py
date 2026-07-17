"""DeepSeek API 接入 — 动态生成主持人与专家阵容"""

from __future__ import annotations

import json
import logging
import os
from typing import List

from openai import AsyncOpenAI

from app.database import AsyncSessionLocal
from app.models import Character
from app.schemas import new_uuid

from . import db_service

logger = logging.getLogger(__name__)

# ============================================================
# 配置
# ============================================================

DEEPSEEK_BASE_URL = "https://api.deepseek.com"
DEEPSEEK_MODEL = "deepseek-chat"

# 推荐调色板：饱和度适中，深色背景下清晰可读
_PALETTE_HINT = (
    "优先选择以下十六进制颜色之一: "
    "#EF4444, #3B82F6, #10B981, #8B5CF6, #F97316, #EC4899, #14B8A6, #6366F1"
)


# ============================================================
# Prompt 模板
# ============================================================

_SYSTEM_PROMPT = """\
你是一位资深的辩论节目策划人与人物设计师。你的任务是根据给定的辩论话题，设计一组立场各异、充满张力的圆桌讨论嘉宾阵容。

设计要求：
1. 生成 **1 名主持人**（role_type: "host"）和指定数量的 **专家**（role_type: "expert"）。
2. 主持人应具备控场、引导讨论的气质，立场中立但不失洞见。
3. 每位专家必须拥有**彼此冲突、互不兼容**的立场，以确保辩论有火花：
   - 至少包含一位明确的支持方和一位明确的反对派
   - 鼓励加入提出第三种路径的调和者、极端立场的挑战者
   - stance 字段必须使用一句凝练的中文短句概括其核心立场（15 字以内）
4. name 使用中文三字姓名，title 反映其专业身份（如"法学院教授""伦理学会副会长"）。
5. color_code 必须从推荐的十六进制调色板中选择，每位角色颜色不重复。
6. 直接在 JSON 中返回角色数组，不要包含其他字段。"""


def _build_user_prompt(topic: str, count: int) -> str:
    return f"""辩论话题：{topic}

请设计 1 名主持人 + {count} 名专家。

推荐调色板：{_PALETTE_HINT}

严格按照以下 JSON 格式返回，只返回 JSON 对象，不要加任何解释文字：

{{
  "characters": [
    {{
      "name": "三字中文姓名",
      "title": "专业头衔",
      "stance": "核心立场短句（15字以内）",
      "color_code": "六位十六进制颜色码",
      "role_type": "host"
    }},
    {{
      "name": "...",
      "title": "...",
      "stance": "...",
      "color_code": "...",
      "role_type": "expert"
    }}
  ]
}}"""


# ============================================================
# 核心函数
# ============================================================

async def generate_characters(
    topic: str,
    count: int,
) -> list[dict]:
    """调用 DeepSeek API 生成角色阵容（纯 LLM，不涉及数据库）。

    Args:
        topic: 辩论主题
        count: 需要生成的专家人数

    Returns:
        装配好的角色字典列表，每项含 id/name/title/stance/color_code/role_type/status

    Raises:
        RuntimeError: 缺少 API Key 或 LLM 调用失败
        ValueError:   LLM 返回的 JSON 格式不符合预期
    """
    api_key = os.getenv("DEEPSEEK_API_KEY")
    if not api_key:
        raise RuntimeError(
            "环境变量 DEEPSEEK_API_KEY 未设置。"
            "请通过 export DEEPSEEK_API_KEY=sk-... 配置后重试。"
        )

    # ---- 1) 调用 DeepSeek API ----
    client = AsyncOpenAI(
        api_key=api_key,
        base_url=DEEPSEEK_BASE_URL,
    )

    logger.info("Requesting DeepSeek role generation: topic=%s count=%d", topic, count)

    try:
        response = await client.chat.completions.create(
            model=DEEPSEEK_MODEL,
            messages=[
                {"role": "system", "content": _SYSTEM_PROMPT},
                {"role": "user", "content": _build_user_prompt(topic, count)},
            ],
            response_format={"type": "json_object"},
            temperature=0.85,  # 略高于默认值以增加角色多样性
            max_tokens=2048,
        )
    except Exception as exc:
        logger.exception("DeepSeek API call failed")
        raise RuntimeError(f"DeepSeek API 调用失败: {exc}") from exc

    # ---- 2) 解析 JSON ----
    raw = response.choices[0].message.content
    logger.debug("DeepSeek raw response (first 300 chars): %s...", raw[:300] if raw else "")

    try:
        data = json.loads(raw)
    except json.JSONDecodeError as exc:
        logger.error("Failed to parse LLM JSON: %s", raw)
        raise ValueError(f"LLM 返回的不是合法 JSON: {exc}") from exc

    llm_characters: list[dict] = data.get("characters", [])
    if not llm_characters:
        raise ValueError("LLM 返回的 characters 数组为空")

    # ---- 3) 装配完整字段（id + 初始状态） ----
    assembled: list[dict] = []
    for c in llm_characters:
        role_type = c.get("role_type", "expert")
        assembled.append({
            "id": new_uuid(),
            "name": c.get("name", "未命名"),
            "title": c.get("title", "特邀嘉宾"),
            "stance": c.get("stance", "待定"),
            "color_code": c.get("color_code", "#6B7280"),
            "role_type": role_type,
            "status": "idle",
        })

    # 确保至少有一位 host
    has_host = any(c["role_type"] == "host" for c in assembled)
    if not has_host:
        assembled[0]["role_type"] = "host"
        assembled[0]["status"] = "idle"
        logger.warning("LLM 未生成主持人角色，已指定第一位为主持人")

    return assembled


async def generate_room_roles(
    room_id: str,
    topic: str,
    count: int,
) -> List[Character]:
    """生成角色阵容 → 保存到数据库 → 激活房间（全流程，兼容旧调用）。

    Args:
        room_id: 房间 ID
        topic:   辩论主题
        count:   需要生成的专家人数

    Returns:
        保存后的 Character 实例列表（含主持人与专家）
    """
    assembled = await generate_characters(topic, count)

    # ---- 持久化到数据库 + 激活房间 ----
    async with AsyncSessionLocal() as session:
        try:
            saved = await db_service.save_characters(
                session, room_id=room_id, characters=assembled,
            )
            await db_service.update_room_status(session, room_id=room_id, status="active")
        except Exception:
            await session.rollback()
            raise

    logger.info(
        "generate_room_roles completed: room=%s, %d characters saved",
        room_id, len(saved),
    )
    return saved
