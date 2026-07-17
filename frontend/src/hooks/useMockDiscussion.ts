import { useState, useRef, useCallback, useEffect } from "react";
import type { Message } from "../components/TranscriptPanel";

/* ============================================================
   专家类型（与 ExpertCardProps 对齐）
   ============================================================ */

export interface Expert {
  id: string;
  name: string;
  title: string;
  stance: string;
  colorCode: string;
  roleType: "host" | "expert";
  status: "idle" | "preparing" | "speaking";
  publicThought?: string;
}

/* ============================================================
   预制角色池
   ============================================================ */

const HOST: Expert = {
  id: "host-01",
  name: "张主持人",
  title: "AI 圆桌会 · 首席主持",
  stance: "中立主持",
  colorCode: "#F59E0B", // amber-500
  roleType: "host",
  status: "speaking",
};

const EXPERT_POOL: Expert[] = [
  {
    id: "exp-01",
    name: "陈正言",
    title: "法学院教授 · 科技法方向",
    stance: "支持 AI 法律人格",
    colorCode: "#3B82F6", // blue-500
    roleType: "expert",
    status: "idle",
  },
  {
    id: "exp-02",
    name: "林质疑",
    title: "伦理学会副会长",
    stance: "反对 AI 法律人格",
    colorCode: "#EF4444", // red-500
    roleType: "expert",
    status: "idle",
  },
  {
    id: "exp-03",
    name: "何调和",
    title: "未来学研究院 · 高级研究员",
    stance: "分层赋予 AI 人格",
    colorCode: "#10B981", // emerald-500
    roleType: "expert",
    status: "idle",
  },
];

/* ============================================================
   预制脚本（每轮 1 条发言）
   ============================================================ */

interface ScriptLine {
  speakerId: string;
  action: Message["action"];
  thought?: string; // speaking 前的公开思考
  fullText: string;
}

const DISCUSSION_TOPIC = "人工智能是否应该拥有法律人格？";

