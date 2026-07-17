import { useMemo } from "react";
import { Mic, MicOff, Brain, Quote } from "lucide-react";

/* ============================================================
   Props
   ============================================================ */

export interface ExpertCardProps {
  id: string;
  name: string;
  title: string;
  stance: string;
  colorCode: string; // e.g. "#E53E3E"
  status: "idle" | "preparing" | "speaking";
  publicThought?: string;
}

/* ============================================================
   状态 → 配置映射（避免 render 内重复计算）
   ============================================================ */

interface StatusStyle {
  card: string;
  avatarRing: string;
  badge: string;
  glow: string;
}

function useStatusStyle(status: ExpertCardProps["status"]): StatusStyle {
  return useMemo(() => {
    switch (status) {
      case "speaking":
        return {
          card: "opacity-100",
          avatarRing: "ring-[3px] ring-offset-2 ring-offset-zinc-950",
          badge:
            "bg-red-500/15 text-red-400 border-red-500/25 shadow-[0_0_10px_rgba(239,68,68,0.15)]",
          glow: "animate-glow-pulse",
        };
      case "preparing":
        return {
          card: "opacity-90",
          avatarRing: "ring-2 ring-offset-2 ring-offset-zinc-950",
          badge:
            "bg-amber-500/10 text-amber-400 border-amber-500/20 shadow-[0_0_8px_rgba(245,158,11,0.1)]",
          glow: "animate-pulse",
        };
      case "idle":
      default:
        return {
          card: "opacity-50 grayscale",
          avatarRing: "ring-1 ring-offset-1 ring-offset-zinc-950",
          badge: "bg-zinc-800/80 text-zinc-500 border-zinc-700/40",
          glow: "",
        };
    }
  }, [status]);
}

/* ============================================================
   声波动画（speaking 状态）
   ============================================================ */

function SoundBars({ color }: { color: string }) {
  return (
    <div className="flex items-end gap-[3px] h-4">
      {[0.4, 0.7, 1, 0.5, 0.8].map((scale, i) => (
        <span
          key={i}
          className="w-[3px] rounded-full animate-sound-bar"
          style={{
            backgroundColor: color,
            animationDelay: `${i * 0.12}s`,
            height: `${scale * 100}%`,
            // animate-sound-bar 定义在 index.css 中
          }}
        />
      ))}
    </div>
  );
}

/* ============================================================
   思考气泡（preparing 状态）
   ============================================================ */

function ThoughtBubble({ text }: { text: string }) {
  if (!text) return null;

  return (
    <div className="relative mt-2.5 animate-fade-in-up">
      {/* 气泡尖角 */}
      <div className="absolute -top-1.5 left-3 w-3 h-3 bg-amber-950/60 border-l border-t border-amber-500/15 rotate-45" />
      {/* 气泡主体 */}
      <div className="rounded-xl bg-amber-950/30 border border-amber-500/15 px-3 py-2.5 backdrop-blur-sm">
        <div className="flex items-start gap-1.5">
          <Brain size={12} className="text-amber-500/60 flex-shrink-0 mt-0.5" />
          <p className="text-[11px] leading-relaxed text-amber-400/70 italic">
            {text}
          </p>
        </div>
        {/* 打字机光标 */}
        <span className="inline-block w-1.5 h-3.5 bg-amber-400/70 ml-0.5 animate-blink align-text-bottom rounded-sm" />
      </div>
    </div>
  );
}

/* ============================================================
   发言高亮框（speaking 状态）
   ============================================================ */

