import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import {
  Shield,
  Zap,
  Lightbulb,
  Mic,
  Flag,
  ChevronDown,
  Quote,
} from "lucide-react";

/* ============================================================
   类型定义
   ============================================================ */

export interface Message {
  id: string;
  speakerId: string;
  speakerName: string;
  speakerTitle: string;
  colorCode: string;
  roleType: "host" | "expert";
  content: string;
  action: "intro" | "refute" | "supplement" | "summary" | "none";
  createdAt: string;
}

export interface TranscriptPanelProps {
  messages: Message[];
  className?: string;
}

/* ============================================================
   动作标签配置
   ============================================================ */

interface ActionMeta {
  icon: React.ReactNode;
  label: string;
  className: string;
}

const actionMetaMap: Record<Message["action"], ActionMeta> = {
  intro: {
    icon: <Mic size={11} />,
    label: "开场主持",
    className:
      "bg-amber-500/10 text-amber-400 border-amber-500/20",
  },
  refute: {
    icon: <Zap size={11} />,
    label: "激烈反驳",
    className:
      "bg-red-500/10 text-red-400 border-red-500/20 group/badge",
  },
  supplement: {
    icon: <Lightbulb size={11} />,
    label: "补充观点",
    className:
      "bg-blue-500/10 text-blue-400 border-blue-500/20",
  },
  summary: {
    icon: <Flag size={11} />,
    label: "会议总结",
    className:
      "bg-amber-500/10 text-amber-400 border-amber-500/20",
  },
  none: {
    icon: <Quote size={11} />,
    label: "发言",
    className:
      "bg-zinc-800 text-zinc-400 border-zinc-700/40",
  },
};

/* ============================================================
   动作标签胶囊
   ============================================================ */

function ActionBadge({ action }: { action: Message["action"] }) {
  const meta = actionMetaMap[action];
  return (
    <span
      className={`
        inline-flex items-center gap-1 px-2 py-0.5 rounded-full
        text-[10px] font-medium border transition-all
        ${meta.className}
        ${action === "refute" ? "animate-shake" : ""}
      `}
    >
      {meta.icon}
      {meta.label}
    </span>
  );
}

/* ============================================================
   主持人消息
   ============================================================ */

function HostBubble({ msg }: { msg: Message }) {
  return (
    <div className="flex flex-col items-center px-2 animate-msg-in">
      {/* 动作标签 */}
      <ActionBadge action={msg.action} />

      {/* 发言人条 */}
      <div className="flex items-center gap-2 mt-2 mb-1.5">
        <Shield size={13} className="text-amber-400" />
        <span className="text-[11px] text-amber-400/80 font-medium tracking-wide">
          {msg.speakerName}
        </span>
        <span className="text-[10px] text-zinc-600">· 主持人 ·</span>
      </div>

      {/* 内容卡片 */}
      <div className="w-full max-w-[520px] rounded-2xl border border-amber-500/15 bg-amber-500/4 px-5 py-3.5 backdrop-blur-sm">
        <p className="text-[13px] leading-relaxed text-zinc-200 whitespace-pre-wrap break-words">
          {msg.content}
        </p>
      </div>
    </div>
  );
}

/* ============================================================
   专家消息
   ============================================================ */

