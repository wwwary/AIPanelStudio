/* ============================================================
   API 服务层 — 与后端 FastAPI 通信
   ============================================================ */

const API_BASE = "/api";

// ---- 后端返回类型（snake_case） ----

interface ApiCharacter {
  id: string;
  room_id: string;
  name: string;
  title: string;
  stance: string;
  color_code: string;
  role_type: "host" | "expert";
  status: "idle" | "preparing" | "speaking";
}

interface ApiRoom {
  id: string;
  topic: string;
  expert_count: number;
  status: "preparing" | "active" | "finished";
  created_at: string;
  characters: ApiCharacter[];
}

interface ApiGenerateResponse {
  room_id: string;
  topic: string;
  characters: ApiCharacter[];
}

interface ApiConfirmResponse {
  room_id: string;
  status: string;
  message: string;
}

// ---- 前端类型（camelCase） ----

export interface Character {
  id: string;
  roomId: string;
  name: string;
  title: string;
  stance: string;
  colorCode: string;
  roleType: "host" | "expert";
  status: "idle" | "preparing" | "speaking";
}

export interface Room {
  id: string;
  topic: string;
  expertCount: number;
  status: "preparing" | "active" | "finished";
  createdAt: string;
}

// ---- snake_case → camelCase 映射 ----

function mapCharacter(api: ApiCharacter): Character {
  return {
    id: api.id,
    roomId: api.room_id,
    name: api.name,
    title: api.title,
    stance: api.stance,
    colorCode: api.color_code,
    roleType: api.role_type,
    status: api.status,
  };
}

function mapRoom(api: ApiRoom): Room {
  return {
    id: api.id,
    topic: api.topic,
    expertCount: api.expert_count,
    status: api.status,
    createdAt: api.created_at,
  };
}

// ---- API 函数 ----

/** 创建辩论房间 */
export async function createRoom(
  topic: string,
  expertCount: number,
): Promise<Room> {
  const resp = await fetch(`${API_BASE}/rooms`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ topic, expert_count: expertCount }),
  });
  if (!resp.ok) {
    const err = await resp.json().catch(() => ({ detail: resp.statusText }));
    throw new Error(err.detail || "创建房间失败");
  }
  return mapRoom(await resp.json());
}

/** 获取房间详情（含角色） */
export async function getRoom(roomId: string): Promise<{
  room: Room;
  characters: Character[];
}> {
  const resp = await fetch(`${API_BASE}/rooms/${roomId}`);
  if (!resp.ok) {
    const err = await resp.json().catch(() => ({ detail: resp.statusText }));
    throw new Error(err.detail || "获取房间失败");
  }
  const data: ApiRoom = await resp.json();
  return {
    room: mapRoom(data),
    characters: (data.characters || []).map(mapCharacter),
  };
}

/** 调用 AI 生成角色阵容（支持重复调用以重新生成） */
export async function generateCharacters(roomId: string): Promise<{
  roomId: string;
  topic: string;
  characters: Character[];
}> {
  const resp = await fetch(`${API_BASE}/rooms/${roomId}/generate`, {
    method: "POST",
  });
  if (!resp.ok) {
    const err = await resp.json().catch(() => ({ detail: resp.statusText }));
    throw new Error(err.detail || "角色生成失败");
  }
  const data: ApiGenerateResponse = await resp.json();
  return {
    roomId: data.room_id,
    topic: data.topic,
    characters: data.characters.map(mapCharacter),
  };
}

/** 确认角色阵容，激活房间 */
export async function confirmRoom(roomId: string): Promise<void> {
  const resp = await fetch(`${API_BASE}/rooms/${roomId}/confirm`, {
    method: "POST",
  });
  if (!resp.ok) {
    const err = await resp.json().catch(() => ({ detail: resp.statusText }));
    throw new Error(err.detail || "确认失败");
  }
}
