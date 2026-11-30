import { callLLM, buildSystemPrompt } from './llm.js';
import { buildContext, retrieve, formatSources } from './rag.js';
import { TOOL_DEFINITIONS, executeTool } from './tools.js';
import { CONTEXT_LIMIT_TOKENS, CONTEXT_WARN_TOKENS, estimateMessagesTokens } from './tokenBudget.js';
import { compressMessages } from './contextCompress.js';

const MAX_ITERATIONS = 6;

// stableStringify：递归按 key 排序后 JSON.stringify，保证 {a:1,b:2} 与 {b:2,a:1} 序列化结果相同，
// 用于重复工具调用的指纹比较（纯函数，独立导出方便单测）。
export function stableStringify(value) {
  if (value === undefined) return 'null';
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  const keys = Object.keys(value).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${stableStringify(value[k])}`).join(',')}}`;
}

// 工具调用指纹：同名工具 + 相同参数（与 key 顺序无关）视为同一次调用
export function toolCallFingerprint(name, args) {
  return `${name}::${stableStringify(args || {})}`;
}

export async function runAgent({ query, chatHistory, userProfile, onStep, onToken, onToolCall, onToolResult }) {
  const systemPrompt = buildSystemPrompt(userProfile);
  const ragContext = buildContext(query);
  const ragDocs = retrieve(query, 5);
  const sources = formatSources(ragDocs);

  let messages = [
    { role: 'system', content: systemPrompt + ragContext },
    ...chatHistory.slice(-10).map((m) => ({
      role: m.role === 'ai' ? 'assistant' : 'user',
      content: m.content,
    })),
    { role: 'user', content: query },
  ];

  const executedTools = [];
  const fingerprintCounts = new Map();
  let iteration = 0;
  let lastEstimate = 0;
  let contextWarned = false;
  // 3b 压缩状态：整个会话只压一次；before/afterTokens 记录压缩前后的估算值
  let compressedOnce = false;
  // B3：summarizing 失败时标 degraded（回退已有工具结果，不丢整个回答）
  let summarizingDegraded = false;
  let beforeTokens = 0;
  let afterTokens = 0;

  while (iteration < MAX_ITERATIONS) {
    iteration++;

    // Context 用量"量体温"：每轮开头估算一次 messages。
    // 达到告警阈值时用标志位保证整个会话只 console.warn 一次，避免每轮刷屏。
    lastEstimate = estimateMessagesTokens(messages);
    if (!contextWarned && lastEstimate >= CONTEXT_WARN_TOKENS) {
      contextWarned = true;
      console.warn(`[context] 估算 ${lastEstimate} tokens，接近上限 ${CONTEXT_LIMIT_TOKENS}`);
    }

    // 3b 压缩：估算达到 LIMIT 且本会话还没压过时，按"轮"为单位压缩一次。
    // compressMessages 返回新数组（不动调用方传入的原数组）；整单元替换保证 tool
    // 消息永远紧跟对应的 assistant(tool_calls)，不产生孤儿 tool。压完重新估算一次。
    if (!compressedOnce && lastEstimate >= CONTEXT_LIMIT_TOKENS) {
      beforeTokens = lastEstimate;
      messages = compressMessages(messages);
      afterTokens = estimateMessagesTokens(messages);
      lastEstimate = afterTokens;
      compressedOnce = true;
    }

    if (onStep) onStep({ phase: 'thinking', iteration });

    let response;
    try {
      response = await callLLM({
        messages,
        tools: TOOL_DEFINITIONS,
        stream: iteration === 1,
        onToken: iteration === 1 ? onToken : undefined,
        onUsage: (usage) => {
          // 用 API 返回的真实 usage 校准估算。口径说明：total_tokens 含本次输出 token，
          // lastEstimate 只统计请求前的 messages，偏差数字仅供参考（校准目的，非严格等价）。
          // 用 console.debug 而非 log：校准信息不能刷生产控制台。
          if (typeof usage?.total_tokens !== 'number') return;
          const diffPct = ((usage.total_tokens - lastEstimate) / usage.total_tokens) * 100;
          const sign = diffPct >= 0 ? '+' : '';
          console.debug(`[context] 估算 ${lastEstimate} / 实际 ${usage.total_tokens} tokens（偏差 ${sign}${diffPct.toFixed(1)}%）`);
        },
      });
    } catch (err) {
      // 访问令牌与限流错误不是服务故障，不能降级吞掉——llm.js 标记 expose 的直接抛给界面展示人话
      if (err.expose) throw err;
      // shouldFallback（余额不足/服务故障）同样不能吞成"网络异常"——上层 AIAssistant
      // 会 catch 它并降级到离线规则回答（显示"已切换到离线模式"）
      if (err.shouldFallback) throw err;
      // 模型请求重试耗尽（超时/网络异常/服务端故障）：返回降级结果，不把异常抛到界面
      return {
        content: '模型暂时没有响应（超时或网络异常），请稍后重试。',
        sources,
        toolsUsed: executedTools.map((t) => t.name),
        iterations: iteration,
        contextTokens: lastEstimate,
        compressed: compressedOnce,
        beforeTokens,
        afterTokens,
        degraded: summarizingDegraded,
      };
    }

    if (response.tool_calls && response.tool_calls.length > 0) {
      messages.push(response);

      for (const tc of response.tool_calls) {
        const toolName = tc.function.name;
        let toolArgs = {};
        let argError = '';

        try {
          const parsedArgs = JSON.parse(tc.function.arguments || '{}');
          if (parsedArgs && typeof parsedArgs === 'object' && !Array.isArray(parsedArgs)) {
            toolArgs = parsedArgs;
          } else {
            argError = '参数不是 JSON 对象';
          }
        } catch (err) {
          argError = `参数不是合法 JSON（${err.message}）`;
        }

        // 重复调用检测：同一指纹（工具名 + 参数，与 key 顺序无关）累计计数，不同指纹互不影响。
        // 第 1 次正常执行；第 2 次拦截并回填错误，把判断权交回模型；第 3 次直接降级中断循环。
        // 参数解析失败时 toolArgs 恒为空对象，指纹必须改用原始参数串（__raw），
        // 否则三种不同的非法参数会被当成同一次调用，第 3 次误触发中断。
        const fingerprint = toolCallFingerprint(
          toolName,
          argError ? { __raw: tc.function.arguments } : toolArgs
        );
        const callCount = (fingerprintCounts.get(fingerprint) || 0) + 1;
        fingerprintCounts.set(fingerprint, callCount);

        if (callCount >= 3) {
          // 同一指纹累计到第 3 次：结束循环，走降级返回，不再给模型继续空转的机会
          return {
            content: '检测到重复调用，已中断。请尝试换个说法重新提问。',
            sources,
            toolsUsed: executedTools.map((t) => t.name),
            iterations: iteration,
            contextTokens: lastEstimate,
            compressed: compressedOnce,
            beforeTokens,
            afterTokens,
            degraded: summarizingDegraded,
          };
        }

        if (onToolCall) onToolCall({ name: toolName, args: toolArgs, iteration });

        let result;
        if (argError) {
          // 参数不合法时不要硬调：把问题回填给模型，让它自己改参数重来
          result = { error: `工具 ${toolName} 的参数不合法：${argError}。请修正参数后重新调用。` };
        } else if (callCount === 2) {
          // 第 2 次出现同一指纹：不再执行该工具，回填错误交还模型
          result = {
            error: `重复调用：工具 ${toolName} 与参数 ${stableStringify(toolArgs)} 上一轮已执行过。请改用其他工具，或基于已有信息直接回答。`,
          };
        } else {
          try {
            result = await executeTool(toolName, toolArgs);
          } catch (err) {
            // 工具抛错不要炸掉整个循环：回填错误，让模型换工具或直接回答
            result = {
              error: `工具 ${toolName} 执行失败：${err.message}。可以换一个工具，或基于已有信息回答。`,
            };
          }
        }

        executedTools.push({ name: toolName, args: toolArgs, result });

        if (onToolResult) onToolResult({ name: toolName, result, iteration });

        messages.push({
          role: 'tool',
          tool_call_id: tc.id,
          content: JSON.stringify(result),
        });
      }
      continue;
    }

    let finalContent = response.content || '';

    if (iteration > 1 && !finalContent) {
      if (onStep) onStep({ phase: 'summarizing', iteration });
      // B3：summarizing 失败不能让整个回答丢失——但只有"一个字都没输出"的失败才降级。
      // 注：summarizing 也是流式（stream: true + onToken），中途失败时 UI 已有半截内容，
      // 降级会"半截+全文"重复——这类失败原样抛给上层（AIAssistant 显示"回复中断"文案）。
      try {
        const summary = await callLLM({
          messages: [
            ...messages,
            { role: 'user', content: '请根据以上工具调用结果，给用户一个完整、有帮助的回答。' },
          ],
          stream: true,
          onToken,
        });
        finalContent = summary.content || '';
      } catch (err) {
        // 已经流式输出过内容 → 不许再拼降级文案（否则"半截+全文"重复），
        // 直接抛给上层，让 UI 显示"回复中断（已输出 N 字）"
        if (err.__emitted) throw err;
        // 用户主动中止 → 不算失败，原样抛出，不要显示"整理失败"
        if (err.name === 'AbortError') throw err;
        // 一个字都没输出的失败 → 走降级
        const toolInfo = executedTools
          .filter((t) => t.result && !t.result.error)
          .slice(0, 3)
          .map((t) => `- 【${t.name}】${JSON.stringify(t.result).slice(0, 150)}`)
          .join('\n');
        finalContent = toolInfo
          ? `模型整理回答失败，以下为本次已检索到的信息：\n\n${toolInfo}`
          : '模型整理回答失败，请稍后重试。';
        summarizingDegraded = true;
      }
    }

    if (onStep) onStep({ phase: 'reflecting', iteration });
    const reflection = await reflectOnAnswer(query, finalContent, executedTools);

    return {
      content: finalContent,
      sources,
      toolsUsed: executedTools.map((t) => t.name),
      reflection,
      iterations: iteration,
      contextTokens: lastEstimate,
      compressed: compressedOnce,
      beforeTokens,
      afterTokens,
      degraded: summarizingDegraded,
    };
  }

  return {
    content: '抱歉，处理过程过于复杂，请尝试简化你的问题。',
    sources,
    toolsUsed: executedTools.map((t) => t.name),
    iterations: iteration,
    contextTokens: lastEstimate,
    compressed: compressedOnce,
    beforeTokens,
    afterTokens,
    degraded: summarizingDegraded,
  };
}

