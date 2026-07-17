# ER Diagram & State Machines

> Database design and entity state transitions for AI Panel Studio

---

## 1. Entity-Relationship Diagram

```mermaid
erDiagram
    ROOM ||--o{ CHARACTER : contains
    ROOM ||--o{ TRANSCRIPT : records
    CHARACTER ||--o{ TRANSCRIPT : speaks

    ROOM {
        string id PK "UUID (12-char hex)"
        string topic "Debate topic"
        int expert_count "2-8 experts"
        string status "preparing | active | finished"
        datetime created_at "UTC timestamp"
    }

    CHARACTER {
        string id PK "UUID (12-char hex)"
        string room_id FK "→ room.id"
        string name "Display name"
        string title "Professional title"
        string stance "Core stance (< 15 chars)"
        string color_code "Hex color, e.g. #3B82F6"
        string role_type "host | expert"
        string status "idle | preparing | speaking"
    }

    TRANSCRIPT {
        integer id PK "Auto-increment"
        string room_id FK "→ room.id"
        string speaker_id FK "→ character.id"
        string content "Speech content"
        string action "intro | refute | supplement | summary"
        string public_thought "Inner monologue (nullable)"
        datetime created_at "UTC timestamp"
    }
```

### Relationships

| From         | To           | Cardinality | Meaning                                  |
| ------------ | ------------ | ----------- | ---------------------------------------- |
| ROOM         | CHARACTER    | 1 : N       | One room contains 1 host + N experts     |
| ROOM         | TRANSCRIPT   | 1 : N       | One room has many speech records         |
| CHARACTER    | TRANSCRIPT   | 1 : N       | One character can speak many times       |

### Indexes

| Table        | Columns                     | Purpose                                  |
| ------------ | --------------------------- | ---------------------------------------- |
| TRANSCRIPT   | `(room_id)`                 | Query transcripts by room                |
| TRANSCRIPT   | `(room_id, created_at)`     | Time-ordered transcript listing          |
| CHARACTER    | `(room_id)`                 | Query characters by room                 |

---

## 2. Room State Machine

```mermaid
stateDiagram-v2
    [*] --> preparing : create_room()
    preparing --> active : generate_room_roles() success
    active --> finished : host summary at max_rounds
    finished --> [*]
```

| State      | Meaning                                   | Entry Action                  |
| ---------- | ----------------------------------------- | ----------------------------- |
| preparing  | Room created, waiting for character gen   | `POST /api/rooms`             |
| active     | Characters ready, debate in progress      | `generate_room_roles()`       |
| finished   | Host delivered summary, debate concluded  | `decide_next_speaker()`       |

---

## 3. Character State Machine

```mermaid
stateDiagram-v2
    [*] --> idle : character created
    idle --> preparing : scheduler selects for next turn
    preparing --> speaking : thought phase complete (3s)
    speaking --> idle : speech finished
    idle --> speaking : forced host summary
```

| State      | Visual Indicator (Frontend)               | Duration         |
| ---------- | ----------------------------------------- | ---------------- |
| idle        | 50% opacity, grayscale                    | Indefinite       |
| preparing   | Amber pulsing border, thought bubble      | ~3 seconds       |
| speaking    | Full opacity, colored glow ring, sound bars | Until speech ends |

---

## 4. Transcript Action Taxonomy

```mermaid
flowchart LR
    subgraph Actions
        intro[intro<br/>Opening statement] --> debate
        refute[refute<br/>Rebuttal] --> debate
        supplement[supplement<br/>Supplementary view] --> debate
        debate --> summary[summary<br/>Closing summary]
    end
```

| Action      | Badge Color | Icon          | Typical Speaker |
| ----------- | ----------- | ------------- | --------------- |
| intro       | Amber       | 🎤 Mic        | Host / Expert   |
| refute      | Red         | ⚡ Zap        | Expert          |
| supplement  | Blue        | 💡 Lightbulb  | Expert          |
| summary     | Amber       | 🏁 Flag       | Host            |

---

## 5. Scheduler Decision Matrix

```mermaid
flowchart TD
    input[Current Round & State] --> check{round >= max_rounds?}
    check -->|Yes| host_force[Force Host<br/>action = summary<br/>room_status = finished]
    check -->|No| exclude[Filter out last_speaker_id<br/>from expert candidates]
    exclude --> pick[Random select from<br/>remaining experts]
    pick --> output[next_speaker_id<br/>action = intro<br/>room_status = active]
```
