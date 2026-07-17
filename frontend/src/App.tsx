import { useState } from "react";
import {
  MessageSquare,
  Users,
  Radio,
  Plus,
  Zap,
  Mic,
  MicOff,
  Eye,
  ChevronLeft,
  ChevronRight,
  PanelRight,
  PanelLeft,
  Sparkles,
  User,
  Hash,
} from "lucide-react";

/* ============================================================
   类型定义
   ============================================================ */

type MobileTab = "live" | "rooms" | "experts";

/* ============================================================
   主组件
   ============================================================ */

export default function App() {
  const [mobileTab, setMobileTab] = useState<MobileTab>("live");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <div className="h-screen flex flex-col bg-zinc-950 text-zinc-100 overflow-hidden">
      {/* ==================================================
          HEADER — 顶部导航栏
          ================================================== */}
      <Header />

      {/* ==================================================
          MAIN — 三栏核心区
          ================================================== */}
      <main className="flex-1 flex min-h-0">
        {/* ==============================================
            桌面端布局 (md+)
            ============================================== */}

        {/* ---- 左栏：房间列表 ---- */}
        <aside
          className={`
            hidden md:flex flex-col border-r border-zinc-800/60
            transition-all duration-300 ease-in-out
            ${sidebarCollapsed ? "w-0 overflow-hidden border-r-0" : "w-[280px]"}
          `}
        >
          <LeftPanel />
        </aside>

        {/* ---- 中栏：直播大屏 ---- */}
        <section className="hidden md:flex flex-1 flex-col min-w-0">
          <CenterPanel onToggleSidebar={() => setSidebarCollapsed((v) => !v)} collapsed={sidebarCollapsed} />
        </section>

        {/* ---- 右栏：专家矩阵 ---- */}
        <aside className="hidden md:flex w-[320px] flex-col border-l border-zinc-800/60">
          <RightPanel />
        </aside>

        {/* ==============================================
            移动端布局 (<md)
            ============================================== */}
        <div className="flex md:hidden flex-col flex-1 min-h-0">
          {/* 内容区 */}
          <div className="flex-1 min-h-0">
            {mobileTab === "live" && <CenterPanelMobile />}
            {mobileTab === "rooms" && <LeftPanel />}
            {mobileTab === "experts" && <RightPanel />}
          </div>

          {/* 底部 Tab 切换栏 */}
          <MobileTabBar active={mobileTab} onChange={setMobileTab} />
        </div>
      </main>
    </div>
  );
}

/* ============================================================
   HEADER
   ============================================================ */

function Header() {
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
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          就绪
        </div>
      </div>

      {/* 右侧快捷操作 */}
      <div className="flex items-center gap-2">
        <button className="p-2 rounded-lg hover:bg-zinc-800/70 transition-colors text-zinc-400 hover:text-zinc-200">
          <Eye size={17} />
        </button>
        <button className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 transition-colors text-sm font-medium border border-amber-500/20">
          <Sparkles size={14} />
          <span className="hidden sm:inline">新讨论</span>
        </button>
      </div>
    </header>
  );
}

/* ============================================================
   LEFT PANEL — 房间列表
   ============================================================ */

function LeftPanel() {
  return (
    <div className="flex flex-col h-full min-h-0">
      {/* 标题 */}
      <div className="flex-shrink-0 px-4 py-3.5 border-b border-zinc-800/50">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-widest text-zinc-500">
            讨论室
          </span>
          <span className="text-[11px] text-zinc-600 bg-zinc-800/50 px-1.5 py-0.5 rounded">
            0
          </span>
        </div>
      </div>

      {/* 房间列表 — 独立滚动 */}
      <div className="flex-1 overflow-y-auto scroll-thin">
        {/* ---- 占位骨架 ---- */}
        <div className="p-3 space-y-2 animate-fade-in">
          {[1, 2, 3].map((i) => (
            <RoomCardSkeleton key={i} />
          ))}
        </div>
      </div>

      {/* 底部：发起新讨论 */}
      <div className="flex-shrink-0 p-3 border-t border-zinc-800/50">
        <button className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500/10 to-orange-500/10 text-amber-400 hover:from-amber-500/20 hover:to-orange-500/20 transition-all text-sm font-medium border border-amber-500/15 hover:border-amber-500/30">
          <Plus size={16} strokeWidth={2} />
          发起新讨论
        </button>
      </div>
    </div>
  );
}

