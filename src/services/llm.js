import { getConfig } from '../config/ai.js';

export async function callLLM({ messages, tools, temperature, stream, onToken }) {
  const config = getConfig();
  if (!config.apiKey) {
    throw new Error('NO_API_KEY');
  }

  const body = {
    model: config.model,
    messages,
    temperature: temperature ?? config.temperature,
    max_tokens: config.maxTokens,
    stream: stream ?? false,
  };
  if (tools && tools.length > 0) {
    body.tools = tools;
    body.tool_choice = 'auto';
  }

  const response = await fetch(`${config.baseURL}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errText = await response.text();
    let errJson;
    try { errJson = JSON.parse(errText); } catch { errJson = null; }
    
    const friendlyErrors = {
      401: 'API Key 无效，请检查配置',
      402: 'API 余额不足，已自动切换到离线模式',
      429: '请求过于频繁，请稍后再试',
      500: 'AI 服务暂时不可用，已切换到离线模式',
      503: 'AI 服务繁忙，已切换到离线模式',
    };
    
    const friendlyMsg = friendlyErrors[response.status] || `AI 服务异常 (${response.status})`;
    const error = new Error(friendlyMsg);
    error.statusCode = response.status;
    error.shouldFallback = [402, 500, 503].includes(response.status);
    throw error;
  }

  if (stream) {
    return handleStream(response, onToken);
  }

  const data = await response.json();
  return data.choices[0].message;
}

async function handleStream(response, onToken) {
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let fullContent = '';
  let toolCalls = [];

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || !trimmed.startsWith('data: ')) continue;
      const jsonStr = trimmed.slice(6);
      if (jsonStr === '[DONE]') continue;

      try {
        const chunk = JSON.parse(jsonStr);
        const delta = chunk.choices[0]?.delta;
        if (delta?.content) {
          fullContent += delta.content;
          if (onToken) onToken(delta.content);
        }
        if (delta?.tool_calls) {
          for (const tc of delta.tool_calls) {
            const idx = tc.index || 0;
            if (!toolCalls[idx]) {
              toolCalls[idx] = { id: tc.id, type: 'function', function: { name: '', arguments: '' } };
            }
            if (tc.function?.name) toolCalls[idx].function.name += tc.function.name;
            if (tc.function?.arguments) toolCalls[idx].function.arguments += tc.function.arguments;
          }
        }
      } catch {
        // skip invalid
      }
    }
  }

  return {
    role: 'assistant',
    content: fullContent || null,
    tool_calls: toolCalls.length > 0 ? toolCalls : undefined,
  };
}

export function buildSystemPrompt(userProfile) {
  const config = getConfig();
  let prompt = config.systemPrompt;

  if (userProfile && userProfile.name) {
    prompt += `\n\n当前用户信息：`;
    if (userProfile.name) prompt += `\n- 姓名：${userProfile.name}`;
    if (userProfile.school) prompt += `\n- 学校：${userProfile.school}`;
    if (userProfile.major) prompt += `\n- 专业：${userProfile.major}`;
    if (userProfile.grade) prompt += `\n- 年级：${userProfile.grade}`;
    if (userProfile.interests && userProfile.interests.length > 0) {
      prompt += `\n- 兴趣方向：${userProfile.interests.join('、')}`;
    }
    if (userProfile.experiences && userProfile.experiences.length > 0) {
      prompt += `\n- 过往经验：${userProfile.experiences.map(e => `${e.name}(${e.role},${e.year})`).join('；')}`;
    }
    prompt += `\n\n请基于用户背景给出个性化建议。`;
  }

  return prompt;
}