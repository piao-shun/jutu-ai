import { getConfig, getAccessToken } from '../config/ai.js';

// 单次模型请求的超时上限（毫秒）。callLLM 的 timeoutMs 参数默认取此值，
// 仅为测试方便提供覆盖入口，生产调用方无需传参。
export const LLM_TIMEOUT_MS = 60000;

// 可重试的 HTTP 状态码：429 限流与 5xx 服务端临时故障。
// 400/401/403/404 属于参数错误、key 错误、无权限等确定性问题，重试也不会成功。
const RETRYABLE_STATUS = [429, 500, 502, 503, 504];

export async function callLLM({ messages, tools, temperature, stream, onToken, onUsage, timeoutMs = LLM_TIMEOUT_MS }) {
  // 服务端模式：Key 由后端注入，前端不再持有/检查 apiKey
  const config = getConfig();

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

  // 单次请求尝试：每次都 new 一个独立的 AbortController 并独立计时（fetch 的 signal 真正取消请求），
  // 无论成功失败都在 finally 里 clearTimeout，避免计时器泄漏。
  async function attempt() {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(`${config.baseURL}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          // 服务端开启访问令牌校验时，前端随请求头带上（值存在浏览器本地，只发给自家后端）
          ...(getAccessToken() ? { 'X-Access-Token': getAccessToken() } : {}),
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      if (!response.ok) {
        const errText = await response.text();
        let errJson;
        try { errJson = JSON.parse(errText); } catch { errJson = null; }

        // 后端代理的结构化错误（{"error":{"code","message"}}）：转成人话并标记 expose，
        // agent.js 的降级分支会放行 expose 错误直接到界面（令牌/限流不是服务故障，不能吞）
        const errField = errJson && errJson.error;
        const errCode = errField && typeof errField === 'object' ? errField.code : undefined;
        const errMsg = errField && typeof errField === 'object' ? errField.message : undefined;
        if (errCode === 'TOKEN_REQUIRED' || errCode === 'TOKEN_INVALID') {
          const error = new Error('需要访问令牌，请在设置 → 高级中填写');
          error.expose = true;
          throw error;
        }
        if (errCode === 'RATE_LIMITED') {
          // 限流：直接展示后端 message（含等待秒数），不自动重试（窗口没滑走，重试也是 429）
          const error = new Error(errMsg || '请求太频繁，请稍后再试');
          error.expose = true;
          error.statusCode = response.status;
          throw error;
        }

        const friendlyErrors = {
          401: '服务端模型 Key 无效，请联系站点管理员',
          402: 'API 余额不足，已自动切换到离线模式',
          429: '请求过于频繁，请稍后再试',
          500: 'AI 服务暂时不可用，已切换到离线模式',
          503: 'AI 服务繁忙，已切换到离线模式',
        };

        const friendlyMsg = friendlyErrors[response.status] || `AI 服务异常 (${response.status})`;
        const error = new Error(friendlyMsg);
        error.statusCode = response.status;
        error.shouldFallback = [402, 500, 503].includes(response.status);
        error.retryable = RETRYABLE_STATUS.includes(response.status);
        throw error;
      }

      if (stream) {
        return await handleStream(response, onToken);
      }

      const data = await response.json();
      // 非流式路径：把 API 返回的真实 usage 交给 onUsage 回调（用于校准估算）；
      // 流式路径没有 usage，不调用（onUsage 允许为 undefined，不改变返回结构）。
      if (onUsage && data.usage) {
        onUsage(data.usage);
      }
      return data.choices[0].message;
    } catch (err) {
      // B1：已经向 UI 输出过内容，就不许整体重试（否则"半截+全文"重复）；
      // 文案改为"回复中断"，与未输出的超时/网络失败区分开
      if (err.__emitted) {
        err.expose = true;
        err.retryable = false;
        err.code = 'STREAM_INTERRUPTED';
        err.message = `回复中断（已输出 ${err.__emittedLength} 字），请重新发送`;
        throw err;
      }
      if (err.name === 'AbortError') {
        // fetch / 流式读取被 abort 打断：转成明确的超时错误，并标记可重试
        const timeoutError = new Error(`模型请求超时（${timeoutMs}ms）`);
        timeoutError.retryable = true;
        throw timeoutError;
      }
      if (err instanceof TypeError) {
        // 网络错误（如 TypeError: Failed to fetch）：错误对象原样上抛，仅标记可重试
        err.retryable = true;
        throw err;
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  try {
    return await attempt();
  } catch (err) {
    if (!err.retryable) throw err;
    // 重试说明：这里重试的是"这一次模型调用"（重新发起一次相同的 HTTP 请求），
    // 不会重放 agent.js 中已经执行过的工具——工具执行发生在 callLLM 成功返回之后，
    // 因此重试没有任何业务副作用。
    // 重试前等待 500ms；attempt 内部会重新 new AbortController 并重新计时，不复用已被 abort 的那个。
    await new Promise((resolve) => setTimeout(resolve, 500));
    return await attempt();
  }
}

async function handleStream(response, onToken) {
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let fullContent = '';
  let toolCalls = [];
  // B1：记录是否已向 UI 输出过 token——已输出后再失败，整体重试会导致"半截+全文"重复
  let emitted = false;

  try {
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
            if (onToken) {
              onToken(delta.content);
              emitted = true;
            }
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
  } catch (err) {
    // B1：把"是否已输出 / 已输出字数"挂到错误上，attempt() 的 catch 据此决定是否可重试
    err.__emitted = emitted;
    err.__emittedLength = fullContent.length;
    throw err;
  } finally {
    // B1：无论正常读完还是中途失败，都显式释放底层流（cancel 幂等，
    // 流已关闭时会 reject，吞掉即可），避免连接等 GC
    try {
      await reader.cancel();
    } catch {
      // 吞掉：流已关闭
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
    if (userProfile.experiences && userProfile.experiences.length > 0) {
      prompt += `\n- 过往经验：${userProfile.experiences.map(e => `${e.name}(${e.role},${e.year})`).join('；')}`;
    }
    prompt += `\n\n请基于用户背景给出个性化建议。`;
  }

  return prompt;
}