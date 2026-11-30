import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { getConfig, saveConfig, refreshServerStatus, hasApiKey, getAccessToken, setAccessToken } from '../ai.js';

// vitest 默认 node 环境没有 localStorage，用内存 Map 模拟
function mockLocalStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
}

describe('src/config/ai.js - 服务端模式（浏览器不持有 Key）', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', mockLocalStorage());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('saveConfig 传入 apiKey 时不会写进 localStorage', () => {
    saveConfig({ model: 'deepseek-chat', apiKey: 'sk-should-not-persist' });

    const raw = JSON.parse(localStorage.getItem('jutu_ai_config'));
    expect(raw.apiKey).toBeUndefined();
    expect(raw.model).toBe('deepseek-chat');
  });

  it('getConfig 读到遗留 apiKey 时会删除它并重写 localStorage（迁移老用户）', () => {
    localStorage.setItem(
      'jutu_ai_config',
      JSON.stringify({ model: 'old-model', apiKey: 'sk-legacy-plaintext' })
    );

    const config = getConfig();

    expect(config.apiKey).toBeUndefined();
    const raw = JSON.parse(localStorage.getItem('jutu_ai_config'));
    expect(raw.apiKey).toBeUndefined();
    expect(raw.model).toBe('old-model');
  });

  it('getConfig 不会被 localStorage 里的旧 baseURL 覆盖（老用户绕过后端直连上游的 bug）', () => {
    localStorage.setItem(
      'jutu_ai_config',
      JSON.stringify({
        model: 'deepseek-chat',
        baseURL: 'https://api.deepseek.com/v1',
        apiKey: 'sk-legacy-plaintext',
      })
    );

    const config = getConfig();

    expect(config.baseURL).toBe('/v1');
    expect(config.baseURL).not.toContain('deepseek.com');
  });

  it('saveConfig 不会把 baseURL 写进 localStorage（构建期常量不落盘）', () => {
    saveConfig({ model: 'deepseek-chat' });

    const raw = JSON.parse(localStorage.getItem('jutu_ai_config'));
    expect(raw.baseURL).toBeUndefined();
  });

  it('refreshServerStatus 联动 hasApiKey：已配置 → true，未配置/不可达 → false', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ json: async () => ({ upstream_configured: true }) })));
    await refreshServerStatus();
    expect(hasApiKey()).toBe(true);

    vi.stubGlobal('fetch', vi.fn(async () => ({ json: async () => ({ upstream_configured: false }) })));
    await refreshServerStatus();
    expect(hasApiKey()).toBe(false);

    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('network down'); }));
    await refreshServerStatus();
    expect(hasApiKey()).toBe(false);
  });
});
describe('访问令牌：浏览器只保存用户填的值', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', mockLocalStorage());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('setAccessToken 空字符串则清除 localStorage 中的令牌', () => {
    setAccessToken('sk-access-token-1');
    expect(getAccessToken()).toBe('sk-access-token-1');
    setAccessToken('');
    expect(getAccessToken()).toBe('');
    expect(localStorage.getItem('jutu_access_token')).toBeNull();
  });

  it('getAccessToken 读取已保存的令牌，未保存时返回空串', () => {
    expect(getAccessToken()).toBe('');
    setAccessToken('test123');
    expect(getAccessToken()).toBe('test123');
  });
});