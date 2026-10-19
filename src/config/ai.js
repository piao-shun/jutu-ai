// 支持的大模型端点（均为 OpenAI 兼容协议，切换即生效）
export const PROVIDERS = {
  deepseek: {
    label: 'DeepSeek',
    baseURL: 'https://api.deepseek.com/v1',
    model: 'deepseek-chat',
    keyUrl: 'https://platform.deepseek.com/api_keys',
    keyHint: 'DeepSeek 开放平台 API Key',
  },
  modelarts: {
    label: '华为云 ModelArts（LLM 推理，OpenAI 兼容）',
    baseURL: 'https://api.modelarts.gov.cn/v1',
    model: 'qwen2.5-72b-instruct',
    keyUrl: 'https://console.huaweicloud.com/modelarts/',
    keyHint: 'ModelArts LLM 推理服务 API Key（学生账号有免费额度）',
  },
};

const AI_CONFIG = {
  provider: 'deepseek',
  baseURL: PROVIDERS.deepseek.baseURL,
  model: PROVIDERS.deepseek.model,
  apiKey: '',
  temperature: 0.7,
  maxTokens: 2000,
  systemPrompt: `你是"炬途"，一个专注于高校科技创新竞赛的垂直智能体助手。

你的能力边界：
1. 科创选题推荐与匹配
2. 申报书（大创/挑战杯/互联网+等）撰写指导
3. 文献检索与选题查重分析
4. 科研周报管理与进度追踪
5. 答辩准备与展示指导
6. 团队组建与分工建议
7. 科技创新政策检索与解读（大创、挑战杯、创业补贴、专利资助、税收优惠等）

你的回答原则：
- 给出具体、可操作的建议，不说空话
- 引用工具返回的真实数据，不凭空捏造
- 如果信息不足，主动追问用户
- 用中文回答，语气专业但友好
- 涉及具体竞赛规则时，提醒用户以官方文件为准`,
};

export function getConfig() {
  const stored = localStorage.getItem('jutu_ai_config');
  if (stored) {
    try {
      return { ...AI_CONFIG, ...JSON.parse(stored) };
    } catch {
      // ignore
    }
  }
  return AI_CONFIG;
}

export function saveConfig(updates) {
  const current = getConfig();
  const next = { ...current, ...updates };
  localStorage.setItem('jutu_ai_config', JSON.stringify(next));
  return next;
}

// 切换模型端点：同步更新 provider/baseURL/model，
// 必须显式覆盖存储里的旧值，否则旧 baseURL 会一直残留
export function applyProvider(providerId) {
  const p = PROVIDERS[providerId];
  if (!p) return null;
  return saveConfig({ provider: providerId, baseURL: p.baseURL, model: p.model });
}

export function hasApiKey() {
  return !!getConfig().apiKey;
}