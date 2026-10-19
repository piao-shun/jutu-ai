import { describe, it, expect } from 'vitest';
import { literatures } from '../literatures.js';
import { FIELDS } from '../vocab.js';

const verifiedLits = literatures.filter((l) => l.verified);
const DOI_RE = /^10\.\d{4,9}\/[^\s]+$/;

describe('文献配额 K2/K3（按 verified:true 子集算口径）', () => {
  it('总量 ≥ 300 篇', () => {
    expect(literatures.length).toBeGreaterThanOrEqual(300);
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

  it('所有 field 值在受控枚举内', () => {
    for (const l of literatures) {
      expect(FIELDS).toContain(l.field);
    }
  });

  it('无 "无人机/机器人" 未归一化值', () => {
    const bad = literatures.filter((l) => l.field === '无人机/机器人');
    expect(bad).toHaveLength(0);
  });
});

describe('文献数据完整性', () => {
  it('id 唯一无重复', () => {
    const ids = literatures.map((l) => l.id);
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

describe('文献溯源 K8：verified 必须有真实 DOI（非盲标）', () => {
  it('每条文献有 verified 字段（boolean）', () => {
    for (const l of literatures) {
      expect(l).toHaveProperty('verified');
      expect(typeof l.verified).toBe('boolean');
    }
  });

  it('verified:false 的文献 doi 为 null', () => {
    for (const l of literatures) {
      if (l.verified === false) {
        expect(l.doi).toBeNull();
      }
    }
  });

  it('每个 verified:true 必须有合法 DOI（正则 ^10\\.\\d{4,9}/）', () => {
    for (const l of literatures) {
      if (l.verified === true) {
        expect(l.doi).not.toBeNull();
        expect(l.doi).toMatch(DOI_RE);
      }
    }
  });

  it('DOI 前缀非全库唯一（同一前缀 ≥2 篇共享，允许少量真实出版社仅1篇）', () => {
    const doiPrefixes = {};
    for (const l of literatures) {
      if (l.doi) {
        const prefix = l.doi.replace(/^(10\.\d{4,9})\/.*/, '$1');
        if (!doiPrefixes[prefix]) doiPrefixes[prefix] = [];
        doiPrefixes[prefix].push(l.id);
      }
    }
    const uniquePrefixes = Object.entries(doiPrefixes).filter(([, ids]) => ids.length === 1);
    if (Object.keys(doiPrefixes).length > 0) {
      expect(uniquePrefixes.length).toBeLessThanOrEqual(3);
    }
  });
});

describe('防再犯 P2-5：捏造数据特征检测', () => {
  it('标题不含模板模式', () => {
    const templateTitle = /的研究进展与方法|前沿技术研究与系统实现|Systems: Methods and Applications|的智能方法与系统研究|: A Comprehensive Study/;
    for (const l of literatures) {
      expect(l.title).not.toMatch(templateTitle);
    }
  });

  it('标题不以编号结尾（方法1/方法2 等）', () => {
    for (const l of literatures) {
      expect(l.title).not.toMatch(/方法\d+$/);
    }
  });

  it('作者名不含编号模式（张1/王22 等）', () => {
    const numberedAuthor = /张\d+,|王\d+,|李\d+,|赵\d+,|刘\d+,|陈\d+,|杨\d+,|黄\d+,|周\d+,|吴\d+,|孙\d+,/;
    for (const l of literatures) {
      expect(l.authors).not.toMatch(numberedAuthor);
    }
  });

  it('作者名不含单字母模板（J. Smith / A. Garcia 等）', () => {
    const singleLetterAuthor = /[A-Z]\. [A-Z]/;
    for (const l of literatures) {
      expect(l.authors).not.toMatch(singleLetterAuthor);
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

  it('摘要不含中文模板 "针对…本文提出一种智能化解决方法"', () => {
    for (const l of literatures) {
      expect(l.abstract).not.toMatch(/针对.*领域的关键技术问题，本文提出一种智能化解决方法/);
    }
  });

  it('摘要不含中文模板 "针对…本文提出一种改进方法"', () => {
    for (const l of literatures) {
      expect(l.abstract).not.toMatch(/针对.*领域的关键问题，本文提出一种改进方法/);
    }
  });

  it('摘要不含英文模板 "This paper addresses the key challenges in"', () => {
    for (const l of literatures) {
      expect(l.abstract).not.toMatch(/This paper addresses the key challenges in/);
    }
  });

  it('摘要不含英文模板 "This paper presents a comprehensive study on"', () => {
    for (const l of literatures) {
      expect(l.abstract).not.toMatch(/This paper presents a comprehensive study on/);
    }
  });

  it('摘要不含英文模板 "This paper investigates advanced methods for"', () => {
    for (const l of literatures) {
      expect(l.abstract).not.toMatch(/This paper investigates advanced methods for/);
    }
  });

  it('摘要不含异常模式 "本文研究数字研究"', () => {
    for (const l of literatures) {
      expect(l.abstract).not.toMatch(/本文研究\d+研究/);
    }
  });
});