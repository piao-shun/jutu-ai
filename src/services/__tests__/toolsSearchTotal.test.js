import { describe, it, expect, vi } from 'vitest';

vi.mock('../../data/topics.js', () => ({
  topics: Array.from({ length: 8 }, (_, i) => ({
    id: i + 1,
    title: `选题${i + 1}的标题`,
    description: '用于测试的选题描述',
    innovations: [],
    skills: [],
    major: '测试专业',
    fields: ['测试领域'],
    difficulty: '入门级',
  })),
}));

import { executeTool } from '../tools.js';

describe('search_topics - total 统计完整结果', () => {
  it('8 条结果时 total=8，只返回前 5 条', async () => {
    const result = await executeTool('search_topics', { query: '选题' });
    expect(result.total).toBe(8);
    expect(result.topics).toHaveLength(5);
  });
});