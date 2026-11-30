import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { exportAllData, importData } from '../export.js';
import { proposalToMarkdown, bpToMarkdown, weeklyToMarkdown } from '../exportMarkdown.js';

function mockLocalStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };
}

function captureDownload() {
  const downloads = [];
  const blobs = [];
  vi.stubGlobal('URL', { createObjectURL: vi.fn(() => 'blob:mock'), revokeObjectURL: vi.fn() });
  vi.stubGlobal('Blob', class {
    constructor(parts) {
      this.text = parts.join('');
      blobs.push(this);
    }
  });
  vi.stubGlobal('document', {
    createElement: vi.fn(() => {
      const el = { href: '', download: '', click: vi.fn(() => downloads.push(el)) };
      return el;
    }),
  });
  return { downloads, blobs };
}

describe('exportAllData 备份内容（P2 加固）', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', mockLocalStorage());
    localStorage.setItem('jutu_bp_plans', JSON.stringify([{ projectName: '测试BP' }]));
    localStorage.setItem('jutu_favorite_literatures', JSON.stringify([{ id: 1 }]));
    localStorage.setItem('jutu_access_token', 'sk-token-should-not-export');
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('备份包含 jutu_bp_plans（修复：此前遗漏导致 BP 换机丢失）', () => {
    const payload = exportAllData();
    expect(payload.data.jutu_bp_plans).toEqual([{ projectName: '测试BP' }]);
    expect(payload.app).toBe('jutu');
    expect(payload.version).toBe(2);
    expect(typeof payload.exportedAt).toBe('string');
  });

  it('备份不包含 jutu_favorite_literatures 与 jutu_access_token', () => {
    const payload = exportAllData();
    expect(payload.data.jutu_favorite_literatures).toBeUndefined();
    expect(payload.data.jutu_access_token).toBeUndefined();
  });
});

describe('importData 安全导入', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', mockLocalStorage());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('拒绝 app 不是 jutu 的备份文件', () => {
    const payload = { app: 'other', version: 2, data: { jutu_proposals: [] } };
    expect(() => importData(JSON.stringify(payload))).toThrow('这不是炬途的备份文件');
  });

  it('接受 v1 与 v2 备份（v1 标记 isV1 供 UI 提示）', () => {
    const v1 = { version: '1.0.0', data: { jutu_proposals: [{ id: 'a' }] } };
    const r1 = importData(JSON.stringify(v1));
    expect(r1.imported).toBe(1);
    expect(r1.isV1).toBe(true);
    const v2 = { app: 'jutu', version: 2, data: { jutu_proposals: [{ id: 'b' }] } };
    const r2 = importData(JSON.stringify(v2));
    expect(r2.imported).toBe(1);
    expect(r2.isV1).toBe(false);
  });

  it('跳过白名单外的键并报告（不写入）', () => {
    const payload = {
      app: 'jutu',
      version: 2,
      data: { jutu_proposals: [{ id: 'a' }], some_unknown_key: { x: 1 } },
    };
    const result = importData(JSON.stringify(payload));
    expect(result.imported).toBe(1);
    expect(result.skipped).toEqual(['some_unknown_key']);
    expect(localStorage.getItem('some_unknown_key')).toBeNull();
  });

  it('data 不是对象时抛"备份文件已损坏"', () => {
    const payload = { app: 'jutu', version: 2, data: 'not-an-object' };
    expect(() => importData(JSON.stringify(payload))).toThrow('备份文件已损坏');
  });
});

describe('Markdown 导出（三类内容）', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('proposalToMarkdown/bpToMarkdown/weeklyToMarkdown 各产出正确一级标题', () => {
    const { downloads, blobs } = captureDownload();
    proposalToMarkdown({ projectName: 'AI 垃圾分类', background: '背景内容' });
    bpToMarkdown({ projectName: '智慧校园 BP', executiveSummary: '摘要内容' });
    weeklyToMarkdown({ weekNum: 3, dateRange: '第三周', progress: [], problems: [], plans: ['下周计划'] });

    expect(downloads).toHaveLength(3);
    expect(blobs).toHaveLength(3);
    expect(downloads[0].download).toContain('申报书-AI-垃圾分类');
    expect(blobs[0].text).toContain('# AI 垃圾分类');
    expect(blobs[0].text).toContain('## 研究背景');
    expect(blobs[1].text).toContain('# 智慧校园 BP');
    expect(blobs[1].text).toContain('## 执行摘要');
    expect(blobs[2].text).toContain('# 第 3 周周报');
    expect(blobs[2].text).toContain('## 下周计划');
    // 不塞任何 HTML
    expect(blobs[0].text).not.toContain('<');
    expect(blobs[1].text).not.toContain('<');
    expect(blobs[2].text).not.toContain('<');
  });
});