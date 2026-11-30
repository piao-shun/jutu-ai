import { describe, it, expect } from 'vitest';
import { offlineAnswer, getOfflineStatus } from '../offline.js';

describe('offlineAnswer 问题分类', () => {
  it('选题类问题返回内容', async () => {
    const result = await offlineAnswer('如何选题', null);
    expect(result.content).toBeDefined();
    expect(result.content.length).toBeGreaterThan(0);
    expect(result.toolsUsed).toContain('offline_rag');
  });

  it('申报类问题包含申报关键词', async () => {
    const result = await offlineAnswer('怎么写申报书', null);
    expect(result.content).toContain('申报');
  });

  it('文献类问题返回内容', async () => {
    const result = await offlineAnswer('文献检索方法', null);
    expect(result.content).toBeDefined();
    expect(result.content.length).toBeGreaterThan(0);
  });

  it('竞赛类问题包含竞赛关键词', async () => {
    const result = await offlineAnswer('挑战杯竞赛规则', null);
    expect(result.content).toContain('竞赛');
  });

  it('政策类问题返回内容', async () => {
    const result = await offlineAnswer('大创项目补贴政策', null);
    expect(result.content).toBeDefined();
    expect(result.content.length).toBeGreaterThan(0);
  });

  it('团队类问题返回内容', async () => {
    const result = await offlineAnswer('团队组建分工建议', null);
    expect(result.content).toBeDefined();
    expect(result.content.length).toBeGreaterThan(0);
  });

  it('答辩类问题返回内容', async () => {
    const result = await offlineAnswer('答辩PPT怎么做', null);
    expect(result.content).toBeDefined();
    expect(result.content.length).toBeGreaterThan(0);
  });

  it('图片类问题不再提供图片搜索（P0-1 已删该功能）', async () => {
    const result = await offlineAnswer('查找人工智能图片', null);

    expect(result).not.toHaveProperty('images');
  });

  it('返回结果包含 sources 数组', async () => {
    const result = await offlineAnswer('选题推荐', null);
    expect(Array.isArray(result.sources)).toBe(true);
  });

  it('返回结果包含 toolsUsed 数组', async () => {
    const result = await offlineAnswer('团队组建建议', null);
    expect(Array.isArray(result.toolsUsed)).toBe(true);
  });

  it('userProfile 专业匹配时正常返回', async () => {
    const result = await offlineAnswer('选题方向', { major: '计算机科学与技术' });
    expect(result.content).toBeDefined();
  });

  it('无法分类的问题走 generalAdvice', async () => {
    const result = await offlineAnswer('你好', null);
    expect(result.content).toBeDefined();
    expect(result.content.length).toBeGreaterThan(0);
  });
});

describe('getOfflineStatus', () => {
  it('返回正确的状态信息', () => {
    const status = getOfflineStatus();
    expect(status.mode).toBe('offline');
    expect(status.knowledgeCount).toBeGreaterThan(0);
    expect(status.topicCount).toBeGreaterThan(0);

    expect(status.competitionCount).toBeGreaterThan(0);

  });
});
describe('专业建议输出（P0 修复 5）', () => {
  it('专业问题的回答包含专业名且不含 undefined（P0 修复 5）', async () => {
    // 注意：不能带"选题/方向"等词，否则会先命中 topicAdvice（QUESTION_PATTERNS 首位）
    const result = await offlineAnswer('我是电子专业的学生', null);
    expect(result.content).toContain('电子');
    expect(result.content).not.toContain('undefined');
  });
});