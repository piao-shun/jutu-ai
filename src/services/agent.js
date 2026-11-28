import { callLLM, buildSystemPrompt } from './llm.js';
import { buildContext, retrieve, formatSources } from './rag.js';
import { TOOL_DEFINITIONS, executeTool } from './tools.js';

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

  const messages = [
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

  while (iteration < MAX_ITERATIONS) {
    iteration++;
    if (onStep) onStep({ phase: 'thinking', iteration });

    let response;
    try {
      response = await callLLM({
        messages,
        tools: TOOL_DEFINITIONS,
        stream: iteration === 1,
        onToken: iteration === 1 ? onToken : undefined,
      });
    } catch (err) {
      // 模型请求重试耗尽（超时/网络异常/服务端故障）：返回降级结果，不把异常抛到界面
      return {
        content: '模型暂时没有响应（超时或网络异常），请稍后重试。',
        sources,
        toolsUsed: executedTools.map((t) => t.name),
        iterations: iteration,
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
      const summary = await callLLM({
        messages: [
          ...messages,
          { role: 'user', content: '请根据以上工具调用结果，给用户一个完整、有帮助的回答。' },
        ],
        stream: true,
        onToken,
      });
      finalContent = summary.content || '';
    }

    if (onStep) onStep({ phase: 'reflecting', iteration });
    const reflection = await reflectOnAnswer(query, finalContent, executedTools);

    return {
      content: finalContent,
      sources,
      toolsUsed: executedTools.map((t) => t.name),
      reflection,
      iterations: iteration,
    };
  }

  return {
    content: '抱歉，处理过程过于复杂，请尝试简化你的问题。',
    sources,
    toolsUsed: executedTools.map((t) => t.name),
    iterations: iteration,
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
    if (e.message === 'NO_API_KEY') {
      return '⚠️ 请先在设置中配置 DeepSeek API Key。点击侧栏设置按钮进行配置。';
    }
    return `抱歉，出了点问题：${e.message}`;
  }
}