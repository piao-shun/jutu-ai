import { describe, it, expect } from 'vitest';
import { TOOL_DEFINITIONS, executeTool } from '../tools.js';

describe('工具注册表', () => {
  it('注册 9 个工具，且每个 definition.function.name 非空', () => {
    expect(TOOL_DEFINITIONS).toHaveLength(9);
    for (const d of TOOL_DEFINITIONS) {
      expect(d.function.name).toBeTruthy();
    }
  });

  it('每个 definition.type 均为 function，外层形状完整（agent.js 直接传给 LLM API）', () => {
    for (const d of TOOL_DEFINITIONS) {
      expect(d.type).toBe('function');
      expect(d.function.name).toBeTypeOf('string');
      expect(d.function.description).toBeTypeOf('string');
      expect(d.function.parameters).toBeTypeOf('object');
    }
  });

  it('未知工具返回含 error 的对象，不抛异常', async () => {
    const result = await executeTool('not_exist', {});
    expect(result).toEqual({ error: expect.stringContaining('未知工具') });
  });

  it('review_proposal 返回结构与重构前一致', async () => {
    const result = await executeTool('review_proposal', {
      title: '基于深度学习的校园垃圾分类智能识别系统',
      background: '随着校园生活垃圾数量持续增长，目前垃圾分类主要依赖人工监督与学生自觉执行，存在分类准确率低、监管成本高、数据无法追溯等问题，亟需智能化的识别与管理方案。',
      innovations: ['轻量化识别模型可部署在终端设备离线运行', '引入注意力机制提升细粒度类别识别精度'],
      techRoute: '采用PyTorch训练ResNet50分类模型，使用Node.js提供API服务，前端采用React展示识别结果与统计看板，并部署到校园智能分类终端。',
      competition: '挑战杯',
      members: ['张三', '李四'],
      schedule: '第1-2月完成文献调研与方案设计，第3-5月完成模型训练与系统开发，第6月完成测试验证与优化。',
    });

    expect(Object.keys(result).sort()).toEqual(
      ['checks', 'errors', 'overallStatus', 'passed', 'summary', 'totalChecks', 'warnings'].sort()
    );
    for (const check of result.checks) {
      expect(Object.keys(check).sort()).toEqual(['detail', 'item', 'status'].sort());
    }
    expect(result.checks.map((c) => c.item)).toEqual([
      '标题完整性',
      '研究背景充分性',
      '创新点实质性',
      '技术方案具体性',
      '竞赛信息准确性',
      '团队完整性',
      '进度安排合理性',
      '政策引用核验',
    ]);
    expect(result.totalChecks).toBe(result.checks.length);
    expect(result.overallStatus).toBeTypeOf('string');
    expect(result.summary).toBeTypeOf('string');
  });
});