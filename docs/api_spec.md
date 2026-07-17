# API Specification

> RESTful API contract for AI Panel Studio backend

---

## Base Information

| Item         | Value                              |
| ------------ | ---------------------------------- |
| Protocol     | HTTP/1.1                           |
| Format       | JSON                              |
| Streaming    | SSE (Server-Sent Events)           |
| Base URL     | `http://localhost:8000`            |
| CORS Origins | `http://localhost:5173`            |

---

## Common Response Envelope

All success responses follow:

```json
{
  "data": { ... },
  "total": 0
}
```

All error responses follow:

```json
{
  "detail": "Human-readable error message"
}
```

---

## Endpoints

### 1. Health Check

```
GET /health
```

**Response** `200 OK`
```json
{
  "status": "ok"
}
```

---

### 2. Create Room

```
POST /api/rooms
```

**Request Body**
```json
{
  "topic": "AI 是否应该拥有法律人格？",
  "expert_count": 3
}
```

| Field          | Type    | Required | Constraints    |
| -------------- | ------- | -------- | -------------- |
| `topic`        | string  | Yes      | 1–200 chars    |
| `expert_count` | integer | Yes      | 2–8            |

**Response** `201 Created`
```json
{
  "id": "a1b2c3d4e5f6",
  "topic": "AI 是否应该拥有法律人格？",
  "expert_count": 3,
  "status": "preparing",
  "created_at": "2026-07-17T10:30:00Z",
  "characters": []
}
```

**Status**: 🔜 To be implemented

---

### 3. List Rooms

```
GET /api/rooms
```

**Response** `200 OK`
```json
{
  "rooms": [
    {
      "id": "a1b2c3d4e5f6",
      "topic": "AI 是否应该拥有法律人格？",
      "expert_count": 3,
      "status": "active",
      "created_at": "2026-07-17T10:30:00Z",
      "characters": [...]
    }
  ],
  "total": 1
}
```

**Status**: 🔜 To be implemented

---

### 4. Get Room Detail

```
GET /api/rooms/{room_id}
```

**Path Parameters**

| Param     | Type   | Description    |
| --------- | ------ | -------------- |
| `room_id` | string | Room UUID      |

**Response** `200 OK`
```json
{
  "id": "a1b2c3d4e5f6",
  "topic": "AI 是否应该拥有法律人格？",
  "expert_count": 3,
  "status": "active",
  "created_at": "2026-07-17T10:30:00Z",
  "characters": [
    {
      "id": "host-uuid-01",
      "room_id": "a1b2c3d4e5f6",
      "name": "张主持人",
      "title": "AI 圆桌会 · 首席主持",
      "stance": "中立主持",
      "color_code": "#F59E0B",
      "role_type": "host",
      "status": "idle"
    },
    {
      "id": "exp-uuid-01",
      "room_id": "a1b2c3d4e5f6",
      "name": "陈正言",
      "title": "法学院教授",
      "stance": "支持 AI 法律人格",
      "color_code": "#3B82F6",
      "role_type": "expert",
      "status": "idle"
    }
  ]
}
```

**Error** `404 Not Found`
```json
{
  "detail": "Room not found: a1b2c3d4e5f6"
}
```

**Status**: 🔜 To be implemented

---

### 5. Start Debate

```
POST /api/rooms/{room_id}/start
```

Triggers AI character generation (via DeepSeek API) and begins the debate session.

**Preconditions**
- Room status must be `preparing`

**Response** `202 Accepted`
```json
{
  "room_id": "a1b2c3d4e5f6",
  "status": "active",
  "message": "Debate started. Subscribe to /api/rooms/{room_id}/stream for live updates."
}
```

**Error** `409 Conflict`
```json
{
  "detail": "Room is already active or finished"
}
```

**Status**: 🔜 To be implemented

---

### 6. Get Transcripts

```
GET /api/rooms/{room_id}/transcripts
```

**Query Parameters**

| Param    | Type    | Default | Description          |
| -------- | ------- | ------- | -------------------- |
| `limit`  | integer | 100     | Max records returned |
| `offset` | integer | 0       | Pagination offset    |

**Response** `200 OK`
```json
{
  "room_id": "a1b2c3d4e5f6",
  "transcripts": [
    {
      "id": 1,
      "room_id": "a1b2c3d4e5f6",
      "speaker_id": "host-uuid-01",
      "content": "大家好，欢迎来到 AI 圆桌会...",
      "action": "intro",
      "public_thought": null,
      "created_at": "2026-07-17T10:30:05Z"
    },
    {
      "id": 2,
      "room_id": "a1b2c3d4e5f6",
      "speaker_id": "exp-uuid-01",
      "content": "我认为 AI 确实应当获得有限的法律人格...",
      "action": "intro",
      "public_thought": "这个问题触及法学根基...",
      "created_at": "2026-07-17T10:30:12Z"
    }
  ],
  "total": 2
}
```

**Status**: 🔜 To be implemented

---

### 7. Subscribe to Debate Stream (SSE)

```
GET /api/rooms/{room_id}/stream
```

Server-Sent Events endpoint for real-time debate updates.

**Response** `200 OK` (Content-Type: `text/event-stream`)

```
event: character
data: {"character_id":"exp-uuid-01","status":"preparing","public_thought":"..."}

event: character
data: {"character_id":"exp-uuid-01","status":"speaking"}

event: transcript
data: {"id":3,"speaker_id":"exp-uuid-01","content":"我认为...","action":"refute"}

event: room_status
data: {"room_id":"...","status":"finished"}

event: error
data: {"message":"LLM API timeout, retrying..."}
```

**SSE Event Types**

| Event          | Payload                   | Description                          |
| -------------- | ------------------------- | ------------------------------------ |
| `character`    | `CharacterStatusUpdate`   | Expert status change (idle/preparing/speaking) |
| `transcript`   | `TranscriptChunk`         | Streaming speech token chunk         |
| `room_status`  | `RoomStatusUpdate`        | Room lifecycle transition            |
| `error`        | `ErrorPayload`            | Non-fatal error notification         |

**Status**: 🔜 To be implemented

---

## Data Types Reference

### RoomStatus

```
"preparing" | "active" | "finished"
```

### RoleType

```
"host" | "expert"
```

### CharacterStatus

```
"idle" | "preparing" | "speaking"
```

### TranscriptAction

```
"intro" | "refute" | "supplement" | "summary"
```

> Note: The `action` field also accepts `"none"` in the database layer as a fallback for undetermined actions.

---

## Error Codes

| Code   | Meaning                            |
| ------ | ---------------------------------- |
| 200    | Success                            |
| 201    | Room created                       |
| 202    | Debate started (async processing)  |
| 400    | Invalid request body               |
| 404    | Room / Character not found         |
| 409    | Conflict — room state mismatch     |
| 422    | Validation error (Pydantic)        |
| 500    | Internal server error              |
| 503    | LLM API unavailable                |
