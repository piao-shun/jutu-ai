// Context 按轮压缩（3b：估算超限时真正动手，确定性截断，不调用模型生成摘要——
// 那会引入新的失败点和费用）。
//
// 协议铁律（违反会 400）：OpenAI 兼容协议要求每条 role:"tool" 的消息必须紧跟在一条
// 带 tool_calls 的 assistant 消息之后，且 tool_call_id 能对应上。因此禁止逐条删除
// tool 消息，必须以"轮"为单位整体替换：一个单元 = 一条带 tool_calls 的 assistant
// + 紧跟其后的全部 tool 消息，要么整体保留，要么整体替换成一条摘要。
import { CONTEXT_LIMIT_TOKENS, estimateMessagesTokens } from './tokenBudget.js';

const DEFAULT_OPTIONS = { keepRecentUnits: 2, headChars: 200, toolChars: 300 };

// 划分单元：
// - system 消息各自成一个单元
// - 一条 assistant 消息 + 紧跟其后的所有 tool 消息 = 一个单元（不可拆，保协议铁律）
// - 其它 user / assistant 文本消息各自成一个单元
export function splitIntoUnits(messages) {
  if (!Array.isArray(messages)) return [];
  const units = [];
  for (const msg of messages) {
    const prevUnit = units[units.length - 1];
    const headMsg = prevUnit?.[0];
    if (msg.role === 'tool') {
      // tool 消息只并入"首条是带 tool_calls 的 assistant"的单元（看单元首条而非末条，
      // 否则第二条及以后的 tool 会被误判为孤儿）；孤儿 tool（理论上不该出现）单独成单元，
      // 压缩时同样整体处理，不产生新的孤儿。
      if (headMsg && headMsg.role === 'assistant' && Array.isArray(headMsg.tool_calls) && headMsg.tool_calls.length > 0) {
        prevUnit.push(msg);
      } else {
        units.push([msg]);
      }
    } else if (msg.role === 'assistant' && Array.isArray(msg.tool_calls) && msg.tool_calls.length > 0) {
      units.push([msg]);
    } else {
      units.push([msg]);
    }
  }
  return units;
}

function truncateText(text, maxChars) {
  if (typeof text !== 'string') return '';
  return text.length > maxChars ? `${text.slice(0, maxChars)}…` : text;
}

// tool 回填内容：普通文本截到 toolChars；若是 JSON 且含 error 字段，error 全文保留
// （错误信息不能压），其余字段省略并标记 omitted。
function summarizeToolContent(content, toolChars) {
  if (typeof content !== 'string' || content.length === 0) return '';
  try {
    const parsed = JSON.parse(content);
    if (parsed && typeof parsed === 'object' && parsed.error !== undefined) {
      return JSON.stringify({ error: parsed.error, omitted: true });
    }
  } catch {
    // 非 JSON：走普通截断
  }
  return truncateText(content, toolChars);
}

function summarizeUnit(unit, roundNo, { headChars, toolChars }) {
  const lines = [`第 ${roundNo} 轮：`];
  for (const msg of unit) {
    if (msg.role === 'assistant' && Array.isArray(msg.tool_calls)) {
      for (const tc of msg.tool_calls) {
        const name = tc?.function?.name || '未知工具';
        lines.push(`调用了 ${name}（参数 ${truncateText(tc?.function?.arguments || '', headChars)}）`);
      }
      if (msg.content) {
        lines.push(`assistant 回复（前 ${headChars} 字）：${truncateText(msg.content, headChars)}`);
      }
    } else if (msg.role === 'tool') {
      lines.push(`工具结果（前 ${toolChars} 字）：${summarizeToolContent(msg.content, toolChars)}`);
    } else if (msg.role === 'user') {
      lines.push(`用户输入（前 ${headChars} 字）：${truncateText(msg.content, headChars)}`);
    } else if (msg.role === 'assistant') {
      lines.push(`assistant 回复（前 ${headChars} 字）：${truncateText(msg.content, headChars)}`);
    } else if (msg.role === 'system') {
      lines.push(`system 提示（前 ${headChars} 字）：${truncateText(msg.content, headChars)}`);
    }
  }
  return lines.join('\n');
}

// 压缩入口。保留策略（options 默认值）：
// - 永远保留第一条 system（系统提示）
// - 永远保留第一条 user（用户最初的问题，常含过敏史等关键约束信息）
// - 永远保留最后 keepRecentUnits 个单元（最近的交互原样保留）
// - 中间其余单元整体替换成一条 system 摘要消息，开头写明"已省略 X 轮交互"
// 未超 CONTEXT_LIMIT_TOKENS 时不做任何压缩，原样返回原数组。
export function compressMessages(messages, options = {}) {
  const { keepRecentUnits, headChars, toolChars } = { ...DEFAULT_OPTIONS, ...options };

  if (!Array.isArray(messages) || estimateMessagesTokens(messages) < CONTEXT_LIMIT_TOKENS) {
    return messages;
  }

  const units = splitIntoUnits(messages);

  // 保护单元：最后 keepRecentUnits 个 + 第一条 system + 第一条 user
  const protectedIndexes = new Set();
  const recentStart = Math.max(0, units.length - keepRecentUnits);
  for (let i = units.length - 1; i >= recentStart; i--) {
    protectedIndexes.add(i);
  }
  const firstSystemIdx = units.findIndex((u) => u[0]?.role === 'system');
  if (firstSystemIdx >= 0) protectedIndexes.add(firstSystemIdx);
  const firstUserIdx = units.findIndex((u) => u.some((m) => m.role === 'user'));
  if (firstUserIdx >= 0) protectedIndexes.add(firstUserIdx);

  const head = [];
  const tail = [];
  const summaryLines = [];
  units.forEach((unit, i) => {
    if (protectedIndexes.has(i)) {
      if (i >= recentStart) {
        tail.push(...unit);
      } else {
        head.push(...unit);
      }
    } else {
      summaryLines.push(summarizeUnit(unit, i + 1, { headChars, toolChars }));
    }
  });

  if (summaryLines.length === 0) {
    // 超限但没有可压单元（全部受保护）：返回等长副本，内容不变
    return [...messages];
  }

  const summaryContent = [
    `[历史摘要] 已省略 ${summaryLines.length} 轮交互：`,
    ...summaryLines,
  ].join('\n');

  return [...head, { role: 'system', content: summaryContent }, ...tail];
}