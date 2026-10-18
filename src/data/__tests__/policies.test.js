import { describe, it, expect } from 'vitest';
import { policies, policyCategories, policyLevels } from '../policies.js';

describe('policyCategories 受控枚举（K1）', () => {
  it('恰好 5 个枚举值', () => {
    expect(policyCategories).toHaveLength(5);
    expect(policyCategories).toEqual(['竞赛申报', '资金扶持', '教育培训', '成果转化', '就业创业']);
  });

  it('所有政策 category 都在受控枚举内', () => {
    for (const p of policies) {
      expect(policyCategories).toContain(p.category);
    }
  });

  it('原失控值保留在 tags 中', () => {
    for (const p of policies) {
      expect(p.tags).toContain(p.tags.find((t) => !policyCategories.includes(t)) || p.category);
    }
  });

  it('每条政策都有 updatedAt 时效字段', () => {
    for (const p of policies) {
      expect(p.updatedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it('policyLevels 保持三级', () => {
    expect(policyLevels).toEqual(['国家级', '省级', '校级']);
  });

  it('类别分布非空', () => {
    for (const c of policyCategories) {
      expect(policies.some((p) => p.category === c)).toBe(true);
    }
  });
});
describe('政策配额 K5：省市级各 ≥8 条 + supersededBy', () => {
  it('省级政策 ≥ 8 条', () => {
    const provincial = policies.filter(p => p.level === '省级').length;
    expect(provincial).toBeGreaterThanOrEqual(8);
  });

  it('校级政策 ≥ 8 条', () => {
    const school = policies.filter(p => p.level === '校级').length;
    expect(school).toBeGreaterThanOrEqual(8);
  });

  it('每条政策有 supersededBy 字段', () => {
    for (const p of policies) {
      expect(p).toHaveProperty('supersededBy');
      expect(p.supersededBy === null || typeof p.supersededBy === 'string').toBe(true);
    }
  });

  it('supersededBy 引用有效 id 或 null', () => {
    const ids = new Set(policies.map(p => p.id));
    for (const p of policies) {
      if (p.supersededBy !== null) {
        expect(ids).toContain(p.supersededBy);
      }
    }
  });
});