function SpeechHighlight({ text, color }: { text: string; color: string }) {
  if (!text) return null;

  return (
    <div className="relative mt-2.5 animate-fade-in-up">
      <div className="absolute -top-1.5 left-3 w-3 h-3 border-l border-t rotate-45 rounded-tl-sm"
        style={{ backgroundColor: `${color}12`, borderColor: `${color}30` }} />
      <div
        className="rounded-xl px-3 py-2.5 backdrop-blur-sm border"
        style={{
          backgroundColor: `${color}10`,
          borderColor: `${color}25`,
        }}
      >
        <div className="flex items-start gap-1.5">
          <Quote size={12} className="flex-shrink-0 mt-0.5" style={{ color: `${color}99` }} />
          <p className="text-[11px] leading-relaxed italic" style={{ color: `${color}CC` }}>
            {text}
          </p>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   状态图标
   ============================================================ */

function StatusIcon({ status, color }: { status: ExpertCardProps["status"]; color: string }) {
  switch (status) {
    case "speaking":
      return <SoundBars color={color} />;
    case "preparing":
      return (
        <div className="flex items-center gap-1.5">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-400" />
          </span>
          <span className="text-[10px] text-amber-400/80 font-medium">思考中</span>
        </div>
      );
    case "idle":
    default:
      return (
        <div className="flex items-center gap-1.5">
          <MicOff size={10} className="text-zinc-600" />
          <span className="text-[10px] text-zinc-600">待机</span>
        </div>
      );
  }
}

/* ============================================================
   Badge — 立场标签
   ============================================================ */

function StanceBadge({ stance, status, color }: { stance: string; status: ExpertCardProps["status"]; color: string }) {
  const base =
    "text-[10px] font-medium px-2 py-0.5 rounded-full border whitespace-nowrap transition-all duration-300";

  if (status === "speaking") {
    return (
      <span className={base} style={{ backgroundColor: `${color}18`, borderColor: `${color}40`, color }}>
        {stance}
      </span>
    );
  }
  if (status === "preparing") {
    return <span className={`${base} bg-amber-500/10 text-amber-400 border-amber-500/20`}>{stance}</span>;
  }
  return <span className={`${base} bg-zinc-800/80 text-zinc-500 border-zinc-700/40`}>{stance}</span>;
}

/* ============================================================
   EXPERT CARD — 主组件
   ============================================================ */

export default function ExpertCard({
  name,
  title,
  stance,
  colorCode,
  status,
  publicThought,
}: ExpertCardProps) {
  const s = useStatusStyle(status);

  return (
    <div
      className={`
        relative rounded-2xl border bg-zinc-900/80 backdrop-blur-sm p-3.5
        transition-all duration-500 ease-out cursor-pointer select-none
        hover:border-zinc-700/60
        ${s.card}
        ${s.glow}
      `}
      style={{
        borderColor: status === "speaking" ? `${colorCode}50` : undefined,
        boxShadow:
          status === "speaking"
            ? `0 0 20px ${colorCode}18, 0 0 60px ${colorCode}08`
            : undefined,
      }}
    >
      {/* ---- 头像 + 信息 ---- */}
      <div className="flex items-center gap-2.5">
        {/* 头像 */}
        <div
          className={`relative flex-shrink-0 w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold transition-all duration-500 ${s.avatarRing}`}
          style={{
            backgroundColor:
              status === "idle"
                ? "rgb(39 39 42)"
                : `${colorCode}20`,
            color: status === "idle" ? "rgb(113 113 122)" : colorCode,
            borderColor: status === "speaking" ? colorCode : status === "preparing" ? `${colorCode}60` : "rgb(63 63 70)",
            // ring color
            ...(status !== "idle" ? { ["--tw-ring-color" as string]: colorCode } : {}),
          }}
        >
          {name.charAt(0)}
        </div>

        {/* 姓名 + 头衔 */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <h4
              className="text-[13px] font-semibold leading-tight truncate transition-colors duration-300"
              style={{ color: status === "idle" ? "rgb(161 161 170)" : colorCode }}
            >
              {name}
            </h4>
            {/* speaking 时专属麦克风图标 */}
            {status === "speaking" && (
              <Mic size={11} className="flex-shrink-0 text-red-400 animate-pulse" />
            )}
          </div>
          <p className="text-[11px] text-zinc-500 mt-0.5 truncate leading-tight">
            {title}
          </p>
        </div>
      </div>

      {/* ---- 立场 Badge + 状态图标 ---- */}
      <div className="flex items-center justify-between mt-2.5">
        <StanceBadge stance={stance} status={status} color={colorCode} />
        <StatusIcon status={status} color={colorCode} />
      </div>

      {/* ---- 底部：公开思考 / 发言内容 ---- */}
      {status === "preparing" && publicThought && (
        <ThoughtBubble text={publicThought} />
      )}
      {status === "speaking" && publicThought && (
        <SpeechHighlight text={publicThought} color={colorCode} />
      )}
    </div>
  );
}
