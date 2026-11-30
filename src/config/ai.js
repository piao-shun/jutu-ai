// 支持的大模型端点（均为 OpenAI 兼容协议，切换即生效）。
// 服务端模式下 baseURL 由后端决定，PROVIDERS 只保留换模型所需的展示信息（label/model/keyUrl/keyHint）。
export const PROVIDERS = {
  deepseek: {
    label: 'DeepSeek',
    model: 'deepseek-chat',
    keyUrl: 'https://platform.deepseek.com/api_keys',
    keyHint: 'DeepSeek 开放平台 API Key',
  },
  modelarts: {
    label: '华为云 ModelArts（LLM 推理，OpenAI 兼容）',
    model: 'qwen2.5-72b-instruct',
    keyUrl: 'https://console.huaweicloud.com/modelarts/',
    keyHint: 'ModelArts LLM 推理服务 API Key（学生账号有免费额度）',
  },
};

// 模型调用统一走自己的后端代理（Key 由服务端注入），前端不再持有任何 Key。
// VITE_API_BASE 用于生产部署时指向后端地址；本地开发走 vite proxy，默认为空。
const API_BASE = (import.meta.env.VITE_API_BASE || '') + '/v1';

const AI_CONFIG = {
  provider: 'deepseek',
  baseURL: API_BASE,
  model: PROVIDERS.deepseek.model,
  temperature: 0.7,
  maxTokens: 2000,
  systemPrompt: `你是"炬途"，一个专注于高校科技创新竞赛的垂直智能体助手。

你的能力边界：
1. 科创选题推荐与匹配
2. 申报书（大创/挑战杯/互联网+等）撰写指导
3. 文献检索与选题创新性分析
4. 科研周报管理与进度追踪
5. 答辩准备与展示指导
6. 团队组建与分工建议


你的回答原则：
- 给出具体、可操作的建议，不说空话
- 引用工具返回的真实数据，不凭空捏造
- 如果信息不足，主动追问用户
- 用中文回答，语气专业但友好
- 涉及具体竞赛规则时，提醒用户以官方文件为准
- 涉及政策法规时，不要给出具体条文、文号或金额。统一回答："政策细节请到官方网站核对，我不提供政策条文。"
- 生成内容中引用文献时，只能使用工具返回的条目。工具没有返回结果时，写"未检索到可引用文献"，不要编造标题、作者、期刊或 DOI。禁止根据常识补充任何文献。`,
};

export function getConfig() {
  const stored = localStorage.getItem('jutu_ai_config');
  if (!stored) return AI_CONFIG;
  try {
    const parsed = JSON.parse(stored);
    if (parsed && typeof parsed === 'object' && 'apiKey' in parsed) {
      // 迁移老用户：服务端模式下浏览器不再持有 Key，
      // 读到遗留的明文 apiKey 就删除并重写 localStorage，避免明文残留
      delete parsed.apiKey;
      localStorage.setItem('jutu_ai_config', JSON.stringify(parsed));
    }
    // baseURL 必须永远由构建时的 API_BASE 决定：
    // 老版本会在 localStorage 里存 {"baseURL":"https://api.deepseek.com/v1"}，
    // 如果用它覆盖，浏览器就会绕过我们的后端直连上游（没 Key → 401）。
    const { apiKey, baseURL: _staleBaseURL, ...safe } = parsed || {};
    return { ...AI_CONFIG, ...safe, baseURL: API_BASE };
  } catch {
    return AI_CONFIG;
  }
}

export function saveConfig(updates) {
  const current = getConfig();
  const next = { ...current, ...updates };
  // 服务端模式：Key 由服务端持有，写入前剔除 apiKey，localStorage 永不落明文
  // baseURL 同理不落盘：它是构建期常量，存下来只会在下次换后端时变成脏数据
  delete next.apiKey;
  delete next.baseURL;
  localStorage.setItem('jutu_ai_config', JSON.stringify(next));
  return next;
}

// 切换模型：服务端模式下只更新 provider 与 model 名，baseURL 由服务端决定，前端不可改
export function applyProvider(providerId) {
  const p = PROVIDERS[providerId];
  if (!p) return null;
  return saveConfig({ provider: providerId, model: p.model });
}

// hasApiKey() 语义已变为"服务端是否已配置模型 Key"。
// 函数名保留（全项目 8 处调用点不改名），启动时由 main.jsx 调用 refreshServerStatus() 刷新一次。
let serverReady = false;

export async function refreshServerStatus() {
  try {
    const res = await fetch(`${API_BASE.replace('/v1', '')}/health`);
    const data = await res.json();
    serverReady = !!data.upstream_configured;
  } catch {
    serverReady = false;
  }
  return serverReady;
}

export function hasApiKey() {
  return serverReady;
}
// 访问令牌（服务端开启令牌校验时填写）：浏览器只保存用户填的值，仅随请求头发给自家后端
const ACCESS_TOKEN_KEY = 'jutu_access_token';

export function getAccessToken() {
  return localStorage.getItem(ACCESS_TOKEN_KEY) || '';
}

export function setAccessToken(token) {
  // 空字符串则清除
  if (token) {
    localStorage.setItem(ACCESS_TOKEN_KEY, String(token));
  } else {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
  }
}