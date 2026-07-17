# System Architecture

> High-level architecture and data flow for AI Panel Studio

---

## 1. Deployment Architecture

```mermaid
graph TD
    subgraph Browser
        FE[React SPA<br/>Vite + Tailwind]
    end

    subgraph Backend_Server
        API[FastAPI<br/>REST + SSE]
        subgraph Services
            SCHED[scheduler.py<br/>Speaker Selection]
            PARSER[parser.py<br/>CoT Tag Stripper]
            LLM[llm_service.py<br/>DeepSeek Client]
            DB_SVC[db_service.py<br/>Async CRUD]
        end
        DB[(SQLite<br/>aiosqlite)]
    end

    subgraph External
        DS[DeepSeek API<br/>deepseek-chat]
    end

    FE -->|HTTP REST| API
    FE -->|SSE Stream| API
    API --> SCHED
    API --> PARSER
    API --> LLM
    API --> DB_SVC
    LLM -->|HTTPS| DS
    DB_SVC --> DB
    SCHED --> DB_SVC
```

---

## 2. Backend Layered Architecture

```mermaid
graph TD
    subgraph Transport_Layer
        ROUTES[API Routes<br/>main.py]
        SSE[SSE Endpoint<br/>/stream]
    end

    subgraph Service_Layer
        direction LR
        LLM_SVC[llm_service.py]
        SCHED_SVC[scheduler.py]
        PARSER_SVC[parser.py]
        DB_SVC2[db_service.py]
    end

    subgraph Data_Layer
        MODELS[models.py<br/>SQLModel ORM]
        ENGINE[database.py<br/>Dual Engine]
        SQLITE[(ai_panel.db)]
    end

    subgraph Schema_Layer
        SCHEMAS[schemas.py<br/>Pydantic V2]
    end

    ROUTES --> LLM_SVC
    ROUTES --> SCHED_SVC
    ROUTES --> PARSER_SVC
    ROUTES --> DB_SVC2
    SSE --> DB_SVC2

    LLM_SVC --> DB_SVC2
    SCHED_SVC --> DB_SVC2

    DB_SVC2 --> MODELS
    MODELS --> ENGINE
    ENGINE --> SQLITE

    ROUTES --> SCHEMAS
    SCHEMAS --> MODELS
```

---

## 3. Debate Pipeline

```mermaid
sequenceDiagram
    actor User
    participant FE as React Frontend
    participant API as FastAPI
    participant LLM as llm_service
    participant Sched as scheduler
    participant Parser as parser
    participant DB as db_service
    participant DeepSeek as DeepSeek API

    User->>FE: Click "New Discussion"
    FE->>API: POST /api/rooms (topic, count)
    API->>DB: create_room() → preparing
    API-->>FE: RoomResponse (id, status)

    FE->>API: POST /api/rooms/:id/start
    API->>LLM: generate_room_roles()
    LLM->>DeepSeek: chat.completions.create (JSON Mode)
    DeepSeek-->>LLM: Character array
    LLM->>DB: save_characters() + update_room_status(active)
    API-->>FE: 202 Accepted

    FE->>API: GET /api/rooms/:id/stream (SSE subscribe)

    loop Each Turn
        Sched->>DB: get_characters() + get_transcripts()
        Sched-->>API: next_speaker_id + action
        API->>DB: update_character_status(preparing)
        API-->>FE: SSE event: character (preparing + thought)

        API->>DeepSeek: chat.completions.create (stream=True)
        DeepSeek-->>API: token chunks

        loop Each chunk
            Parser->>Parser: parse_cot_thought(chunk)
            API-->>FE: SSE event: transcript (partial content)
        end

        API->>DB: add_transcript() + update_character_status(idle)
    end

    Sched-->>API: next_speaker_id = host, room_status = finished
    API-->>FE: SSE event: room_status (finished)
```

---

## 4. Frontend Component Tree

```mermaid
graph TD
    APP[App.tsx<br/>useMockDiscussion]
    APP --> HEADER[Header<br/>Brand + Status + CTA]
    APP --> LEFT[LeftPanel<br/>Room List + Create Button]
    APP --> CENTER[CenterPanel<br/>TranscriptPanel]
    APP --> RIGHT[RightPanel<br/>ExpertCard Grid]
    APP --> MOBILE[MobileTabBar<br/>Tab Switcher]

    CENTER --> TP[TranscriptPanel<br/>Message List + Auto Scroll]
    TP --> HOST_BUBBLE[HostBubble<br/>Centered, Formal]
    TP --> EXPERT_BUBBLE[ExpertBubble<br/>Avatar + Content Card]
    TP --> ACTION_BADGE[ActionBadge<br/>intro/refute/supplement/summary]

    RIGHT --> EC[ExpertCard<br/>Status-aware]
    EC --> AVATAR[Avatar Ring<br/>colorCode dynamic]
    EC --> BADGE[StanceBadge]
    EC --> STATUS_ICON[StatusIcon<br/>idle/preparing/speaking]
    EC --> THOUGHT[ThoughtBubble / SpeechHighlight]

    LEFT --> ROOM_CARD[RoomCard<br/>Topic + Status + Stats]
```

---

## 5. Key Design Decisions

| Decision                      | Rationale                                             |
| ----------------------------- | ----------------------------------------------------- |
| SQLite over PostgreSQL        | Zero-config local dev; sufficient for single-user PoC |
| Dual engine (sync + async)    | SQLModel `create_all` requires sync; runtime needs async for non-blocking I/O |
| Scheduler as pure function    | Stateless → testable; DB is the source of truth       |
| SSE over WebSocket            | Simpler; one-directional server→client is sufficient  |
| `session` injected into CRUD  | Enables transaction control at the route level        |
| Tailwind `style` for dynamic colors | `colorCode` is user-generated → cannot use compile-time Tailwind classes |
| `useMockDiscussion` hook      | Enables full frontend demo without backend running     |

---

## 6. Directory Map

```
ai-panel-studio/
├── docs/                    # Architecture & design docs
│   ├── prd.md               # Product requirements
│   ├── er_diagram.md        # ER diagram + state machines
│   ├── api_spec.md          # API contract
│   └── architecture.md      # This file
├── backend/
│   ├── app/
│   │   ├── main.py          # FastAPI entrypoint
│   │   ├── database.py      # DB engines
│   │   ├── models.py        # ORM tables
│   │   ├── schemas.py       # Request/Response models
│   │   └── services/        # Business logic
│   │       ├── db_service.py
│   │       ├── scheduler.py
│   │       ├── parser.py
│   │       └── llm_service.py
│   └── tests/               # pytest suite (14 tests)
├── frontend/
│   └── src/
│       ├── App.tsx           # Main layout
│       ├── components/       # UI components
│       │   ├── ExpertCard.tsx
│       │   └── TranscriptPanel.tsx
│       └── hooks/
│           └── useMockDiscussion.ts
└── README.md
```
