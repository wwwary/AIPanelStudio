"""多智能体调度算法 — 决定下一轮发言人"""

from __future__ import annotations

import random


def decide_next_speaker(
    *,
    characters: list[dict],
    last_speaker_id: str | None,
    current_round: int,
    max_rounds: int = 8,
) -> dict:
    """
    根据当前辩论状态，决定下一个发言人及关联动作。

    Args:
        characters: 所有角色列表，每项含 id / role_type ("host" | "expert")
        last_speaker_id: 上一轮发言人 id，None 表示刚开始
        current_round: 当前轮次 (从 1 开始)
        max_rounds: 最大轮次上限

    Returns:
        {
            "next_speaker_id": str,       # 下一位发言人 id
            "action": str,                # 发言动作 (intro / summary)
            "room_status": str,           # "active" | "finished"
        }
    """
    host = _find_host(characters)
    experts = _find_experts(characters)

    # ---- 轮次已达上限 → 主持人强制收尾 ----
    if current_round >= max_rounds:
        return {
            "next_speaker_id": host["id"],
            "action": "summary",
            "room_status": "finished",
        }

    # ---- 正常轮次：从专家中选（排除上一轮发言人，防霸麦） ----
    candidates = [e for e in experts if e["id"] != last_speaker_id]

    # 边界兜底：如果剔除后无人可选（如仅 1 位专家），退回全量专家池
    if not candidates:
        candidates = experts

    chosen = random.choice(candidates)

    return {
        "next_speaker_id": chosen["id"],
        "action": "intro",
        "room_status": "active",
    }


# ============================================================
# 辅助
# ============================================================

def _find_host(characters: list[dict]) -> dict:
    """查找角色列表中第一个 role_type == 'host' 的角色"""
    for c in characters:
        if c["role_type"] == "host":
            return c
    raise ValueError("角色列表中缺少主持人 (role_type='host')")


def _find_experts(characters: list[dict]) -> list[dict]:
    """筛选所有 role_type == 'expert' 的角色"""
    return [c for c in characters if c["role_type"] == "expert"]
