import { describe, it, expect } from 'vitest';
import { reviewBP, formatBPForPreview, extractNumber, extractRevenue, missingSwotParts, hasMoneyUnit, formatMoney } from '../bpReview.js';
import { EMPTY_BP, templateGenerateBP } from '../../data/bpTemplates.js';

function makeFullBP() {
  const bp = { ...EMPTY_BP, projectName: '智慧垃圾分类系统', teamName: '绿色先锋队' };
  for (const key of Object.keys(EMPTY_BP)) {
    if (!bp[key]) bp[key] = templateGenerateBP(key, bp);
  }
  bp.swot = '优势(S)：技术领先\n劣势(W)：知名度低\n机会(O)：政策支持\n威胁(T)：竞品跟进';
  bp.marketSize = '目标市场规模约500亿元，年增长率15%';
  bp.targetUsers = '18-35岁用户约2亿人';
  bp.competitor = '与传统方案对比，效率更高、成本更低，差异化优势明显';
  bp.financialYear1 = '第一年预计收入10万元，净亏损40万元';
  bp.financialYear3 = '第三年预计收入500万元，净利润150万元';
  bp.financialYear5 = '第五年预计收入2000万元，净利润800万元';
  bp.fundingNeed = '寻求天使轮融资100-200万元，出让10-15%股权';
  return bp;
}

describe('reviewBP - 格式合规', () => {
  it('完整 BP 全部通过', () => {
    const result = reviewBP(makeFullBP());
    expect(result.allPassed).toBe(true);
    expect(result.errorCount).toBe(0);
    expect(result.formatScore).toBe(100);
  });

  it('空 BP 报缺失错误', () => {
    const result = reviewBP({ ...EMPTY_BP, projectName: '测试项目' });
    expect(result.errorCount).toBeGreaterThan(0);
    const missing = result.checklist.filter((c) => c.type === 'format' && c.severity === 'error');
    expect(missing.some((c) => c.title.includes('执行摘要'))).toBe(true);
    expect(missing.some((c) => c.title.includes('市场规模'))).toBe(true);
    expect(missing.some((c) => c.title.includes('商业模式'))).toBe(true);
  });

  it('无项目名报错', () => {
    const result = reviewBP({ ...EMPTY_BP });
    expect(result.checklist.some((c) => c.fieldKey === 'projectName')).toBe(true);
  });

  it('执行摘要过短警告', () => {
    const bp = makeFullBP();
    bp.executiveSummary = '太短了';
    const result = reviewBP(bp);
    expect(result.checklist.some((c) => c.id === 'format_summary_len')).toBe(true);
  });

  it('执行摘要过长警告', () => {
    const bp = makeFullBP();
    bp.executiveSummary = '长'.repeat(700);
    const result = reviewBP(bp);
    expect(result.checklist.some((c) => c.id === 'format_summary_long')).toBe(true);
  });

  it('SWOT 缺要素警告', () => {
    const bp = makeFullBP();
    bp.swot = '优势(S)：技术领先\n机会(O)：市场大';
    const result = reviewBP(bp);
    const swotIssue = result.checklist.find((c) => c.id === 'format_swot');
    expect(swotIssue).toBeTruthy();
    expect(swotIssue.detail).toContain('劣势(W)');
    expect(swotIssue.detail).toContain('威胁(T)');
  });
});

describe('extractNumber - 财务单位乘数', () => {
  it('万亿按 1e12 计算', () => {
    expect(extractNumber('1.5万亿')).toBe(1.5e12);
  });

  it('亿按 1e8 计算', () => {
    expect(extractNumber('1.5亿')).toBe(1.5e8);
  });

  it('万按 1e4 计算', () => {
    expect(extractNumber('8000万')).toBe(8e7);
  });

  it('无单位按原值计算', () => {
    expect(extractNumber('300')).toBe(300);
  });
});

describe('extractRevenue - 财务单位乘数', () => {
  it('万亿按 1e12 计算，而不是与亿同乘数', () => {
    expect(extractRevenue('预计收入1.5万亿')).toBe(1.5e12);
  });

  it('亿按 1e8 计算', () => {
    expect(extractRevenue('预计收入1.5亿')).toBe(1.5e8);
  });
});

