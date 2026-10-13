import { describe, it, expect } from 'vitest';
import { formatDate, formatDateCN, getWeekNumber, daysBetween, getRelativeTime } from '../date.js';

describe('formatDate', () => {
  it('空输入返回空字符串', () => {
    expect(formatDate('')).toBe('');
  });

  it('格式化日期为 YYYY-MM-DD', () => {
    const result = formatDate('2026-10-12T12:00:00Z');
    expect(result).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe('formatDateCN', () => {
  it('空输入返回空字符串', () => {
    expect(formatDateCN('')).toBe('');
  });

  it('格式化中文日期', () => {
    const result = formatDateCN('2026-10-12');
    expect(result).toContain('年');
    expect(result).toContain('月');
    expect(result).toContain('日');
  });
});

describe('getWeekNumber', () => {
  it('返回正整数', () => {
    const week = getWeekNumber('2026-06-15');
    expect(week).toBeGreaterThan(0);
    expect(week).toBeLessThanOrEqual(53);
  });
});

describe('daysBetween', () => {
  it('相同日期返回0', () => {
    expect(daysBetween('2026-10-12', '2026-10-12')).toBe(0);
  });

  it('计算天数差', () => {
    expect(daysBetween('2026-10-12', '2026-10-15')).toBe(3);
  });

  it('顺序无关', () => {
    expect(daysBetween('2026-10-15', '2026-10-12')).toBe(3);
  });
});

describe('getRelativeTime', () => {
  it('空输入返回空字符串', () => {
    expect(getRelativeTime('')).toBe('');
  });

  it('刚刚', () => {
    const now = new Date().toISOString();
    expect(getRelativeTime(now)).toBe('刚刚');
  });
});