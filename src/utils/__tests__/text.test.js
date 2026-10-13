import { describe, it, expect } from 'vitest';
import { truncate, highlightKeyword, generateId, chunk, getDifficultyColor } from '../text.js';

describe('truncate', () => {
  it('空文本返回空字符串', () => {
    expect(truncate('', 10)).toBe('');
    expect(truncate(null, 10)).toBe('');
  });

  it('短文本不截断', () => {
    expect(truncate('hello', 10)).toBe('hello');
  });

  it('长文本截断并加省略号', () => {
    expect(truncate('hello world', 5)).toBe('hello...');
  });
});

describe('highlightKeyword', () => {
  it('无关键词返回原文', () => {
    expect(highlightKeyword('hello', '')).toBe('hello');
  });

  it('分割文本包含关键词', () => {
    const result = highlightKeyword('hello world', 'world');
    expect(result).toContain('world');
    expect(Array.isArray(result)).toBe(true);
  });
});

describe('generateId', () => {
  it('返回数字类型', () => {
    expect(typeof generateId()).toBe('number');
  });

  it('两次调用返回不同值', () => {
    const a = generateId();
    const b = generateId();
    expect(a).not.toBe(b);
  });
});

describe('chunk', () => {
  it('空数组返回空数组', () => {
    expect(chunk([], 2)).toEqual([]);
  });

  it('正确分块', () => {
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
  });

  it('size大于数组长度', () => {
    expect(chunk([1, 2], 5)).toEqual([[1, 2]]);
  });
});

describe('getDifficultyColor', () => {
  it('入门级返回绿色', () => {
    expect(getDifficultyColor('入门级')).toContain('green');
  });

  it('进阶级返回橙色', () => {
    expect(getDifficultyColor('进阶级')).toContain('jutu');
  });

  it('挑战级返回红色', () => {
    expect(getDifficultyColor('挑战级')).toContain('red');
  });

  it('未知难度返回灰色', () => {
    expect(getDifficultyColor('未知')).toContain('gray');
  });
});