async function reflectOnAnswer(query, answer, executedTools) {
  if (!answer || answer.length < 20) {
    return { quality: 'low', suggestion: '回答过短，可能信息不足', hasToolData: false, answerLength: answer?.length || 0, keywordCoverage: 0 };
  }

  const hasToolData = executedTools.length > 0;
  const answerLen = answer.length;

  const queryTokens = query.toLowerCase().split(/\s+/).filter((t) => t.length > 1);
  const answerLower = answer.toLowerCase();
  const matchedTokens = queryTokens.filter((t) => answerLower.includes(t));

  const queryBigrams = [];
  const qLower = query.toLowerCase();
  for (let i = 0; i < qLower.length - 1; i++) {
    const bg = qLower.slice(i, i + 2);
    if (/[\u4e00-\u9fa5]/.test(bg)) queryBigrams.push(bg);
  }
  const matchedBigrams = queryBigrams.filter((bg) => answerLower.includes(bg));
  const bigramCoverage = queryBigrams.length > 0 ? matchedBigrams.length / queryBigrams.length : 0;
  const keywordCoverage = queryTokens.length > 0
    ? Math.max(matchedTokens.length / queryTokens.length, bigramCoverage)
    : bigramCoverage;

  const hasStructure = /[\n\r]\s*([•·\-\*\d]+[.)、])/.test(answer) || answer.includes('**');
  const hasSources = answer.includes('来源') || answer.includes('参考') || answer.includes('根据');


  let score = 0;
  if (answerLen > 50) score += 1;
  if (answerLen > 200) score += 1;
  if (hasToolData) score += 2;
  if (keywordCoverage > 0.3) score += 1;
  if (keywordCoverage > 0.6) score += 1;
  if (hasStructure) score += 1;
  if (hasSources) score += 1;

  let quality, suggestion;
  if (score >= 6) {
    quality = 'good';
    suggestion = '';
  } else if (score >= 3) {
    quality = 'medium';
    const gaps = [];
    if (!hasToolData) gaps.push('未使用工具检索');
    if (keywordCoverage <= 0.3) gaps.push('回答未充分覆盖问题关键词');
    if (!hasStructure) gaps.push('回答缺乏结构化排版');
    suggestion = gaps.join('；') || '回答可以更详细';
  } else {
    quality = 'low';
    suggestion = '回答质量不足，建议补充工具检索和详细说明';
  }

  return { quality, suggestion, hasToolData, answerLength: answerLen, keywordCoverage: Math.round(keywordCoverage * 100) / 100, hasStructure, hasSources, score };
}

export async function quickAsk(query, userProfile) {
  try {
    const systemPrompt = buildSystemPrompt(userProfile);
    const ragContext = buildContext(query);

    const response = await callLLM({
      messages: [
        { role: 'system', content: systemPrompt + ragContext },
        { role: 'user', content: query },
      ],
      stream: false,
    });

    return response.content || '';
  } catch (e) {
    // 服务端模式下前端不再持有 Key，llm.js 也不会抛 NO_API_KEY，故此处无特判。
    return `抱歉，出了点问题：${e.message}`;
  }
}