import { useState, useMemo, useEffect, useRef } from "react";
import {
  MessageSquare,
  Users,
  Radio,
  Zap,
  Play,
  Eye,
  Hash,
} from "lucide-react";
import TranscriptPanel, { type Message } from "./components/TranscriptPanel";
import ExpertCard from "./components/ExpertCard";
import RoomSetup from "./components/RoomSetup";
import CharacterReview from "./components/CharacterReview";
import { useMockDiscussion, type Expert } from "./hooks/useMockDiscussion";
import type { Character, Room } from "./services/api";

/* ============================================================
   类型定义
   ============================================================ */

type AppPhase = "setup" | "review" | "studio";
type MobileTab = "live" | "rooms" | "experts";

interface StudioData {
  room: Room;
  characters: Character[];
}

/* ============================================================
   主组件 — 三阶段：话题设置 → 角色审核 → 演播厅
   ============================================================ */

export default function App() {
  const [phase, setPhase] = useState<AppPhase>("setup");
  const [studioData, setStudioData] = useState<StudioData | null>(null);

  // ---- 演播厅状态 ----
  const [mobileTab, setMobileTab] = useState<MobileTab>("live");

  const {
    messages,
    experts: mockExperts,
    isStreaming,
    startSimulation,
    reset: resetMock,
  } = useMockDiscussion(studioData?.room.topic);

  // 展示的专家：非辩论时显示 AI 生成的真实角色，辩论中显示 mock 动画角色
  const displayExperts: Expert[] = useMemo(() => {
    if (isStreaming) return mockExperts;
    if (studioData && studioData.characters.length > 0) {
      return studioData.characters.map((c) => ({
        id: c.id,
        name: c.name,
        title: c.title,
        stance: c.stance,
        colorCode: c.colorCode,
        roleType: c.roleType,
        status: c.status,
      }));
    }
    return [];
  }, [isStreaming, mockExperts, studioData]);

  // ---- 进入 studio 时清空上一轮的 mock 残留 ----
  const prevPhaseRef = useRef<AppPhase>(phase);
  useEffect(() => {
    if (prevPhaseRef.current !== "studio" && phase === "studio") {
      resetMock();
    }
    prevPhaseRef.current = phase;
  }, [phase, resetMock]);

  // ============================================================
  // Phase 1: 话题设置
  // ============================================================
  if (phase === "setup") {
    return (
      <RoomSetup
        onGenerated={(room, characters) => {
          setStudioData({ room, characters });
          setPhase("review");
        }}
      />
    );
  }

  // ============================================================
  // Phase 2: 角色审核
  // ============================================================
  if (phase === "review" && studioData) {
    return (
      <CharacterReview
        room={studioData.room}
        characters={studioData.characters}
        onConfirm={() => setPhase("studio")}
        onRegenerate={(newChars) =>
          setStudioData((prev) =>
            prev ? { ...prev, characters: newChars } : null,
          )
        }
        onBack={() => setPhase("setup")}
      />
    );
  }

  // ============================================================
  // Phase 3: 演播厅 — 彻底重构：标准三栏架构，零堆叠
  // ============================================================

  const topic = studioData?.room.topic ?? "未设定话题";
  const expertCount =
    studioData?.characters.filter((c) => c.roleType === "expert").length ?? 0;

  return (
    <div className="h-screen w-screen overflow-hidden bg-zinc-950 text-zinc-100 flex flex-col">
      {/* ================================================================
          HEADER — 全局顶部栏
          ================================================================ */}
      <header className="flex-shrink-0 h-14 border-b border-zinc-800/60 bg-zinc-950/80 backdrop-blur-md flex items-center justify-between px-5 select-none">
        {/* 左侧品牌 */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-lg shadow-amber-500/20">
              <Zap size={16} className="text-zinc-900" strokeWidth={2.5} />
            </div>
            <span className="text-base font-semibold tracking-tight">
              AI Panel <span className="text-amber-400">Studio</span>
            </span>
          </div>
          <div className="hidden sm:flex items-center gap-1.5 ml-2 px-2 py-0.5 rounded-full bg-zinc-800/70 text-[11px] text-zinc-400 border border-zinc-700/50">
            <div
              className={`w-1.5 h-1.5 rounded-full ${
                isStreaming
                  ? "bg-emerald-400 animate-pulse"
                  : "bg-zinc-500"
              }`}
            />
            {isStreaming ? "直播中" : "就绪"}
          </div>
        </div>

        {/* 右侧操作 */}
        <div className="flex items-center gap-2">
          <span className="hidden lg:block text-[11px] text-zinc-600 max-w-[240px] truncate">
            {topic}
          </span>
          <button className="p-2 rounded-lg hover:bg-zinc-800/70 transition-colors text-zinc-400 hover:text-zinc-200">
            <Eye size={17} />
          </button>
          <button
            onClick={startSimulation}
            disabled={isStreaming}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 transition-colors text-sm font-medium border border-amber-500/20 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Play size={14} />
            <span className="hidden sm:inline">
              {isStreaming ? "讨论中" : "新讨论"}
            </span>
          </button>
        </div>
      </header>

      {/* ================================================================
          桌面端：标准横向三栏（各栏独立滚动，互不干扰）
          ================================================================ */}
      <div className="hidden md:flex flex-1 flex-row overflow-hidden w-full">
        {/* ---- 左栏：房间信息 ---- */}
        <aside className="w-64 flex-shrink-0 bg-zinc-900 border-r border-zinc-800 flex flex-col">
          <div className="flex-shrink-0 px-4 py-3.5 border-b border-zinc-800/50">
            <span className="text-xs font-medium uppercase tracking-widest text-zinc-500">
              讨论室
            </span>
          </div>

          <div className="flex-1 overflow-y-auto scroll-thin p-4 space-y-4">
            {/* 房间卡片 */}
            <div className="rounded-xl border border-zinc-800/50 bg-zinc-900/70 p-4 space-y-3">
              <h3 className="text-[13px] font-medium text-zinc-200 leading-snug">
                {topic}
              </h3>
              <div className="flex items-center gap-3 text-[11px] text-zinc-500">
                <span className="flex items-center gap-1">
                  <Users size={11} />
                  {expertCount} 专家
                </span>
                <span className="flex items-center gap-1">
                  <MessageSquare size={11} />
                  {messages.length} 条发言
                </span>
              </div>
              <span
                className={`inline-block text-[10px] px-1.5 py-0.5 rounded font-medium ${
                  isStreaming
                    ? "bg-emerald-500/10 text-emerald-400"
                    : "bg-amber-500/10 text-amber-400"
                }`}
              >
                {isStreaming ? "进行中" : "准备中"}
              </span>
            </div>

            {/* 发起讨论 */}
            <button
              onClick={startSimulation}
              disabled={isStreaming}
              className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500/10 to-orange-500/10 text-amber-400 hover:from-amber-500/20 hover:to-orange-500/20 transition-all text-sm font-medium border border-amber-500/15 hover:border-amber-500/30 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Play size={16} strokeWidth={2} />
              {isStreaming ? "讨论进行中..." : "发起新讨论"}
            </button>
          </div>
        </aside>

        {/* ---- 中栏：唯一的辩论直播流（transcripts 在此有且仅有一处） ---- */}
        <main className="flex-1 flex flex-col min-w-0 bg-zinc-950">
          {/* 直播状态条 */}
          <div className="flex-shrink-0 flex items-center justify-between px-4 py-3 border-b border-zinc-800/50">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium uppercase tracking-widest text-zinc-500">
                直播大厅
              </span>
              <div className="flex items-center gap-1.5">
                <div
                  className={`w-2 h-2 rounded-full ${
                    isStreaming
                      ? "bg-emerald-400 animate-pulse shadow-[0_0_6px_rgba(52,211,153,0.5)]"
                      : "bg-zinc-600"
                  }`}
                />
                <span
                  className={`text-[11px] font-medium ${
                    isStreaming ? "text-emerald-400/80" : "text-zinc-500"
                  }`}
                >
                  {isStreaming ? "LIVE" : "STANDBY"}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-zinc-500">
              <span className="flex items-center gap-1">
                <MessageSquare size={12} /> {messages.length} 条发言
              </span>
            </div>
          </div>

          {/* ★ 核心：有且仅有这里渲染 transcripts ★ */}
          <TranscriptPanel messages={messages} className="flex-1 min-h-0" />
        </main>

        {/* ---- 右栏：专家状态矩阵（仅渲染 ExpertCard，绝对不渲染 transcripts） ---- */}
        <aside className="w-80 flex-shrink-0 bg-zinc-900 border-l border-zinc-800 flex flex-col">
          <div className="flex-shrink-0 px-4 py-3.5 border-b border-zinc-800/50">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-widest text-zinc-500">
                参会嘉宾
              </span>
              <span className="text-[11px] text-zinc-600 bg-zinc-800/50 px-1.5 py-0.5 rounded">
                {displayExperts.length}
              </span>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto scroll-thin p-4">
            <div className="grid grid-cols-2 gap-2.5">
              {displayExperts.map((expert) => (
                <ExpertCard
                  key={expert.id}
                  id={expert.id}
                  name={expert.name}
                  title={expert.title}
                  stance={expert.stance}
                  colorCode={expert.colorCode}
                  status={expert.status}
                  publicThought={expert.publicThought}
                />
              ))}
            </div>
          </div>

          <div className="flex-shrink-0 p-3 border-t border-zinc-800/50">
            <div className="flex items-center gap-2 text-[11px] text-zinc-500">
              <Hash size={12} />
              <span className="truncate">
                圆桌辩论 ·{" "}
                {displayExperts.filter((e) => e.roleType === "expert").length}{" "}
                位专家
              </span>
            </div>
          </div>
        </aside>
      </div>

      {/* ================================================================
          移动端：Tab 切换（每次仅挂载一个面板，物理上杜绝堆叠）
          ================================================================ */}
      <div className="flex md:hidden flex-col flex-1 min-h-0">
        <div className="flex-1 min-h-0">
          {/* Tab 1 — 直播 */}
          {mobileTab === "live" && (
            <div className="h-full flex flex-col">
              <div className="flex-shrink-0 px-4 py-3 border-b border-zinc-800/50 flex items-center gap-2">
                <div
                  className={`w-2 h-2 rounded-full ${
                    isStreaming
                      ? "bg-emerald-400 animate-pulse"
                      : "bg-zinc-600"
                  }`}
                />
                <span className="text-xs font-medium uppercase tracking-widest text-zinc-500">
                  {isStreaming ? "直播大厅 · LIVE" : "直播大厅"}
                </span>
              </div>
              <TranscriptPanel messages={messages} className="flex-1 min-h-0" />
            </div>
          )}

          {/* Tab 2 — 房间 */}
          {mobileTab === "rooms" && (
            <div className="h-full overflow-y-auto scroll-thin p-4 space-y-4">
              <div className="rounded-xl border border-zinc-800/50 bg-zinc-900/70 p-4 space-y-3">
                <h3 className="text-[13px] font-medium text-zinc-200 leading-snug">
                  {topic}
                </h3>
                <div className="flex items-center gap-3 text-[11px] text-zinc-500">
                  <span className="flex items-center gap-1">
                    <Users size={11} />
                    {expertCount} 专家
                  </span>
                  <span className="flex items-center gap-1">
                    <MessageSquare size={11} />
                    {messages.length} 条发言
                  </span>
                </div>
                <span
                  className={`inline-block text-[10px] px-1.5 py-0.5 rounded font-medium ${
                    isStreaming
                      ? "bg-emerald-500/10 text-emerald-400"
                      : "bg-amber-500/10 text-amber-400"
                  }`}
                >
                  {isStreaming ? "进行中" : "准备中"}
                </span>
              </div>
              <button
                onClick={startSimulation}
                disabled={isStreaming}
                className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-gradient-to-r from-amber-500/10 to-orange-500/10 text-amber-400 hover:from-amber-500/20 hover:to-orange-500/20 transition-all text-sm font-medium border border-amber-500/15 disabled:opacity-40"
              >
                <Play size={16} />
                {isStreaming ? "讨论进行中..." : "发起新讨论"}
              </button>
            </div>
          )}

          {/* Tab 3 — 专家 */}
          {mobileTab === "experts" && (
            <div className="h-full overflow-y-auto scroll-thin p-4">
              <div className="grid grid-cols-2 gap-2.5">
                {displayExperts.map((expert) => (
                  <ExpertCard
                    key={expert.id}
                    id={expert.id}
                    name={expert.name}
                    title={expert.title}
                    stance={expert.stance}
                    colorCode={expert.colorCode}
                    status={expert.status}
                    publicThought={expert.publicThought}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 底部 Tab 导航 */}
        <nav className="flex-shrink-0 h-16 border-t border-zinc-800/60 bg-zinc-950/90 backdrop-blur-md flex items-center justify-around px-2">
          {(
            [
              { key: "live", label: "直播", icon: <Radio size={17} /> },
              {
                key: "rooms",
                label: "房间",
                icon: <MessageSquare size={17} />,
              },
              { key: "experts", label: "专家", icon: <Users size={17} /> },
            ] satisfies { key: MobileTab; label: string; icon: React.ReactNode }[]
          ).map(({ key, label, icon }) => {
            const isActive = mobileTab === key;
            return (
              <button
                key={key}
                onClick={() => setMobileTab(key)}
                className={`flex flex-col items-center gap-0.5 py-1.5 px-5 rounded-xl transition-all ${
                  isActive
                    ? "text-amber-400 scale-105"
                    : "text-zinc-500 hover:text-zinc-300"
                }`}
              >
                {icon}
                <span className="text-[10px] font-medium">{label}</span>
                {isActive && (
                  <div className="w-1 h-1 rounded-full bg-amber-400 mt-0.5" />
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