/** 房间卡片骨架 */
function RoomCardSkeleton() {
  return (
    <div className="rounded-xl bg-zinc-900/70 border border-zinc-800/50 p-3.5 hover:border-zinc-700/60 hover:bg-zinc-900/90 transition-all cursor-pointer group">
      <div className="flex items-start justify-between mb-2">
        <div className="h-3.5 w-28 bg-zinc-800 rounded animate-pulse" />
        <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 font-medium">
          准备中
        </span>
      </div>
      <div className="flex items-center gap-3 text-[11px] text-zinc-500">
        <span className="flex items-center gap-1">
          <Users size={11} />3 专家
        </span>
        <span className="flex items-center gap-1">
          <MessageSquare size={11} />0 条发言
        </span>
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
}

function CenterPanel({ onToggleSidebar, collapsed }: CenterPanelProps) {
  return (
    <div className="flex flex-col h-full min-h-0">
      {/* 顶部状态栏 */}
      <div className="flex-shrink-0 flex items-center justify-between px-4 py-3 border-b border-zinc-800/50">
        <div className="flex items-center gap-2">
          {/* 折叠侧边栏按钮 */}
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
            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_6px_rgba(52,211,153,0.5)]" />
            <span className="text-[11px] text-emerald-400/80 font-medium">LIVE</span>
          </div>
        </div>

        <div className="flex items-center gap-3 text-[11px] text-zinc-500">
          <span className="flex items-center gap-1">
            <Users size={12} /> 0 观众
          </span>
        </div>
      </div>

      {/* 直播舞台 — 独立滚动 */}
      <div className="flex-1 overflow-y-auto scroll-thin">
        <DebateStage />
      </div>
    </div>
  );
}

/** 圆桌辩论舞台 */
function DebateStage() {
  return (
    <div className="flex flex-col items-center justify-center h-full min-h-[400px] p-8 animate-fade-in">
      {/* 中央圆桌视觉 */}
      <div className="relative mb-6">
        <div className="w-32 h-32 rounded-full bg-gradient-to-br from-zinc-800 to-zinc-900 border border-zinc-700/40 flex items-center justify-center shadow-2xl shadow-black/50">
          <Radio size={40} className="text-zinc-600" />
        </div>
        {/* 光环脉冲 */}
        <div className="absolute inset-0 rounded-full border border-amber-500/10 animate-ping" />
        <div className="absolute -inset-4 rounded-full border border-amber-500/5" />
      </div>

      {/* 提示文字 */}
      <div className="text-center space-y-2">
        <h2 className="text-lg font-semibold text-zinc-300">
          等待讨论开始
        </h2>
        <p className="text-sm text-zinc-500 max-w-xs leading-relaxed">
          选择一个主题，邀请专家入场，AI 驱动的圆桌辩论即将在此展开
        </p>
      </div>

      {/* 占位：嘉宾席位 */}
      <div className="grid grid-cols-3 gap-4 mt-10 w-full max-w-md">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="aspect-square rounded-xl bg-zinc-900/60 border border-dashed border-zinc-800 flex items-center justify-center"
          >
            <User size={22} className="text-zinc-700" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** 移动端直播区（简化版） */
function CenterPanelMobile() {
  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="flex-shrink-0 px-4 py-3 border-b border-zinc-800/50 flex items-center gap-2">
        <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
        <span className="text-xs font-medium uppercase tracking-widest text-zinc-500">
          直播大厅
        </span>
      </div>
      <div className="flex-1 overflow-y-auto scroll-thin">
        <DebateStage />
      </div>
    </div>
  );
}

/* ============================================================
   RIGHT PANEL — 专家矩阵
   ============================================================ */

function RightPanel() {
  return (
    <div className="flex flex-col h-full min-h-0">
      {/* 标题 */}
      <div className="flex-shrink-0 px-4 py-3.5 border-b border-zinc-800/50">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-widest text-zinc-500">
            专家面板
          </span>
          <span className="text-[11px] text-zinc-600 bg-zinc-800/50 px-1.5 py-0.5 rounded">
            0
          </span>
        </div>
      </div>

      {/* 专家卡片网格 — 独立滚动 */}
      <div className="flex-1 overflow-y-auto scroll-thin p-3">
        <div className="grid grid-cols-2 gap-2.5 animate-fade-in">
          {[1, 2, 3, 4].map((i) => (
            <ExpertCardSkeleton key={i} />
          ))}
        </div>
      </div>

      {/* 底部：房间信息 */}
      <div className="flex-shrink-0 p-3 border-t border-zinc-800/50">
        <div className="flex items-center gap-2 text-[11px] text-zinc-500">
          <Hash size={12} />
          <span className="truncate">未选择房间</span>
        </div>
      </div>
    </div>
  );
}

/** 专家卡片骨架 */
function ExpertCardSkeleton() {
  return (
    <div className="rounded-xl bg-zinc-900/70 border border-zinc-800/50 p-3 hover:border-zinc-700/60 transition-all cursor-pointer group">
      {/* 头像 + 状态灯 */}
      <div className="flex items-center gap-2 mb-2.5">
        <div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center">
          <User size={14} className="text-zinc-600" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="h-3 w-14 bg-zinc-800 rounded animate-pulse mb-1" />
          <div className="h-2.5 w-10 bg-zinc-800/60 rounded animate-pulse" />
        </div>
      </div>
      {/* 站位标签 */}
      <div className="flex items-center gap-1.5">
        <Mic size={11} className="text-zinc-600" />
        <span className="text-[10px] text-zinc-600">待命中</span>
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
