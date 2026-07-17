# AI Panel Studio

> 全栈 AI 圆桌辩论演播厅 — 基于 FastAPI + React + DeepSeek 的前后端分离项目。

AI Panel Studio 模拟一场由大语言模型驱动的多人圆桌辩论。用户只需设定一个话题，系统即可通过 DeepSeek API 自动生成立场各异的专家角色，并流式驱动一场完整的辩论——主持控场、专家交锋、公开思考、实时转录，全部在沉浸式 UI 中呈现。

---

## 技术选型

| 层级         | 技术                                                          |
| ------------ | ------------------------------------------------------------- |
| 后端框架     | Python 3.12+ / FastAPI / Uvicorn                              |
| 数据库       | SQLite + SQLModel (SQLAlchemy) + aiosqlite 异步驱动           |
| 数据校验     | Pydantic V2                                                   |
| AI 接入      | OpenAI SDK → DeepSeek API (`deepseek-chat`, JSON Mode)        |
| 测试         | pytest + pytest-asyncio (TDD)                                 |
| 前端框架     | React 18 + TypeScript + Vite                                  |
| 样式         | Tailwind CSS 3.4 + Lucide React 图标                          |
| 开发环境     | Windows / Git Bash / Python venv / Node.js                    |

---

## 项目结构

```
ai-panel-studio/
├── docs/                              # SDD 阶段：文档与 Schema 设计
│   ├── db_schema.md                   # 数据库 ER 图 + 表结构
│   └── api_spec.md                    # API 契约
│
├── backend/                           # Python 后端
│   ├── app/
│   │   ├── main.py                    # FastAPI 入口 (CORS + startup)
│   │   ├── database.py                # SQLite 双引擎 (同步建表 + aiosqlite 异步运行时)
│   │   ├── models.py                  # SQLModel 表: Room / Character / Transcript
│   │   ├── schemas.py                 # Pydantic V2 请求/响应模型 + 枚举类型
│   │   └── services/
│   │       ├── db_service.py          # 异步 CRUD (7 个核心函数)
│   │       ├── scheduler.py           # 多智能体调度算法 (防霸麦 + 强制收尾)
│   │       ├── parser.py              # CoT 思考标签解析器 (<think>...</think>)
│   │       └── llm_service.py         # DeepSeek API 角色阵容生成
│   ├── tests/                         # TDD 测试套件 (14 条)
│   │   ├── conftest.py                # pytest-asyncio 配置
│   │   ├── test_scheduler.py          # 调度算法测试 (A/B/C)
│   │   ├── test_parser.py             # CoT 解析测试 (D)
│   │   └── test_smoke.py              # FastAPI 烟雾测试
│   ├── pyproject.toml                 # pytest asyncio_mode = "auto"
│   └── requirements.txt
│
├── frontend/                          # React 前端
│   ├── src/
│   │   ├── main.tsx                   # React 18 挂载入口
│   │   ├── App.tsx                    # 三栏响应式骨架 (HEADER + 左/中/右 + 移动端)
│   │   ├── index.css                  # Tailwind 指令 + 自定义滚动条 + 动画库
│   │   ├── components/
│   │   │   ├── ExpertCard.tsx         # 专家监控卡片 (idle/preparing/speaking 三态动画)
│   │   │   └── TranscriptPanel.tsx    # 直播发言面板 (Host 居中/Expert 气泡 + 智能滚动)
│   │   └── hooks/
│   │       └── useMockDiscussion.ts   # 模拟 SSE 流式辩论 Hook (无后端演示)
│   ├── index.html
│   ├── vite.config.ts                 # Vite + /api 代理到 :8000
│   ├── tailwind.config.js
│   └── package.json
│
├── .gitignore
└── README.md
```

---

## 环境变量

| 变量名                | 必需  | 说明                       |
| ------------------ | --- | ------------------------ |
| `DEEPSEEK_API_KEY` | 是   | DeepSeek API 密钥 (sk-...) |
|                    |     |                          |

配置方式：

```bash
# Linux / macOS / Git Bash
export DEEPSEEK_API_KEY=sk-xxxxxxxxxxxxxxxx

# Windows PowerShell
$env:DEEPSEEK_API_KEY="sk-xxxxxxxxxxxxxxxx"
```

也可写入 `backend/.env` 文件（需安装 `python-dotenv` 并在 `main.py` 中加载）。

---

## 快速开始

### 1) 后端

```bash
cd backend

# 创建虚拟环境
python -m venv venv

# 激活 (Windows Git Bash)
source venv/Scripts/activate

# 安装依赖
pip install -r requirements.txt

# 设置 API Key
export DEEPSEEK_API_KEY=sk-xxxxxxxx

# 启动服务 (http://localhost:8000)
uvicorn app.main:app --reload
```

### 2) 前端

```bash
cd frontend

# 安装依赖
npm install

# 启动开发服务器 (http://localhost:5173)
npm run dev
```

