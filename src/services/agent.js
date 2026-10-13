import { callLLM, buildSystemPrompt } from './llm.js';
import { buildContext, retrieve, formatSources } from './rag.js';
import { TOOL_DEFINITIONS, executeTool } from './tools.js';

const MAX_ITERATIONS = 6;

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
  let iteration = 0;

  while (iteration < MAX_ITERATIONS) {
    iteration++;
    if (onStep) onStep({ phase: 'thinking', iteration });

    const response = await callLLM({
      messages,
      tools: TOOL_DEFINITIONS,
      stream: iteration === 1,
      onToken: iteration === 1 ? onToken : undefined,
    });

    if (response.tool_calls && response.tool_calls.length > 0) {
      messages.push(response);

      for (const tc of response.tool_calls) {
        const toolName = tc.function.name;
        let toolArgs = {};
        try {
          toolArgs = JSON.parse(tc.function.arguments || '{}');
        } catch {
          // ignore parse error
        }

        if (onToolCall) onToolCall({ name: toolName, args: toolArgs, iteration });

        const result = await executeTool(toolName, toolArgs);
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
    return { quality: 'low', suggestion: '回答过短，可能信息不足' };
  }

  const hasToolData = executedTools.length > 0;
  const answersQuery = answer.length > 50;

  let quality = 'good';
  let suggestion = '';

  if (!answersQuery) {
    quality = 'medium';
    suggestion = '回答可能不够详细';
  }
  if (!hasToolData && query.length > 10) {
    quality = 'medium';
    suggestion = '未使用工具检索，回答可能缺乏数据支撑';
  }

  return { quality, suggestion, hasToolData, answerLength: answer.length };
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