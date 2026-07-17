# AI Panel Studio

全栈 AI 面板生成工具 — 基于 FastAPI + React 的前后端分离项目。

## 技术栈

| 层级       | 技术                                     |
| ---------- | ---------------------------------------- |
| 后端       | Python / FastAPI / SQLModel / SQLite     |
| 前端       | React / Vite / TypeScript / Tailwind CSS |
| AI 调度    | DeepSeek API (SSE 流式)                  |

## 项目结构

```
ai-panel-studio/
├── docs/                  # SDD 阶段：文档、Schema设计
│   ├── db_schema.md       # 数据库设计与 ER 图
│   └── api_spec.md        # API 契约设计
├── backend/               # 后端 Python (FastAPI)
│   ├── app/
│   │   ├── database.py    # SQLite 连接与 SQLModel 配置
│   │   ├── models.py      # 数据模型
│   │   ├── schemas.py     # API 响应与请求模型
│   │   ├── services/      # 核心业务逻辑
│   │   └── main.py        # FastAPI 入口
│   ├── tests/             # TDD 阶段：单元测试
│   └── requirements.txt
├── frontend/              # 前端 React (Vite + Tailwind)
│   ├── src/
│   │   ├── components/    # DDD 阶段：各种原子/模块组件
│   │   ├── hooks/         # 自定义 Hook
│   │   └── App.tsx        # 主页面布局
│   ├── package.json
│   └── tailwind.config.js
└── README.md
```

## 快速开始

### 后端

```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload
```

### 前端

```bash
cd frontend
npm install
npm run dev
```

## 开发阶段

1. **SDD** — 文档与 Schema 设计
2. **TDD** — 后端单元测试 + 实现
3. **DDD** — 前端组件开发
4. **集成** — 前后端联调（SSE 流式面板生成）