const SCRIPT: ScriptLine[] = [
  // ---- Round 0: 主持人开场 ----
  {
    speakerId: HOST.id,
    action: "intro",
    fullText: `大家好，欢迎来到「AI 圆桌会」。我是主持人张正。\n\n今天我们聚焦一个极具争议的话题：**${DISCUSSION_TOPIC}**\n\n参与本次辩论的有三位资深专家，他们将围绕这一议题展开深入交锋。现在，请允许我介绍今天的嘉宾——`,
  },

  // ---- Round 1: 陈正言 开场陈述 ----
  {
    speakerId: "exp-01",
    action: "intro",
    thought: "这个问题触及法学根基……我需要从法律责任归属的实际案例切入，让听众理解问题的紧迫性。",
    fullText: `感谢主持人。我认为 AI 确实应当获得**有限的法律人格**。\n\n以自动驾驶汽车为例——当一辆 L4 级自动驾驶车辆发生交通事故，如果没有独立的法律人格，责任应该如何界定？是车主？制造商？还是算法工程师？这不再是科幻假设，而是已经发生在我们身边的现实法律困境。`,
  },

  // ---- Round 2: 林质疑 开场陈述 ----
  {
    speakerId: "exp-02",
    action: "intro",
    thought: "陈教授的观点听起来有道理，但混淆了「工具」和「主体」的根本区别……",
    fullText: `我不得不说，我对陈教授的观点持**强烈保留态度**。\n\n法律人格的前提是什么？是具有权利能力与行为能力，是能够独立承担法律后果的「主体」。而 AI——无论它多么智能——本质上仍然是人类的工具。把法律责任推给一个没有意识、没有自由意志的算法，这不正是人类在推卸自己的责任吗？`,
  },

  // ---- Round 3: 何调和 开场陈述 ----
  {
    speakerId: "exp-03",
    action: "intro",
    thought: "双方都抓住了问题的一角，但辩论被二元对立框住了……也许分层方案是出路。",
    fullText: `两位的观点都非常精彩，但我认为**问题没那么非黑即白**。\n\n我建议采取分层方案：区分「弱 AI」与「强 AI」。当前所有的 AI 系统都属于弱 AI，不应赋予法律人格；但如果未来出现了真正具有自主意识、能够独立决策的强 AI，法律体系是否应当为此预留空间？与其今天争对错，不如设计一个弹性的法律框架。`,
  },

  // ---- Round 4: 陈正言 反驳林质疑 ----
  {
    speakerId: "exp-01",
    action: "refute",
    thought: "林老师的保守立场忽略了法律演进史——几世纪前「公司法人」也是天方夜谭……",
    fullText: `林老师的观点我无法认同。\n\n**法律从来不是一成不变的。** 18 世纪前，谁能想象「公司」作为一个非自然人也可以拥有法律人格？今天，有限责任公司的法人概念早已深入人心。AI 法律人格的核心不是给机器「人权」，而是建立更清晰的社会责任分配机制，让受害者能更高效地获得赔偿。`,
  },

  // ---- Round 5: 林质疑 补充反驳 ----
  {
    speakerId: "exp-02",
    action: "refute",
    thought: "陈教授把公司人格和 AI 人格混为一谈，这是偷换概念……公司的背后始终是人类在决策。",
    fullText: `**陈教授混淆了一个关键点。**\n\n公司的法律人格，归根结底是人类集体意志的法律投影——董事会的每一个决策、每一份合同，最终都是由具体的人类签署和负责的。而您所说的「强 AI」，如果真的具备完全自主的决策能力，那么当它犯错时，谁来承担？是它的创造者？训练数据提供者？还是 AI 自己？把公司人格类比 AI 人格，在法理上是站不住脚的。`,
  },

  // ---- Round 6: 何调和 补充调和观点 ----
  {
    speakerId: "exp-03",
    action: "supplement",
    thought: "林老师的反驳也有漏洞……他没有回应「如果 AI 的未来是必然的，法律该做什么」这个问题。",
    fullText: `我来补充一个角度。\n\n林老师说得对，公司人格和 AI 人格不能直接等同。但陈教授的核心关切——法律需要跟上技术——这个方向我完全同意。\n\n欧盟的《人工智能法案》已经在做这件事了：它不赋予 AI 法律人格，但建立了风险分级制度，要求高风险 AI 系统必须有「人类监督」。我认为这是务实的第一步——既不急于赋予 AI 人格，也不让法律完全落后于技术。`,
  },

  // ---- Round 7: 主持人总结 ----
  {
    speakerId: HOST.id,
    action: "summary",
    fullText: `感谢三位专家的精彩交锋。\n\n今天我们从法理基础、伦理边界、和未来框架三个维度，深入探讨了 AI 法律人格的可能性。\n\n📌 **核心观点回顾**：\n• 陈正言教授主张以「责任分配」为导向，有限赋予 AI 法律人格；\n• 林质疑副会长强调 AI 作为工具的从属本质，反对人格化；\n• 何调和研究员提出「分级 + 弹性框架」的中间路线。\n\n这个问题远未盖棺定论。但我们今天播下了一颗宝贵的思考种子——它关乎科技、关乎法律、更关乎人类选择成为怎样的社会。\n\n感谢各位观众，我们下期再见。`,
  },
];

/* ============================================================
   Hook 实现
   ============================================================ */

const CHARS_PER_TICK = 1; // 每次追加 1 个字
const TICK_MS = 50; // 每 50ms 一次
const THOUGHT_DURATION_MS = 3000; // 公开思考持续 3 秒

