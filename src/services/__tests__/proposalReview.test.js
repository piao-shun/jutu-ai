import { describe, it, expect, vi, beforeEach } from 'vitest';

const { executeToolMock } = vi.hoisted(() => ({
  executeToolMock: vi.fn(),
}));

vi.mock('../tools.js', () => ({
  executeTool: executeToolMock,
}));

import { runFullReview } from '../proposalReview.js';

describe('runFullReview - 事实核验检查项', () => {
  beforeEach(() => {
    executeToolMock.mockReset();
  });

  it('review_proposal 返回 fail 检查项时，checklist 包含 review_ 前缀条目', async () => {
    executeToolMock.mockResolvedValue({
      checks: [{ item: '标题完整性', status: 'fail', detail: '标题不合规' }],
    });

    const result = await runFullReview({ projectName: '测试项目' });

    const reviewItems = result.checklist.filter((c) => c.id.startsWith('review_'));
    expect(reviewItems.length).toBeGreaterThan(0);
    expect(reviewItems[0]).toMatchObject({
      id: 'review_标题完整性',
      type: 'review',
      severity: 'fail',
      title: '标题完整性',
      detail: '标题不合规',
      fieldKey: 'projectName',
    });
    expect(result.reviewChecks).toEqual([{ item: '标题完整性', status: 'fail', detail: '标题不合规' }]);
    expect(result.allPassed).toBe(false);
  });
});