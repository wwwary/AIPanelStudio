import { useState, useMemo, useEffect, useRef } from "react";
import {
  MessageSquare,
  Users,
  Radio,
  Zap,
  Play,
  Eye,
  PanelRight,
  PanelLeft,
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
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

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
  // Phase 3: 演播厅（三栏布局）
  // ============================================================
  return (
    <div className="h-screen flex flex-col bg-zinc-950 text-zinc-100 overflow-hidden">
      <Header
        isStreaming={isStreaming}
        onStart={startSimulation}
        topic={studioData?.room.topic}
      />

      <main className="flex-1 flex min-h-0">
        {/* ---- 左栏 ---- */}
        <aside
          className={`
            hidden md:flex flex-col border-r border-zinc-800/60
            transition-all duration-300 ease-in-out
            ${sidebarCollapsed ? "w-0 overflow-hidden border-r-0" : "w-[280px]"}
          `}
        >
          <LeftPanel
            isStreaming={isStreaming}
            onStart={startSimulation}
            messagesCount={messages.length}
            topic={studioData?.room.topic}
            expertCount={studioData?.characters.filter((c) => c.roleType === "expert").length ?? 3}
          />
        </aside>

        {/* ---- 中栏 ---- */}
        <section className="hidden md:flex flex-1 flex-col min-w-0">
          <CenterPanel
            onToggleSidebar={() => setSidebarCollapsed((v) => !v)}
            collapsed={sidebarCollapsed}
            messages={messages}
            isStreaming={isStreaming}
          />
        </section>

        {/* ---- 右栏 ---- */}
        <aside className="hidden md:flex w-[320px] flex-col border-l border-zinc-800/60">
          <RightPanel experts={displayExperts} />
        </aside>

        {/* ---- 移动端 ---- */}
        <div className="flex md:hidden flex-col flex-1 min-h-0">
          <div className="flex-1 min-h-0">
            {mobileTab === "live" && (
              <CenterPanelMobile messages={messages} isStreaming={isStreaming} />
            )}
            {mobileTab === "rooms" && (
              <LeftPanel
                isStreaming={isStreaming}
                onStart={startSimulation}
                messagesCount={messages.length}
                topic={studioData?.room.topic}
                expertCount={studioData?.characters.filter((c) => c.roleType === "expert").length ?? 3}
              />
            )}
            {mobileTab === "experts" && <RightPanel experts={displayExperts} />}
          </div>
          <MobileTabBar active={mobileTab} onChange={setMobileTab} />
        </div>
      </main>
    </div>
  );
}

/* ============================================================
   HEADER
   ============================================================ */

function Header({
  isStreaming,
  onStart,
  topic,
}: {
  isStreaming: boolean;
  onStart: () => void;
  topic?: string;
}) {
  return (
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

      {/* 右侧快捷操作 */}
      <div className="flex items-center gap-2">
        {topic && (
          <span className="hidden lg:block text-[11px] text-zinc-600 max-w-[240px] truncate">
            {topic}
          </span>
        )}
        <button className="p-2 rounded-lg hover:bg-zinc-800/70 transition-colors text-zinc-400 hover:text-zinc-200">
          <Eye size={17} />
        </button>
        <button
          onClick={onStart}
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
  );
}

/* ============================================================
   LEFT PANEL — 房间列表
   ============================================================ */