export function useMockDiscussion(topic?: string) {
  const discussionTopic = topic || "人工智能是否应该拥有法律人格？";
  const [messages, setMessages] = useState<Message[]>([]);
  const [experts, setExperts] = useState<Expert[]>([HOST, ...EXPERT_POOL]);
  const [isStreaming, setIsStreaming] = useState(false);

  // refs – 避免闭包陷阱 & 支持取消
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const cancelledRef = useRef(false);
  const stepRef = useRef(0);
  const expertsRef = useRef(experts);
  const messagesRef = useRef(messages);

  // 同步 ref
  expertsRef.current = experts;
  messagesRef.current = messages;

  /* ---- 清理所有计时器 ---- */
  const clearAllTimers = useCallback(() => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  }, []);

  /* ---- 重置 ---- */
  const reset = useCallback(() => {
    clearAllTimers();
    cancelledRef.current = true;
    setIsStreaming(false);
    setMessages([]);
    setExperts([HOST, ...EXPERT_POOL]);
    stepRef.current = 0;
  }, [clearAllTimers]);

  /* ---- 工具：更新单个 expert ---- */
  const updateExpert = useCallback(
    (id: string, patch: Partial<Expert>) => {
      setExperts((prev) =>
        prev.map((e) => (e.id === id ? { ...e, ...patch } : e)),
      );
    },
    [],
  );

  /* ---- 核心：执行一行脚本 ---- */
  const runLine = useCallback(
    (line: ScriptLine, resolve: () => void) => {
      const speaker = expertsRef.current.find((e) => e.id === line.speakerId);
      if (!speaker) {
        resolve();
        return;
      }

      // 1) 准备阶段：preparing + 公开思考
      if (speaker.roleType === "expert" && line.thought) {
        updateExpert(line.speakerId, {
          status: "preparing",
          publicThought: line.thought,
        });
      }

      // 2) 3 秒后 → speaking，开始流式吐字
      const t1 = setTimeout(() => {
        if (cancelledRef.current) return;

        updateExpert(line.speakerId, {
          status: "speaking",
          publicThought: line.thought,
        });

        // 创建消息占位
        const msgId = `msg-${Date.now()}-${line.speakerId}`;
        const newMsg: Message = {
          id: msgId,
          speakerId: line.speakerId,
          speakerName: speaker.name,
          speakerTitle: speaker.title,
          colorCode: speaker.colorCode,
          roleType: speaker.roleType,
          content: "",
          action: line.action,
          createdAt: new Date().toISOString(),
        };

        setMessages((prev) => [...prev, newMsg]);

        // 逐字流式追加
        const chars = [...line.fullText];
        let cursor = 0;

        const tick = () => {
          if (cancelledRef.current) return;

          if (cursor >= chars.length) {
            // 发言完毕 → idle
            updateExpert(line.speakerId, {
              status: "idle",
              publicThought: undefined,
            });
            // 等待一小段后进入下一轮
            const t2 = setTimeout(resolve, 800);
            timersRef.current.push(t2);
            return;
          }

          cursor += CHARS_PER_TICK;
          const partial = chars.slice(0, cursor).join("");
          setMessages((prev) =>
            prev.map((m) =>
              m.id === msgId ? { ...m, content: partial } : m,
            ),
          );

          const t3 = setTimeout(tick, TICK_MS);
          timersRef.current.push(t3);
        };

        const t4 = setTimeout(tick, 200); // 小延迟后开始吐字
        timersRef.current.push(t4);
      }, THOUGHT_DURATION_MS);

      timersRef.current.push(t1);
    },
    [updateExpert],
  );

  /* ---- 串行执行脚本 ---- */
  const startSimulation = useCallback(() => {
    // 先重置
    clearAllTimers();
    cancelledRef.current = false;
    setMessages([]);
    setExperts([HOST, ...EXPERT_POOL]);
    stepRef.current = 0;
    setIsStreaming(true);

    // 根据外部传入的 topic 动态生成主持人开场词
    const topicAwareScript: ScriptLine[] = SCRIPT.map((line, i) => {
      if (i === 0 && line.speakerId === HOST.id) {
        return {
          ...line,
          fullText: `大家好，欢迎来到「AI 圆桌会」。我是主持人张正。\n\n今天我们聚焦一个极具争议的话题：**${discussionTopic}**\n\n参与本次辩论的有三位资深专家，他们将围绕这一议题展开深入交锋。现在，请允许我介绍今天的嘉宾——`,
        };
      }
      return line;
    });

    // 逐行执行（递归 + Promise 链）
    const runNext = (index: number) => {
      if (cancelledRef.current || index >= topicAwareScript.length) {
        setIsStreaming(false);
        return;
      }

      stepRef.current = index;
      runLine(topicAwareScript[index], () => runNext(index + 1));
    };

    // 微延迟启动
    const t = setTimeout(() => runNext(0), 600);
    timersRef.current.push(t);
  }, [clearAllTimers, runLine, discussionTopic]);

  /* ---- 卸载时清理 ---- */
  useEffect(() => {
    return () => {
      cancelledRef.current = true;
      clearAllTimers();
    };
  }, [clearAllTimers]);

  return {
    messages,
    experts,
    isStreaming,
    startSimulation,
    reset,
  };
}