describe('千元与单位校验（本轮补漏）', () => {
  it('千元按 1e3 计算，不能当成 5', () => {
    expect(extractNumber('5千元')).toBe(5000);
  });

  it('只有数字、没有货币单位时，不算"有数据支撑"', () => {
    expect(hasMoneyUnit('2026年预计')).toBe(false);
    expect(hasMoneyUnit('约 500 亿元')).toBe(true);
  });

  it('金额展示回到人读得懂的单位', () => {
    expect(formatMoney(1.5e12)).toBe('15000.00亿');
    expect(formatMoney(1.5e8)).toBe('1.50亿');
    expect(formatMoney(8e7)).toBe('8000.00万');
  });
});

describe('missingSwotParts - SWOT 要素识别', () => {
  it('中文"优势"命中，不报缺优势', () => {
    expect(missingSwotParts('优势：团队执行力强')).not.toContain('优势(S)');
  });

  it('英文整词 Strengths 命中', () => {
    expect(missingSwotParts('Strengths: 技术领先')).not.toContain('优势(S)');
  });

  it('段落小标题 S： 命中', () => {
    expect(missingSwotParts('S：团队执行力强')).not.toContain('优势(S)');
  });

  it('business plan 不误命中任何要素', () => {
    expect(missingSwotParts('business plan')).toEqual(['优势(S)', '劣势(W)', '机会(O)', '威胁(T)']);
  });

  it('test 项目 / case study 不误命中优势', () => {
    expect(missingSwotParts('test 项目')).toContain('优势(S)');
    expect(missingSwotParts('case study')).toContain('优势(S)');
  });
});

describe('reviewBP - 内容实际性', () => {
  it('市场规模无数字警告', () => {
    const bp = makeFullBP();
    bp.marketSize = '市场规模很大，前景广阔';
    const result = reviewBP(bp);
    expect(result.checklist.some((c) => c.id === 'real_market_number')).toBe(true);
  });

  it('财务趋势不合理（Y3 <= Y1）警告', () => {
    const bp = makeFullBP();
    bp.financialYear3 = '第三年预计收入5万元';
    const result = reviewBP(bp);
    expect(result.checklist.some((c) => c.id === 'real_finance_trend')).toBe(true);
  });

  it('财务趋势合理不警告', () => {
    const bp = makeFullBP();
    const result = reviewBP(bp);
    expect(result.checklist.some((c) => c.id === 'real_finance_trend')).toBe(false);
    expect(result.checklist.some((c) => c.id === 'real_finance_trend5')).toBe(false);
  });

  it('出让股权比例异常警告', () => {
    const bp = makeFullBP();
    bp.fundingNeed = '融资100万元，出让60%股权';
    const result = reviewBP(bp);
    expect(result.checklist.some((c) => c.id === 'real_equity')).toBe(true);
  });

  it('融资无股权结构警告', () => {
    const bp = makeFullBP();
    bp.fundingNeed = '希望获得资金支持用于发展';
    const result = reviewBP(bp);
    expect(result.checklist.some((c) => c.id === 'real_equity_missing')).toBe(true);
  });

  it('目标用户无量化画像警告', () => {
    const bp = makeFullBP();
    bp.targetUsers = '年轻人和企业';
    const result = reviewBP(bp);
    expect(result.checklist.some((c) => c.id === 'real_users')).toBe(true);
  });

  it('checklist 项带 fieldKey 供 AI 重写', () => {
    const bp = makeFullBP();
    bp.marketSize = '很大';
    const result = reviewBP(bp);
    for (const item of result.checklist) {
      expect(item.fieldKey).toBeTruthy();
      expect(item.detail).toBeTruthy();
    }
  });
});

describe('formatBPForPreview', () => {
  it('按标准章节输出', () => {
    const bp = makeFullBP();
    const text = formatBPForPreview(bp);
    expect(text).toContain('项目名称：智慧垃圾分类系统');
    expect(text).toContain('■ 执行摘要');
    expect(text).toContain('■ 财务预测');
    expect(text).toContain('【市场规模】');
    expect(text).toContain('■ SWOT分析');
  });

  it('空 BP 只输出基础字段', () => {
    const text = formatBPForPreview({ ...EMPTY_BP, projectName: '测试' });
    expect(text).toContain('项目名称：测试');
    expect(text).not.toContain('■ 财务预测');
  });
});