import { describe, it, expect, vi, beforeEach } from 'vitest';

const { callLLMMock, hasApiKeyMock } = vi.hoisted(() => ({
  callLLMMock: vi.fn(),
  hasApiKeyMock: vi.fn(),
}));

vi.mock('../llm.js', () => ({
  callLLM: callLLMMock,
}));

vi.mock('../../config/ai.js', () => ({
  hasApiKey: hasApiKeyMock,
}));

import { buildContext, templateGenerate, parseSpecificGoals, generateField, generateBPField } from '../aiGenerate.js';

describe('aiGenerate - buildContext', () => {
  it('用完整 data 构建上下文', () => {
    const ctx = buildContext({ projectName: 'AI垃圾分类', competition: '大创', projectType: '创新训练', background: '背景', problem: '问题' });
    expect(ctx.projectName).toBe('AI垃圾分类');
    expect(ctx.competition).toBe('大创');
    expect(ctx.projectType).toBe('创新训练');
  });

  it('projectName 为空时回退到"本项目"', () => {
    const ctx = buildContext({});
    expect(ctx.projectName).toBe('本项目');
    expect(ctx.competition).toBe('未指定');
    expect(ctx.projectType).toBe('创新训练');
  });
});

describe('aiGenerate - templateGenerate', () => {
  const data = { projectName: '智能问答系统', projectType: '创新训练' };

  it('每个字段返回非空字符串', () => {
    const fields = ['background', 'problem', 'significance', 'overallGoal', 'specificGoals', 'techRoute', 'researchMethod', 'implSteps', 'outcomeForm', 'outcomeEffect'];
    for (const f of fields) {
      const result = templateGenerate(f, data);
      expect(result).toBeTruthy();
      expect(result.length).toBeGreaterThan(5);
    }
  });

  it('specificGoals 模板返回多行', () => {
    const result = templateGenerate('specificGoals', data);
    const lines = result.split('\n').filter(Boolean);
    expect(lines.length).toBe(3);
  });

  it('未知字段回退到 background 模板', () => {
    const result = templateGenerate('unknownField', data);
    const bg = templateGenerate('background', data);
    expect(result).toBe(bg);
  });

  it('projectName 为空时模板仍可用', () => {
    const result = templateGenerate('background', {});
    expect(result).toContain('本项目');
  });
});

describe('aiGenerate - parseSpecificGoals', () => {
  it('解析多行文本为数组', () => {
    const arr = parseSpecificGoals('实现核心功能\n完成方案设计\n验证有效性');
    expect(arr).toEqual(['实现核心功能', '完成方案设计', '验证有效性']);
  });

  it('去除行首编号', () => {
    const arr = parseSpecificGoals('1. 目标一\n2. 目标二\n3、目标三');
    expect(arr).toEqual(['目标一', '目标二', '目标三']);
  });

  it('空行被过滤', () => {
    const arr = parseSpecificGoals('目标一\n\n  \n目标二');
    expect(arr).toEqual(['目标一', '目标二']);
  });

  it('全空文本回退到[""]', () => {
    const arr = parseSpecificGoals('');
    expect(arr).toEqual(['']);
  });
});

describe('aiGenerate - 超时降级路径（外层 Promise.race 假超时已删，超时由 llm.js AbortController 负责）', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('LLM 超时（llm.js 真取消）→ 降级模板并保持"LLM 请求超时，已降级为模板生成"文案', async () => {
    hasApiKeyMock.mockReturnValue(true);
    callLLMMock.mockRejectedValue(new Error('模型请求超时（60000ms）'));

    const result = await generateField('background', { projectName: 'AI垃圾分类' });

    expect(result.degraded).toBe(true);
    expect(result.error).toBe('LLM 请求超时，已降级为模板生成');
    expect(result.text).toContain('AI垃圾分类');
    expect(callLLMMock).toHaveBeenCalledTimes(1);
  });

  it('非超时错误 → error 原样透传，不套超时文案', async () => {
    hasApiKeyMock.mockReturnValue(true);
    callLLMMock.mockRejectedValue(new Error('API Key 无效，请检查配置'));

    const result = await generateField('problem', { projectName: 'AI垃圾分类' });

    expect(result.degraded).toBe(true);
    expect(result.error).toBe('API Key 无效，请检查配置');
    expect(result.error).not.toContain('已降级为模板生成');
  });

  it('generateBPField 超时同样降级并保持文案', async () => {
    hasApiKeyMock.mockReturnValue(true);
    callLLMMock.mockRejectedValue(new Error('模型请求超时（60000ms）'));

    const result = await generateBPField('executiveSummary', { projectName: 'AI垃圾分类', teamName: '炬途团队' });

    expect(result.degraded).toBe(true);
    expect(result.error).toBe('LLM 请求超时，已降级为模板生成');
  });

  it('LLM 正常返回 → 不降级，文本清洗后返回（race 删除后正常路径不变）', async () => {
    hasApiKeyMock.mockReturnValue(true);
    callLLMMock.mockResolvedValue({ content: '好的，以下是研究背景：\n随着人工智能技术快速发展……' });

    const result = await generateField('background', { projectName: 'AI垃圾分类' });

    expect(result.degraded).toBe(false);
    expect(result.text).toBe('随着人工智能技术快速发展……');
    expect(result.text).not.toContain('好的，以下是');
  });
});