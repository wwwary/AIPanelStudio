"""pytest 配置文件 — 异步测试支持"""

import pytest
from typing import AsyncGenerator

# 注册 pytest-asyncio 插件（pytest-asyncio >= 2.0 自动发现，此处显式声明以兼容旧版）
pytest_plugins = ("pytest_asyncio",)


@pytest.fixture(scope="session")
def anyio_backend():
    """指定 anyio 后端为 asyncio"""
    return "asyncio"


@pytest.fixture(scope="session")
def event_loop():
    """
    Session 级别的 event loop，确保跨测试复用。

    在 pytest-asyncio >= 2.0 中，不必显式定义 event_loop fixture；
    此处保留以供显式控制 scope。
    """
    import asyncio

    loop = asyncio.new_event_loop()
    yield loop
    loop.close()
