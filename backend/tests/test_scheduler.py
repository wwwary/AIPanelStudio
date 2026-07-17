"""TDD: 多智能体调度算法测试

Test A — 防霸麦：同一专家不能连续两次发言
Test B — 强制收尾：达到 max_rounds 时强制主持人总结
Test C — 房间关闭：主持人总结后 room_status → 'finished'
"""

import pytest


# ============================================================
# Fixtures
# ============================================================

@pytest.fixture
def panel_characters() -> list[dict]:
    """标准辩论阵容：1 位主持人 + 3 位专家"""
    return [
        {"id": "host-01", "role_type": "host", "name": "张主持人"},
        {"id": "exp-01", "role_type": "expert", "name": "陈正言"},
        {"id": "exp-02", "role_type": "expert", "name": "林质疑"},
        {"id": "exp-03", "role_type": "expert", "name": "何调和"},
    ]


# ============================================================
# Test A — 防霸麦
# ============================================================

class TestAntiMonopoly:
    """如果上一次发言人是 Expert_A，调度器绝对不能返回 Expert_A"""

    def test_last_speaker_excluded_from_next(self, panel_characters):
        """上一轮发言人不在候选人列表中"""
        from app.services.scheduler import decide_next_speaker

        result = decide_next_speaker(
            characters=panel_characters,
            last_speaker_id="exp-01",
            current_round=3,
            max_rounds=8,
        )

        next_id = result["next_speaker_id"]
        assert next_id is not None, "应返回一位发言人"
        assert next_id != "exp-01", (
            f"防霸麦失败：上一轮发言人 exp-01 不应再次被选中，"
            f"实际返回 {next_id}"
        )

    def test_last_speaker_excluded_even_when_only_two_experts(self):
        """边界条件：即使只有 2 位专家，也不能连续选同一人"""
        from app.services.scheduler import decide_next_speaker

        duo = [
            {"id": "host-01", "role_type": "host", "name": "主持人"},
            {"id": "exp-A", "role_type": "expert", "name": "专家A"},
            {"id": "exp-B", "role_type": "expert", "name": "专家B"},
        ]

        result = decide_next_speaker(
            characters=duo,
            last_speaker_id="exp-A",
            current_round=2,
            max_rounds=8,
        )

        assert result["next_speaker_id"] != "exp-A"


# ============================================================
# Test B — 强制主持人收尾
# ============================================================

class TestForceHostSummary:
    """达到或超过 max_rounds 时，必须强制 Host 作为下一个发言人"""

    def test_host_forced_at_max_rounds(self, panel_characters):
        """current_round == max_rounds → 主持人"""
        from app.services.scheduler import decide_next_speaker

        result = decide_next_speaker(
            characters=panel_characters,
            last_speaker_id="exp-02",
            current_round=8,
            max_rounds=8,
        )

        next_id = result["next_speaker_id"]
        host = next(
            (c for c in panel_characters if c["role_type"] == "host"), None
        )
        assert host is not None
        assert next_id == host["id"], (
            f"第 8 轮应强制主持人发言，实际返回 {next_id}"
        )
        assert result["action"] == "summary", (
            f"主持人收尾动作应为 summary，实际为 {result['action']}"
        )

    def test_host_forced_when_exceeding_max_rounds(self, panel_characters):
        """current_round > max_rounds 时同样强制主持人"""
        from app.services.scheduler import decide_next_speaker

        result = decide_next_speaker(
            characters=panel_characters,
            last_speaker_id="exp-03",
            current_round=10,
            max_rounds=8,
        )

        host = next(c for c in panel_characters if c["role_type"] == "host")
        assert result["next_speaker_id"] == host["id"]


# ============================================================
# Test C — 房间状态变更
# ============================================================

class TestRoomStatusTransition:
    """主持人完成总结后，房间状态正确流转为 'finished'"""

    def test_room_finished_after_host_summary_at_capacity(self, panel_characters):
        """当前主持人被调度发言且 round >= max_rounds → room_status: finished"""
        from app.services.scheduler import decide_next_speaker

        result = decide_next_speaker(
            characters=panel_characters,
            last_speaker_id="exp-01",
            current_round=8,
            max_rounds=8,
        )

        # 主持人应被选中
        host = next(c for c in panel_characters if c["role_type"] == "host")
        assert result["next_speaker_id"] == host["id"]

        # 房间应关闭
        assert result["room_status"] == "finished", (
            f"主持人总结后房间应标记为 finished，实际为 {result['room_status']}"
        )

    def test_room_remains_active_before_max_rounds(self, panel_characters):
        """未达到 max_rounds 时房间保持 active"""
        from app.services.scheduler import decide_next_speaker

        result = decide_next_speaker(
            characters=panel_characters,
            last_speaker_id="exp-01",
            current_round=4,
            max_rounds=8,
        )

        assert result["room_status"] == "active"