function LeftPanel({
  isStreaming,
  onStart,
  messagesCount,
  topic,
  expertCount,
}: {
  isStreaming: boolean;
  onStart: () => void;
  messagesCount: number;
  topic?: string;
  expertCount?: number;
}) {
  const displayTopic = topic || "AI 是否应该拥有法律人格？";
  const displayCount = expertCount ?? 3;

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* 标题 */}
      <div className="flex-shrink-0 px-4 py-3.5 border-b border-zinc-800/50">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-widest text-zinc-500">
            讨论室
          </span>
          <span className="text-[11px] text-zinc-600 bg-zinc-800/50 px-1.5 py-0.5 rounded">
            {isStreaming ? "1" : "0"}
          </span>
        </div>
      </div>

      {/* 房间卡片 — 独立滚动 */}
      <div className="flex-1 overflow-y-auto scroll-thin">
        <div className="p-3 space-y-2 animate-fade-in">
          <div
            className={`rounded-xl border p-3.5 transition-all ${
              isStreaming
                ? "bg-zinc-900/90 border-amber-500/20"
                : "bg-zinc-900/70 border-zinc-800/50"
            }`}
          >
            <div className="flex items-start justify-between mb-2">
              <h3 className="text-[13px] font-medium text-zinc-200 leading-snug">
                {displayTopic}
              </h3>
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded font-medium flex-shrink-0 ml-2 ${
                  isStreaming
                    ? "bg-emerald-500/10 text-emerald-400"
                    : "bg-amber-500/10 text-amber-400"
                }`}
              >
                {isStreaming ? "进行中" : "准备中"}
              </span>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-zinc-500">
              <span className="flex items-center gap-1">
                <Users size={11} />{displayCount} 专家
              </span>
              <span className="flex items-center gap-1">
                <MessageSquare size={11} />
                {messagesCount} 条发言
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 底部按钮 */}
      <div className="flex-shrink-0 p-3 border-t border-zinc-800/50">
        <button
          onClick={onStart}
          disabled={isStreaming}
          className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500/10 to-orange-500/10 text-amber-400 hover:from-amber-500/20 hover:to-orange-500/20 transition-all text-sm font-medium border border-amber-500/15 hover:border-amber-500/30 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Play size={16} strokeWidth={2} />
          {isStreaming ? "讨论进行中..." : "发起新讨论"}
        </button>
      </div>
    </div>
  );
}

/* ============================================================
   CENTER PANEL — 直播大屏（桌面端）
   ============================================================ */

interface CenterPanelProps {
  onToggleSidebar: () => void;
  collapsed: boolean;
  messages: Message[];
  isStreaming: boolean;
}

function CenterPanel({ onToggleSidebar, collapsed, messages, isStreaming }: CenterPanelProps) {
  return (
    <div className="flex flex-col h-full min-h-0">
      {/* 顶部状态栏 */}
      <div className="flex-shrink-0 flex items-center justify-between px-4 py-3 border-b border-zinc-800/50">
        <div className="flex items-center gap-2">
          <button
            onClick={onToggleSidebar}
            className="p-1.5 rounded-md hover:bg-zinc-800/60 transition-colors text-zinc-500 hover:text-zinc-300"
          >
            {collapsed ? <PanelRight size={15} /> : <PanelLeft size={15} />}
          </button>

          <span className="text-xs font-medium uppercase tracking-widest text-zinc-500">
            直播大厅
          </span>

          <div className="flex items-center gap-1.5 ml-3">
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

      {/* 直播舞台 — TranscriptPanel */}
      <TranscriptPanel messages={messages} className="flex-1 min-h-0" />
    </div>
  );
}

/** 移动端直播区（简化版） */
function CenterPanelMobile({
  messages,
  isStreaming,
}: {
  messages: Message[];
  isStreaming: boolean;
}) {
  return (
    <div className="flex flex-col h-full min-h-0">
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
  );
}

/* ============================================================
   RIGHT PANEL — 专家矩阵
   ============================================================ */

function RightPanel({ experts }: { experts: Expert[] }) {
  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="flex-shrink-0 px-4 py-3.5 border-b border-zinc-800/50">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-widest text-zinc-500">
            专家面板
          </span>
          <span className="text-[11px] text-zinc-600 bg-zinc-800/50 px-1.5 py-0.5 rounded">
            {experts.length}
          </span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto scroll-thin p-3">
        <div className="grid grid-cols-2 gap-2.5 animate-fade-in">
          {experts.map((expert) => (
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
            圆桌辩论 · {experts.filter((e) => e.roleType === "expert").length} 位专家
          </span>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   MOBILE TAB BAR
   ============================================================ */

interface MobileTabBarProps {
  active: MobileTab;
  onChange: (tab: MobileTab) => void;
}

function MobileTabBar({ active, onChange }: MobileTabBarProps) {
  const tabs: { key: MobileTab; label: string; icon: React.ReactNode }[] = [
    { key: "live", label: "直播", icon: <Radio size={17} /> },
    { key: "rooms", label: "房间", icon: <MessageSquare size={17} /> },
    { key: "experts", label: "专家", icon: <Users size={17} /> },
  ];

  return (
    <nav className="flex-shrink-0 h-16 border-t border-zinc-800/60 bg-zinc-950/90 backdrop-blur-md flex items-center justify-around px-2 safe-area-bottom">
      {tabs.map(({ key, label, icon }) => {
        const isActive = active === key;
        return (
          <button
            key={key}
            onClick={() => onChange(key)}
            className={`
              flex flex-col items-center gap-0.5 py-1.5 px-5 rounded-xl transition-all
              ${isActive
                ? "text-amber-400 scale-105"
                : "text-zinc-500 hover:text-zinc-300"
              }
            `}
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
  );
}
