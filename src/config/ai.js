const AI_CONFIG = {
  provider: 'deepseek',
  baseURL: 'https://api.deepseek.com/v1',
  model: 'deepseek-chat',
  apiKey: '',
  temperature: 0.7,
  maxTokens: 2000,
  modelarts: {
    baseURL: '',
    model: '',
    apiKey: '',
  },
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
  let cfg = AI_CONFIG;
  if (stored) {
    try {
      cfg = { ...AI_CONFIG, ...JSON.parse(stored) };
    } catch {
      // ignore
    }
  }
  if (cfg.provider === 'modelarts' && cfg.modelarts && cfg.modelarts.baseURL) {
    return {
      ...cfg,
      baseURL: cfg.modelarts.baseURL,
      model: cfg.modelarts.model || cfg.model,
      apiKey: cfg.modelarts.apiKey || cfg.apiKey,
    };
  }
  return cfg;
}

export function saveConfig(updates) {
  const current = getConfig();
  const next = { ...current, ...updates };
  localStorage.setItem('jutu_ai_config', JSON.stringify(next));
  return next;
}

export function hasApiKey() {
  return !!getConfig().apiKey;
}