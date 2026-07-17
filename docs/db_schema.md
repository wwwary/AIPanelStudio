# 数据库设计 (SQLite)

> SDD 阶段：数据库 Schema 设计文档

## 技术选型

- **数据库**: SQLite
- **ORM**: SQLModel (基于 SQLAlchemy + Pydantic)

## ER 图

```mermaid
erDiagram
    ROOM ||--o{ CHARACTER : contains
    ROOM ||--o{ TRANSCRIPT : records
    CHARACTER ||--o{ TRANSCRIPT : speaks

    ROOM {
        string id PK
        string topic
        int expert_count
        string status "preparing | active | finished"
        datetime created_at
    }

    CHARACTER {
        string id PK
        string room_id FK
        string name
        string title
        string stance
        string color_code
        string role_type "host | expert"
        string status "idle | preparing | speaking"
    }

    TRANSCRIPT {
        integer id PK
        string room_id FK
        string speaker_id FK
        string content
        string action "intro | refute | supplement | summary"
        string public_thought
        datetime created_at
    }
```

## 表结构

### ROOM — 辩论房间

| 字段          | 类型     | 约束        | 说明                                      |
| ------------- | -------- | ----------- | ----------------------------------------- |
| `id`          | TEXT     | PK          | 房间唯一标识 (UUID)                       |
| `topic`       | TEXT     | NOT NULL    | 辩论主题                                  |
| `expert_count`| INTEGER  | NOT NULL    | 专家人数                                  |
| `status`      | TEXT     | NOT NULL    | `preparing` \| `active` \| `finished`     |
| `created_at`  | DATETIME | DEFAULT NOW | 创建时间                                  |

### CHARACTER — 角色

| 字段          | 类型     | 约束        | 说明                                      |
| ------------- | -------- | ----------- | ----------------------------------------- |
| `id`          | TEXT     | PK          | 角色唯一标识 (UUID)                       |
| `room_id`     | TEXT     | FK → ROOM   | 所属房间                                  |
| `name`        | TEXT     | NOT NULL    | 角色名                                    |
| `title`       | TEXT     | NOT NULL    | 角色头衔 / 身份                           |
| `stance`      | TEXT     | NOT NULL    | 立场简述                                  |
| `color_code`  | TEXT     | NOT NULL    | 前端显示颜色 (如 `#FF6B6B`)              |
| `role_type`   | TEXT     | NOT NULL    | `host` (主持人) \| `expert` (专家)        |
| `status`      | TEXT     | NOT NULL    | `idle` \| `preparing` \| `speaking`       |

### TRANSCRIPT — 发言记录

| 字段            | 类型     | 约束          | 说明                                      |
| --------------- | -------- | ------------- | ----------------------------------------- |
| `id`            | INTEGER  | PK AUTO INCR  | 发言序号                                  |
| `room_id`       | TEXT     | FK → ROOM     | 所属房间                                  |
| `speaker_id`    | TEXT     | FK → CHARACTER| 发言角色                                  |
| `content`       | TEXT     | NOT NULL      | 发言正文                                  |
| `action`        | TEXT     | NOT NULL      | `intro` \| `refute` \| `supplement` \| `summary` |
| `public_thought`| TEXT     |               | 角色内心独白（前端可展示）                |
| `created_at`    | DATETIME | DEFAULT NOW   | 发言时间                                  |

## 关系说明

1. **ROOM 1 → N CHARACTER** — 一个房间包含多个角色（1 位主持人 + N 位专家）
2. **ROOM 1 → N TRANSCRIPT** — 一个房间有多条发言记录
3. **CHARACTER 1 → N TRANSCRIPT** — 一个角色可以有多条发言

## 索引建议

- `TRANSCRIPT(room_id)` — 按房间查询发言
- `TRANSCRIPT(room_id, created_at)` — 按房间按时间排序发言
- `CHARACTER(room_id)` — 按房间查询角色列表
