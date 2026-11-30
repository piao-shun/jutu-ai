import { describe, it, expect } from 'vitest';
import { DEFAULT_PROFILE, mergeProfile } from '../profile.js';

describe('mergeProfile - 老存档缺字段', () => {
  it('缺失 experiences / interests 时补成空数组', () => {
    const merged = mergeProfile({ name: '张三' });
    expect(merged.name).toBe('张三');
    expect(merged.experiences).toEqual([]);
    expect(merged.interests).toEqual([]);
  });

  it('字段为 null 或非数组时补成空数组', () => {
    const merged = mergeProfile({ experiences: null, interests: 'bad' });
    expect(Array.isArray(merged.experiences)).toBe(true);
    expect(merged.experiences).toEqual([]);
    expect(Array.isArray(merged.interests)).toBe(true);
    expect(merged.interests).toEqual([]);
  });

  it('保留已有数组内容', () => {
    const exp = [{ name: '大赛', role: '队长', year: '2025' }];
    const merged = mergeProfile({ experiences: exp, interests: ['AI'] });
    expect(merged.experiences).toEqual(exp);
    expect(merged.interests).toEqual(['AI']);
  });

  it('null / undefined 存档返回完整默认结构', () => {
    expect(mergeProfile(null)).toEqual(DEFAULT_PROFILE);
    expect(mergeProfile(undefined)).toEqual(DEFAULT_PROFILE);
  });
});