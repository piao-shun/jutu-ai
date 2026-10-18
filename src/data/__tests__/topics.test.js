import { describe, it, expect } from 'vitest';
import { topics } from '../topics.js';
import { majors, fields, difficultyLevels } from '../majors.js';

describe('课题配额 K4：难度分布与新手引导', () => {
  it('总量 ≥ 200 条', () => {
    expect(topics.length).toBeGreaterThanOrEqual(200);
  });

  it('入门级课题占比 ≥ 30%', () => {
    const beginner = topics.filter(t => t.difficulty === '入门级').length;
    const ratio = beginner / topics.length;
    expect(ratio).toBeGreaterThanOrEqual(0.3);
  });

  it('难度值在受控枚举内', () => {
    const validLevels = difficultyLevels.map(d => d.value);
    for (const t of topics) {
      expect(validLevels).toContain(t.difficulty);
    }
  });

  it('每条课题有 title/description/innovations/competitions/skills/major/fields', () => {
    for (const t of topics) {
      expect(t.title).toBeTruthy();
      expect(t.description).toBeTruthy();
      expect(t.innovations).toBeInstanceOf(Array);
      expect(t.innovations.length).toBeGreaterThanOrEqual(1);
      expect(t.competitions).toBeInstanceOf(Array);
      expect(t.skills).toBeInstanceOf(Array);
      expect(t.major).toBeTruthy();
      expect(t.fields).toBeInstanceOf(Array);
      expect(t.fields.length).toBeGreaterThanOrEqual(1);
    }
  });

  it('major 在受控枚举内', () => {
    for (const t of topics) {
      expect(majors).toContain(t.major);
    }
  });

  it('fields 在受控枚举内', () => {
    for (const t of topics) {
      for (const f of t.fields) {
        expect(fields).toContain(f);
      }
    }
  });

  it('id 唯一无重复', () => {
    const ids = topics.map(t => t.id);
    const unique = new Set(ids);
    expect(unique.size).toBe(ids.length);
  });
});