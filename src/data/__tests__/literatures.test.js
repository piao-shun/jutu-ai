import { describe, it, expect } from 'vitest';
import { literatures } from '../literatures.js';
import { FIELDS } from '../vocab.js';

describe('文献配额 K2：年份与语言分布', () => {
  it('总量 ≥ 500 篇', () => {
    expect(literatures.length).toBeGreaterThanOrEqual(500);
  });

  it('2024-2026 年文献占比 ≥ 49%', () => {
    const recent = literatures.filter(l => l.year >= 2024).length;
    const ratio = recent / literatures.length;
    expect(ratio).toBeGreaterThanOrEqual(0.49);
  });

  it('英文文献占比 ≥ 29%', () => {
    const en = literatures.filter(l => l.language === 'en').length;
    const ratio = en / literatures.length;
    expect(ratio).toBeGreaterThanOrEqual(0.29);
  });

  it('每条文献有 language 字段（zh 或 en）', () => {
    for (const l of literatures) {
      expect(l.language).toBeDefined();
      expect(['zh', 'en']).toContain(l.language);
    }
  });

  it('每条文献有 source 字段', () => {
    for (const l of literatures) {
      expect(l.source).toBeDefined();
      expect(typeof l.source).toBe('string');
    }
  });
});

describe('文献配额 K3：领域分布与受控词表', () => {
  it('每个受控领域 ≥ 10 篇', () => {
    for (const field of FIELDS) {
      const count = literatures.filter(l => l.field === field).length;
      expect(count).toBeGreaterThanOrEqual(10);
    }
  });

  it('所有 field 值在受控枚举内', () => {
    for (const l of literatures) {
      expect(FIELDS).toContain(l.field);
    }
  });

  it('无 "无人机/机器人" 未归一化值', () => {
    const bad = literatures.filter(l => l.field === '无人机/机器人');
    expect(bad).toHaveLength(0);
  });
});

describe('文献数据完整性', () => {
  it('id 唯一无重复', () => {
    const ids = literatures.map(l => l.id);
    const unique = new Set(ids);
    expect(unique.size).toBe(ids.length);
  });

  it('每条文献有 title/authors/year/field/abstract', () => {
    for (const l of literatures) {
      expect(l.title).toBeTruthy();
      expect(l.authors).toBeTruthy();
      expect(l.year).toBeGreaterThanOrEqual(2000);
      expect(l.field).toBeTruthy();
      expect(l.abstract).toBeTruthy();
    }
  });
});
describe('文献溯源 K8：verified 与 DOI', () => {
  it('每条文献有 verified 字段（boolean）', () => {
    for (const l of literatures) {
      expect(l).toHaveProperty('verified');
      expect(typeof l.verified).toBe('boolean');
    }
  });

  it('verified:false 的文献 doi 为 null（清除假 DOI）', () => {
    for (const l of literatures) {
      if (l.verified === false) {
        expect(l.doi).toBeNull();
      }
    }
  });

  it('verified:true 的文献 doi 可保留', () => {
    for (const l of literatures) {
      if (l.verified === true && l.doi !== null) {
        expect(typeof l.doi).toBe('string');
      }
    }
  });
});
describe('防再犯 P2：捏造数据特征检测', () => {
  it('作者名不含编号模式（张1/王22 等）', () => {
    const numberedAuthor = /张\d+,|王\d+,|李\d+,|赵\d+,|刘\d+,|陈\d+,|杨\d+,|黄\d+,|周\d+,|吴\d+,|孙\d+,/;
    for (const l of literatures) {
      expect(l.authors).not.toMatch(numberedAuthor);
    }
  });

  it('作者名不含 R. Davis / S. Martinez 等批量捏造英文名', () => {
    for (const l of literatures) {
      expect(l.authors).not.toMatch(/R\. Davis/);
      expect(l.authors).not.toMatch(/S\. Martinez/);
    }
  });

  it('DOI 不含假前缀 10.9xxx/', () => {
    for (const l of literatures) {
      if (l.doi) {
        expect(l.doi).not.toMatch(/^10\.9\d{3}\//);
      }
    }
  });

  it('摘要不含中文模板 "本文针对…提出一种高效解决方法"', () => {
    for (const l of literatures) {
      expect(l.abstract).not.toMatch(/本文针对.*领域的关键技术问题，提出一种高效解决方法/);
    }
  });

  it('摘要不含英文模板 "This paper investigates advanced methods for"', () => {
    for (const l of literatures) {
      expect(l.abstract).not.toMatch(/This paper investigates advanced methods for/);
    }
  });
});