function ExpertBubble({ msg }: { msg: Message }) {
  return (
    <div className="flex gap-3 px-2 animate-msg-in">
      {/* 头像 */}
      <div className="flex-shrink-0 mt-4">
        <div
          className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold ring-2 ring-offset-2 ring-offset-zinc-950"
          style={{
            backgroundColor: `${msg.colorCode}20`,
            color: msg.colorCode,
            borderColor: `${msg.colorCode}40`,
          }}
        >
          {msg.speakerName.charAt(0)}
        </div>
      </div>

      {/* 消息主体 */}
      <div className="flex-1 min-w-0">
        {/* 发言人信息 + 动作标签 */}
        <div className="flex items-center gap-2 mb-1.5">
          <span className="text-[12px] font-medium" style={{ color: msg.colorCode }}>
            {msg.speakerName}
          </span>
          <span className="text-[10px] text-zinc-600">{msg.speakerTitle}</span>
          <ActionBadge action={msg.action} />
        </div>

        {/* 气泡卡片 */}
        <div
          className="rounded-2xl rounded-tl-md border px-4 py-3 backdrop-blur-sm transition-all"
          style={{
            borderColor: `${msg.colorCode}20`,
            backgroundColor: `${msg.colorCode}06`,
          }}
        >
          <p className="text-[13px] leading-relaxed text-zinc-200 whitespace-pre-wrap break-words">
            {msg.content}
          </p>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   消息渲染分发
   ============================================================ */

const MessageItem = ({ msg }: { msg: Message }) => {
  if (msg.roleType === "host") {
    return <HostBubble msg={msg} />;
  }
  return <ExpertBubble msg={msg} />;
};

/* ============================================================
   TRANSCRIPT PANEL — 主组件
   ============================================================ */

export default function TranscriptPanel({ messages, className = "" }: TranscriptPanelProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const [autoScroll, setAutoScroll] = useState(true);
  const [newBelow, setNewBelow] = useState(false);
  const prevCountRef = useRef(0);

  /* ---- 检测新消息 ---- */
  useEffect(() => {
    if (messages.length > prevCountRef.current) {
      prevCountRef.current = messages.length;
      if (!autoScroll) {
        setNewBelow(true);
      }
    }
  }, [messages, autoScroll]);

  /* ---- 自动滚底：直接设置 scrollTop，避免 smooth scrollIntoView 与流式内容竞争造成抖动 ---- */
  useEffect(() => {
    if (autoScroll && containerRef.current) {
      const el = containerRef.current;
      // 使用 requestAnimationFrame 确保在浏览器绘制前完成，避免布局抖动
      requestAnimationFrame(() => {
        el.scrollTop = el.scrollHeight;
      });
    }
  }, [messages, autoScroll]);

  /* ---- 用户手动滚动检测 ---- */
  const handleScroll = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;

    const threshold = 80; // px from bottom
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < threshold;

    setAutoScroll(atBottom);
    if (atBottom) {
      setNewBelow(false);
    }
  }, []);

  /* ---- 点击“回到底部” ---- */
  const scrollToBottom = useCallback(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    setAutoScroll(true);
    setNewBelow(false);
  }, []);

  return (
    <div className={`relative flex flex-col min-h-0 ${className}`}>
      {/* 消息列表 — 独立滚动 */}
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto scroll-thin py-4 space-y-4"
        style={{ overflowAnchor: "none" }}
      >
        {messages.length === 0 && <EmptyState />}
        {messages.map((msg) => (
          <MessageItem key={msg.id} msg={msg} />
        ))}
        {/* 滚动锚点 */}
        <div ref={bottomRef} />
      </div>

      {/* 浮层：“有新发言”按钮 */}
      {newBelow && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 animate-fade-in-up">
          <button
            onClick={scrollToBottom}
            className="flex items-center gap-2 px-4 py-2 rounded-full bg-amber-500/90 text-zinc-900 text-sm font-medium shadow-lg shadow-amber-500/30 hover:bg-amber-400 transition-all active:scale-95"
          >
            <ChevronDown size={15} strokeWidth={2.5} />
            有新发言
          </button>
        </div>
      )}
    </div>
  );
}

/* ============================================================
   空状态
   ============================================================ */

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[300px] text-zinc-600 space-y-3 select-none animate-fade-in">
      <Mic size={40} className="text-zinc-700" strokeWidth={1} />
      <p className="text-sm">辩论尚未开始</p>
      <p className="text-xs text-zinc-700">主持人开场后将在此展示发言</p>
    </div>
  );
}
