import { useState, useCallback } from "react";
import { Zap, Users, Sparkles, Loader2, AlertCircle } from "lucide-react";
import { createRoom, generateCharacters, type Character, type Room } from "../services/api";

/* ============================================================
   Props
   ============================================================ */

export interface RoomSetupProps {
  onGenerated: (room: Room, characters: Character[]) => void;
}

/* ============================================================
   预设话题建议
   ============================================================ */

const TOPIC_SUGGESTIONS = [
  "AI 是否应该拥有法律人格？",
  "全民基本收入是解决贫困的出路吗？",
  "人类应该在 2035 年前登陆火星吗？",
  "远程办公是否应该成为默认工作模式？",
  "基因编辑技术是否应该对公众开放？",
];

/* ============================================================
   RoomSetup — 话题输入 + 专家人数选择
   ============================================================ */

export default function RoomSetup({ onGenerated }: RoomSetupProps) {
  const [topic, setTopic] = useState("");
  const [expertCount, setExpertCount] = useState(3);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = useCallback(async () => {
    const trimmed = topic.trim();
    if (!trimmed) return;

    setLoading(true);
    setError(null);

    try {
      // 1) 创建房间
      const room = await createRoom(trimmed, expertCount);

      // 2) 调用 AI 生成角色阵容
      const result = await generateCharacters(room.id);

      // 3) 传给父组件进入审核阶段
      onGenerated(room, result.characters);
    } catch (e) {
      setError(e instanceof Error ? e.message : "发生未知错误，请重试");
    } finally {
      setLoading(false);
    }
  }, [topic, expertCount, onGenerated]);

  /* ---- 键盘提交 ---- */
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        handleSubmit();
      }
    },
    [handleSubmit],
  );

  return (
    <div className="h-screen flex items-center justify-center bg-zinc-950 p-4">
      <div className="w-full max-w-lg animate-fade-in">
        {/* ---- 品牌 ---- */}
        <div className="flex flex-col items-center mb-10">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-xl shadow-amber-500/20 mb-4">
            <Zap size={28} className="text-zinc-900" strokeWidth={2.5} />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">
            AI Panel <span className="text-amber-400">Studio</span>
          </h1>
          <p className="text-sm text-zinc-500 mt-1.5">
            设定话题，AI 自动生成立场各异的辩论嘉宾
          </p>
        </div>

        {/* ---- 表单卡片 ---- */}
        <div className="rounded-2xl border border-zinc-800/60 bg-zinc-900/70 backdrop-blur-sm p-6 space-y-5">
          {/* 话题输入 */}
          <div>
            <label className="block text-xs font-medium uppercase tracking-widest text-zinc-500 mb-2">
              辩论话题
            </label>
            <textarea
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="输入一个具有争议性的话题，例如：AI 是否应该拥有法律人格？"
              maxLength={200}
              rows={3}
              className="w-full resize-none rounded-xl border border-zinc-700/50 bg-zinc-800/50 px-4 py-3 text-sm text-zinc-200 placeholder:text-zinc-600 outline-none transition-all focus:border-amber-500/40 focus:ring-1 focus:ring-amber-500/20"
              disabled={loading}
            />
            <div className="flex items-center justify-between mt-1.5">
              <span className="text-[11px] text-zinc-600">
                {topic.length}/200
              </span>
            </div>
          </div>

          {/* 话题建议 */}
          <div className="flex flex-wrap gap-1.5">
            {TOPIC_SUGGESTIONS.map((s) => (
              <button
                key={s}
                onClick={() => setTopic(s)}
                disabled={loading}
                className="text-[11px] px-2.5 py-1 rounded-full border border-zinc-700/40 bg-zinc-800/40 text-zinc-400 hover:border-amber-500/20 hover:text-amber-400 hover:bg-amber-500/5 transition-all disabled:opacity-40"
              >
                {s}
              </button>
            ))}
          </div>

          {/* 专家人数 */}
          <div>
            <label className="block text-xs font-medium uppercase tracking-widest text-zinc-500 mb-2">
              专家人数
            </label>
            <div className="flex items-center gap-2">
              {[2, 3, 4, 5, 6, 7, 8].map((n) => (
                <button
                  key={n}
                  onClick={() => setExpertCount(n)}
                  disabled={loading}
                  className={`w-10 h-10 rounded-xl text-sm font-medium transition-all ${
                    expertCount === n
                      ? "bg-amber-500/15 text-amber-400 border border-amber-500/30 shadow-[0_0_12px_rgba(245,158,11,0.1)]"
                      : "bg-zinc-800/50 text-zinc-500 border border-zinc-700/40 hover:border-zinc-600/60 hover:text-zinc-300"
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-zinc-600 mt-1.5 flex items-center gap-1">
              <Users size={11} />
              含 1 名主持人，共 {expertCount + 1} 位角色
            </p>
          </div>

          {/* 错误提示 */}
          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-red-500/20 bg-red-500/5 px-4 py-3">
              <AlertCircle size={15} className="text-red-400 flex-shrink-0 mt-0.5" />
              <p className="text-[13px] text-red-400/80">{error}</p>
            </div>
          )}

          {/* 提交按钮 */}
          <button
            onClick={handleSubmit}
            disabled={loading || !topic.trim()}
            className="flex items-center justify-center gap-2.5 w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-zinc-900 text-sm font-semibold hover:from-amber-400 hover:to-orange-400 transition-all shadow-lg shadow-amber-500/20 active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100"
          >
            {loading ? (
              <>
                <Loader2 size={17} className="animate-spin" />
                AI 正在生成角色阵容...
              </>
            ) : (
              <>
                <Sparkles size={17} />
                生成角色阵容
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
