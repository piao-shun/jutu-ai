// Context 用量估算（"量体温"模块：只做估算与告警，不截断、不压缩——那是 3b 的事）。
//
// 估算依据（这是估算，不是精确计数；精确计数需要跑真实 tokenizer，误差 ±20% 可接受）：
// - CJK 字符（\u4e00-\u9fff 汉字基本区、\u3400-\u4dbf 扩展A、\u3000-\u303f 中文标点、
//   \uff00-\uffef 全角形式）在主流 BPE 分词器（DeepSeek / GPT 系）中通常 1 字 ≈ 1 token；
// - 其余字符（英文 / 数字 / 半角符号等）按平均 4 字符 ≈ 1 token，零头向上取整（不足
//   4 个字符的余量按 1 token 计，避免低估）；
// - 每条消息额外 +4 token：role、分隔符等对话结构的固定开销（OpenAI 官方计数经验值）；
// - tool_calls 里每条的 function.arguments 是真实要进入上下文的文本，必须计入；
// - null / undefined / 空串 → 0。
export const CONTEXT_LIMIT_TOKENS = 32000;
export const CONTEXT_WARN_TOKENS = 24000;

export function estimateTokens(text) {
  if (!text) return 0;
  let cjk = 0;
  let other = 0;
  for (const ch of text) {
    if (/[\u4e00-\u9fff\u3400-\u4dbf\u3000-\u303f\uff00-\uffef]/.test(ch)) {
      cjk++;
    } else {
      other++;
    }
  }
  return cjk + Math.ceil(other / 4);
}

export function estimateMessageTokens(message) {
  if (!message) return 0;
  let total = 4;
  total += estimateTokens(message.content);
  if (Array.isArray(message.tool_calls)) {
    for (const tc of message.tool_calls) {
      total += estimateTokens(tc?.function?.arguments);
    }
  }
  return total;
}

export function estimateMessagesTokens(messages) {
  if (!Array.isArray(messages)) return 0;
  return messages.reduce((sum, m) => sum + estimateMessageTokens(m), 0);
}