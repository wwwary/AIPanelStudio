import { useState } from "react";
import {
  Zap,
  ChevronLeft,
  RefreshCw,
  Check,
  Loader2,
  AlertCircle,
  Shield,
  Mic,
  User,
} from "lucide-react";
import {
  confirmRoom,
  generateCharacters,
  type Character,
  type Room,
} from "../services/api";

/* ============================================================
   Props
   ============================================================ */

export interface CharacterReviewProps {
  room: Room;
  characters: Character[];
  onConfirm: () => void;
  onRegenerate: (characters: Character[]) => void;
  onBack: () => void;
}

/* ============================================================
   CharacterReview — 审核 AI 生成的角色阵容
   ============================================================ */

export default function CharacterReview({
  room,
  characters,
  onConfirm,
  onRegenerate,
  onBack,
}: CharacterReviewProps) {
  const [loading, setLoading] = useState<"confirm" | "regenerate" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const host = characters.find((c) => c.roleType === "host");
  const experts = characters.filter((c) => c.roleType === "expert");

  /* ---- 确认阵容 ---- */
  const handleConfirm = async () => {
    setLoading("confirm");
    setError(null);
    try {
      await confirmRoom(room.id);
      onConfirm();
    } catch (e) {
      setError(e instanceof Error ? e.message : "确认失败");
    } finally {
      setLoading(null);
    }
  };

  /* ---- 重新生成 ---- */
  const handleRegenerate = async () => {
    setLoading("regenerate");
    setError(null);
    try {
      const result = await generateCharacters(room.id);
      onRegenerate(result.characters);
    } catch (e) {
      setError(e instanceof Error ? e.message : "重新生成失败");
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="h-screen flex flex-col bg-zinc-950 text-zinc-100 overflow-hidden">
      {/* ---- 顶部导航 ---- */}
      <header className="flex-shrink-0 flex items-center justify-between px-5 h-14 border-b border-zinc-800/60 bg-zinc-950/80 backdrop-blur-md">
        <button
          onClick={onBack}
          disabled={loading !== null}
          className="flex items-center gap-1.5 text-sm text-zinc-400 hover:text-zinc-200 transition-colors disabled:opacity-40"
        >
          <ChevronLeft size={17} />
          返回修改
        </button>

        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center">
            <Zap size={13} className="text-zinc-900" strokeWidth={2.5} />
          </div>
          <span className="text-sm font-semibold">
            AI Panel <span className="text-amber-400">Studio</span>
          </span>
        </div>

        <div className="w-20" />
        {/* 占位保持居中 */}
      </header>

      {/* ---- 主内容区 ---- */}
      <main className="flex-1 overflow-y-auto scroll-thin">
        <div className="max-w-4xl mx-auto px-4 py-6 space-y-6 animate-fade-in">
          {/* 话题标题 */}
          <div className="text-center">
            <p className="text-xs font-medium uppercase tracking-widest text-zinc-500 mb-1.5">
              AI 角色阵容
            </p>
            <h2 className="text-lg font-semibold text-zinc-200">{room.topic}</h2>
            <p className="text-[13px] text-zinc-500 mt-1">
              共 {characters.length} 位角色 · 1 名主持人 + {experts.length} 名专家
            </p>
          </div>

          {/* 错误提示 */}
          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-red-500/20 bg-red-500/5 px-4 py-3 max-w-md mx-auto">
              <AlertCircle size={15} className="text-red-400 flex-shrink-0 mt-0.5" />
              <p className="text-[13px] text-red-400/80">{error}</p>
            </div>
          )}

          {/* ---- 主持人卡片（突出显示） ---- */}
          {host && (
            <div>
              <p className="text-[11px] font-medium uppercase tracking-widest text-amber-500/70 mb-3 flex items-center gap-1.5">
                <Shield size={12} />
                主持人
              </p>
              <CharacterCard character={host} highlighted />
            </div>
          )}

          {/* ---- 专家卡片网格 ---- */}
          <div>
            <p className="text-[11px] font-medium uppercase tracking-widest text-zinc-500 mb-3 flex items-center gap-1.5">
              <Mic size={12} />
              辩论专家
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {experts.map((expert) => (
                <CharacterCard key={expert.id} character={expert} />
              ))}
            </div>
          </div>
        </div>
      </main>

      {/* ---- 底部操作栏 ---- */}
      <footer className="flex-shrink-0 border-t border-zinc-800/60 bg-zinc-950/90 backdrop-blur-md px-5 py-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
          <button
            onClick={handleRegenerate}
            disabled={loading !== null}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-zinc-700/50 bg-zinc-800/50 text-sm text-zinc-300 hover:bg-zinc-800 hover:border-zinc-600/60 transition-all disabled:opacity-40"
          >
            {loading === "regenerate" ? (
              <Loader2 size={15} className="animate-spin" />
            ) : (
              <RefreshCw size={15} />
            )}
            重新生成
          </button>

          <button
            onClick={handleConfirm}
            disabled={loading !== null}
            className="flex items-center gap-2.5 px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-zinc-900 text-sm font-semibold hover:from-amber-400 hover:to-orange-400 transition-all shadow-lg shadow-amber-500/20 active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100"
          >
            {loading === "confirm" ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                确认中...
              </>
            ) : (
              <>
                <Check size={16} strokeWidth={2.5} />
                确认并进入演播厅
              </>
            )}
          </button>
        </div>
      </footer>
    </div>
  );
}

/* ============================================================
   角色卡片子组件
   ============================================================ */

interface CharacterCardProps {
  character: Character;
  highlighted?: boolean;
}

function CharacterCard({ character, highlighted }: CharacterCardProps) {
  const { name, title, stance, colorCode, roleType } = character;
  const isHost = roleType === "host";

  return (
    <div
      className={`
        rounded-2xl border p-4 transition-all
        ${highlighted
          ? "border-amber-500/20 bg-amber-500/3"
          : "border-zinc-800/60 bg-zinc-900/70 hover:border-zinc-700/60"
        }
      `}
    >
      <div className="flex items-center gap-3">
        {/* 头像 — 用角色专属颜色 */}
        <div
          className="flex-shrink-0 w-11 h-11 rounded-full flex items-center justify-center text-base font-bold ring-2 ring-offset-2 ring-offset-zinc-950"
          style={{
            backgroundColor: `${colorCode}20`,
            color: colorCode,
            borderColor: `${colorCode}50`,
          }}
        >
          {name.charAt(0)}
        </div>

        {/* 姓名 + 头衔 */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <h3
              className="text-[14px] font-semibold leading-tight truncate"
              style={{ color: colorCode }}
            >
              {name}
            </h3>
            {isHost && (
              <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 flex-shrink-0">
                主持
              </span>
            )}
          </div>
          <p className="text-[11px] text-zinc-500 mt-0.5 truncate flex items-center gap-1">
            <User size={10} />
            {title}
          </p>
        </div>
      </div>

      {/* 立场 Badge */}
      <div className="mt-3 flex items-center gap-2">
        <span
          className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded-full border"
          style={{
            backgroundColor: `${colorCode}12`,
            borderColor: `${colorCode}35`,
            color: colorCode,
          }}
        >
          {isHost ? "🎤" : "💬"} {stance}
        </span>

        {/* 颜色标识圆点 */}
        <span
          className="w-3 h-3 rounded-full flex-shrink-0"
          style={{ backgroundColor: colorCode }}
          title={colorCode}
        />
      </div>
    </div>
  );
}
