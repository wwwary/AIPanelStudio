"""TDD: 文本流解析器测试

Test D — 提取 CoT 思考过程：
        从 DeepSeek 推理模型的输出中剥离 <think> 标签，
        分别提取公开思考 (public_thought) 与纯正文 (clean_content)。
"""

import pytest


# ============================================================
# Test D — 提取 CoT 思考过程
# ============================================================

class TestParseCoTThought:
    """解析器必须正确剥离 <think>...</think> 标签"""

    # ---- 标准格式 ----

    def test_extract_think_tag_basic(self):
        """标准格式：文本中间包含 <think>...</think>"""
        from app.services.parser import parse_cot_thought

        raw = "思考中... <think>分析：对方说得很对，但我得反驳他成本问题。</think>其实关于成本，我并不认同..."
        result = parse_cot_thought(raw)

        assert result["public_thought"] == "分析：对方说得很对，但我得反驳他成本问题。"
        assert result["clean_content"] == "思考中... 其实关于成本，我并不认同..."

    # ---- 开头即思考标签 ----

    def test_think_tag_at_beginning(self):
        """思考标签在文本开头"""
        from app.services.parser import parse_cot_thought

        raw = "<think>需要先分析法律责任的归属问题。</think>我认为法律责任应该由多方共同承担。"
        result = parse_cot_thought(raw)

        assert result["public_thought"] == "需要先分析法律责任的归属问题。"
        assert result["clean_content"] == "我认为法律责任应该由多方共同承担。"

    # ---- 多行文本 ----

    def test_multiline_with_think_tag(self):
        """多行文本中的思考标签"""
        from app.services.parser import parse_cot_thought

        raw = (
            "关于这个问题，我有以下观点。\n\n"
            "<think>\n"
            "第一步：分析现有法律框架\n"
            "第二步：审视技术发展的现实\n"
            "</think>\n\n"
            "综合以上分析，我认为应该采取渐进式立法策略。"
        )
        result = parse_cot_thought(raw)

        assert "第一步：分析现有法律框架" in result["public_thought"]
        assert "综合以上分析" in result["clean_content"]
        # clean_content 不应包含思考标签本身
        assert "<think>" not in result["clean_content"]
        assert "</think>" not in result["clean_content"]

    # ---- 无思考标签 ----

    def test_no_think_tag(self):
        """无思考标签的纯文本原样返回"""
        from app.services.parser import parse_cot_thought

        raw = "我完全同意陈教授的观点，AI 的法律人格确实是一个紧迫的议题。"
        result = parse_cot_thought(raw)

        assert result["public_thought"] is None
        assert result["clean_content"] == raw

    # ---- 多个思考标签（取第一个） ----

    def test_multiple_think_tags_takes_first(self):
        """多个 <think> 标签时提取第一个"""
        from app.services.parser import parse_cot_thought

        raw = (
            "<think>第一次思考：角度A</think>"
            "中间发言一。"
            "<think>第二次思考：角度B</think>"
            "中间发言二。"
        )
        result = parse_cot_thought(raw)

        assert result["public_thought"] == "第一次思考：角度A"
        # clean_content 应去除所有 think 标签
        assert "<think>" not in result["clean_content"]
        assert "</think>" not in result["clean_content"]
        assert "中间发言一。" in result["clean_content"]
        assert "中间发言二。" in result["clean_content"]

    # ---- 空思考标签 ----

    def test_empty_think_tag(self):
        """空 <think></think> 标签"""
        from app.services.parser import parse_cot_thought

        raw = "发言前。 <think></think> 发言后。"
        result = parse_cot_thought(raw)

        assert result["public_thought"] == "" or result["public_thought"] is None
        assert "发言前。" in result["clean_content"]
        assert "发言后。" in result["clean_content"]
        assert "<think>" not in result["clean_content"]
