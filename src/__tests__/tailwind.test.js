import { describe, it, expect } from 'vitest';
import config from '../../tailwind.config.js';

describe('tailwind 深色模式配置', () => {
  it('darkMode 为 class，支持 .dark 手动切换', () => {
    expect(config.darkMode).toBe('class');
  });
});