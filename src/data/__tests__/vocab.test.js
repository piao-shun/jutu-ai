import { describe, it, expect } from 'vitest';
import { MAJORS, FIELDS, MAJOR_TO_FIELDS, FIELD_KEYWORDS, normalizeField, getFieldsForMajor, guessFieldFromText } from '../vocab.js';
import { majors, fields } from '../majors.js';

describe('vocab 三层受控词表（K6）', () => {
  it('majors.js 与 vocab.js 引用一致（统一源）', () => {
    expect(majors).toBe(MAJORS);
    expect(fields).toBe(FIELDS);
  });

  it('所有专业都有领域映射', () => {
    for (const m of MAJORS) {
      expect(MAJOR_TO_FIELDS[m]).toBeTruthy();
      expect(MAJOR_TO_FIELDS[m].length).toBeGreaterThan(0);
    }
  });

  it('专业映射的领域都在 FIELDS 内', () => {
    for (const mapped of Object.values(MAJOR_TO_FIELDS)) {
      for (const f of mapped) {
        expect(FIELDS).toContain(f);
      }
    }
  });

  it('FIELD_KEYWORDS 覆盖全部 12 领域', () => {
    expect(Object.keys(FIELD_KEYWORDS)).toHaveLength(FIELDS.length);
    for (const f of FIELDS) {
      expect(FIELD_KEYWORDS[f].length).toBeGreaterThanOrEqual(5);
    }
  });
});

describe('normalizeField 别名归一化', () => {
  it('常见别名归一化到受控枚举', () => {
    expect(normalizeField('AI')).toBe('AI人工智能');
    expect(normalizeField('人工智能')).toBe('AI人工智能');
    expect(normalizeField('物联网')).toBe('物联网IoT');
    expect(normalizeField('IOT')).toBe('物联网IoT');
    expect(normalizeField('5G')).toBe('5G通信');
    expect(normalizeField('VR')).toBe('元宇宙/VR');
    expect(normalizeField('安全')).toBe('网络安全');
  });

  it('受控枚举自身归一化为自身', () => {
    for (const f of FIELDS) {
      expect(normalizeField(f)).toBe(f);
    }
  });

  it('空值/未知值返回空串', () => {
    expect(normalizeField('')).toBe('');
    expect(normalizeField(undefined)).toBe('');
    expect(normalizeField('量子引力')).toBe('');
  });
});

describe('getFieldsForMajor 专业联动', () => {
  it('计算机专业返回对应领域', () => {
    const result = getFieldsForMajor('计算机科学与技术');
    expect(result).toContain('AI人工智能');
    expect(result).not.toContain('智慧农业');
  });

  it('未知专业回退全量领域', () => {
    expect(getFieldsForMajor('考古学')).toEqual(FIELDS);
  });
});

describe('guessFieldFromText 统一词典', () => {
  it('按关键词命中数选最佳领域', () => {
    expect(guessFieldFromText('基于深度学习的图像分类与目标检测研究')).toBe('AI人工智能');
    expect(guessFieldFromText('物联网边缘计算与传感器网络优化')).toBe('物联网IoT');
    expect(guessFieldFromText('区块链智能合约与跨链互操作')).toBe('区块链');
  });

  it('空文本返回空串', () => {
    expect(guessFieldFromText('')).toBe('');
  });

  it('与 parseLiterature 的 guessField 使用同一词典源', async () => {
    const { parsePastedLiterature } = await import('../../utils/parseLiterature.js');
    const parsed = parsePastedLiterature('题名：物联网传感器网络研究\n摘要：本文研究物联网传感器与边缘计算。');
    expect(parsed.field).toBe('物联网IoT');
  });
});