### 3) 运行测试

```bash
cd backend
./venv/Scripts/python.exe -m pytest tests/ -v
```

---

## 主要 API 列表

| 方法   | 路径                     | 说明                     | 状态      |
| ------ | ------------------------ | ------------------------ | --------- |
| `GET`  | `/health`                | 健康检查                 | ✅ 已实现 |
| `POST` | `/api/rooms`             | 创建辩论房间             | 🔜 待实现 |
| `GET`  | `/api/rooms`             | 获取房间列表             | 🔜 待实现 |
| `GET`  | `/api/rooms/{id}`        | 获取房间详情 (含角色)    | 🔜 待实现 |
| `POST` | `/api/rooms/{id}/start`  | 触发 AI 角色生成 + 开辩  | 🔜 待实现 |
| `GET`  | `/api/rooms/{id}/transcripts` | 获取发言记录列表    | 🔜 待实现 |
| `GET`  | `/api/rooms/{id}/stream` | SSE 流式订阅辩论直播     | 🔜 待实现 |

---

## 已完成能力

### 后端

| 模块                 | 能力                                                | 测试 |
| -------------------- | --------------------------------------------------- | ---- |
| `models.py`          | Room / Character / Transcript 三表 (外键 + 级联)    | —    |
| `database.py`        | SQLite 双引擎: 同步建表 + aiosqlite 异步运行时      | ✅   |
| `db_service.py`      | 7 个 async CRUD: create_room, get_room, save_characters, get_characters, update_character_status, add_transcript, get_transcripts, update_room_status | —    |
| `scheduler.py`       | 防霸麦、强制主持人收尾、房间状态 `active` → `finished` | ✅ (6条) |
| `parser.py`          | 剥离 `<think>` CoT 标签 (含未闭合容错、多标签处理)   | ✅ (6条) |
| `llm_service.py`     | DeepSeek JSON Mode 角色阵容生成 + 自动入库 + 激活房间 | —    |
| `schemas.py`         | Pydantic V2 请求/响应模型 + 5 种 Literal 枚举        | —    |

### 前端

| 组件                    | 能力                                                       |
| ----------------------- | ---------------------------------------------------------- |
| `App.tsx`               | 三栏响应式布局 (桌面 280px/flex-1/320px + 移动端 Tab 切换)  |
| `ExpertCard.tsx`        | idle/preparing/speaking 三态动画 + colorCode 动态着色 + 声波/思考气泡 |
| `TranscriptPanel.tsx`   | Host/Expert 双样式气泡 + ActionBadge 动画 + 智能滚动锁      |
| `useMockDiscussion.ts`  | 流式逐字模拟 + 专家状态轮转 + 主持人开场/收尾               |
| `index.css`             | 9 个自定义动画 + `.scroll-thin` 极简滚动条                  |

---

## 开发历程 (按阶段)

```
SDD        → docs/db_schema.md, docs/api_spec.md
Schemas    → backend/app/schemas.py (Pydantic V2)
Models     → backend/app/models.py (SQLModel 三表)
UI 骨架    → frontend/src/App.tsx (三栏 + 移动端)
组件       → ExpertCard.tsx, TranscriptPanel.tsx
测试环境   → backend/tests/conftest.py + pyproject.toml
TDD Red    → test_scheduler.py (6条) + test_parser.py (6条) ← 全部失败
TDD Green  → scheduler.py + parser.py (14 条全绿)
CRUD       → db_service.py (8 个 async 函数)
LLM 集成   → llm_service.py (DeepSeek API)
```

---

## 后续改进方向

### 后端

- [ ] FastAPI 路由实现 (`/api/rooms/*`) — 连接 db_service + llm_service + scheduler
- [ ] SSE 流式端点 — 将 scheduler 驱动的辩论过程实时推送到前端
- [ ] 完整的异步 LLM 辩论流水线 — 串联 scheduler → LLM streaming → parser → transcript → SSE
- [ ] 连接池与并发控制 — 多房间同时辩论时的资源隔离
- [ ] 集成测试 — 端到端流程的自动化测试
- [ ] 日志系统 — 结构化日志 + 文件持久化
- [ ] Alembic 数据库迁移

### 前端

- [ ] 真实 SSE 流式面板 — 替换 `useMockDiscussion` 的模拟数据
- [ ] 房间创建表单 UI — 输入 topic + expert_count，触发生成
- [ ] 辩论控制台 — 暂停/继续/跳过多轮等操作
- [ ] 辩论回放功能 — 历史发言时间线浏览
- [ ] 无障碍优化 — 键盘导航 + ARIA 标签
- [ ] 深色/浅色主题切换

### DevOps

- [ ] Docker 容器化部署
- [ ] CI/CD 流水线 (GitHub Actions)
- [ ] 前端静态资源 CDN 部署

---

## License

MIT
