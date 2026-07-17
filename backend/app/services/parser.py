"""文本流解析器 — 剥离 DeepSeek 推理模型的 CoT 思考标签"""

from __future__ import annotations

import re

# 匹配 <think>...</think>（非贪婪，跨行）
_THINK_PATTERN = re.compile(r"<think>(.*?)</think>", re.DOTALL)
# 容错：未闭合的 <think> 从标签开始到文末
_UNCLOSED_PATTERN = re.compile(r"<think>(.*)$", re.DOTALL)


def parse_cot_thought(raw_text: str) -> dict:
    """
    从 DeepSeek 推理模型的输出中提取公开思考内容与纯正文。

    输入可能包含 <think>...</think> 标签，例如：
        "思考中... <think>分析：对方说得很对，但我得反驳他成本问题。</think>其实关于成本..."

    Args:
        raw_text: 模型原始输出文本

    Returns:
        {"public_thought": str | None, "clean_content": str}
        - public_thought: 第一个 <think> 标签内的思考内容，无标签时为 None
        - clean_content: 过滤所有 <think> 标签后的纯发言正文
    """
    # 1. 提取 public_thought（优先匹配闭合标签，其次尝试未闭合截断）
    match = _THINK_PATTERN.search(raw_text)
    if match:
        public_thought: str | None = match.group(1)
    else:
        unclosed = _UNCLOSED_PATTERN.search(raw_text)
        public_thought = unclosed.group(1) if unclosed else None

    # 2. 生成 clean_content：移除所有 <think>...</think> 标签
    clean = _THINK_PATTERN.sub("", raw_text)
    # 3. 处理未闭合的 <think>（如果有）
    clean = _UNCLOSED_PATTERN.sub("", clean)
    # 4. 清理多余空白：合并连续空格，去除首尾
    clean = re.sub(r" {2,}", " ", clean).strip()

    return {"public_thought": public_thought, "clean_content": clean}
