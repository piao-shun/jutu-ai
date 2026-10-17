import { describe, it, expect } from 'vitest';
import { parsePastedLiterature, parseBatchPasted } from '../parseLiterature.js';

describe('parsePastedLiterature - 标签格式', () => {
  it('解析知网标签格式', () => {
    const text = `题名：基于深度学习的图像分类研究
作者：张伟, 李明, 王芳
摘要：本文提出一种改进的卷积神经网络用于图像分类任务。
关键词：深度学习, 图像分类, 卷积神经网络
来源：计算机学报
年份：2023
引用：156`;
    const result = parsePastedLiterature(text);
    expect(result).not.toBeNull();
    expect(result.title).toBe('基于深度学习的图像分类研究');
    expect(result.authors).toBe('张伟, 李明, 王芳');
    expect(result.abstract).toContain('本文提出');
    expect(result.keywords).toContain('深度学习');
    expect(result.venue).toBe('计算机学报');
    expect(result.year).toBe(2023);
    expect(result.citations).toBe(156);
    expect(result.source).toBe('粘贴导入');
  });

  it('解析英文标签格式', () => {
    const text = `Title: Graph Neural Networks
Author: Charlie, Diana
Abstract: A comprehensive study of GNNs.
Keywords: graph, neural network
Journal: ICML
Year: 2022`;
    const result = parsePastedLiterature(text);
    expect(result).not.toBeNull();
    expect(result.title).toBe('Graph Neural Networks');
    expect(result.authors).toBe('Charlie, Diana');
    expect(result.year).toBe(2022);
  });

  it('标签跨行摘要', () => {
    const text = `题名：多模态学习
摘要：本文研究多模态学习方法。
通过融合视觉和语言特征提升性能。
关键词：多模态, 融合`;
    const result = parsePastedLiterature(text);
    expect(result).not.toBeNull();
    expect(result.abstract).toContain('通过融合视觉和语言特征');
    expect(result.keywords).toContain('多模态');
  });
});

describe('parsePastedLiterature - 引文格式', () => {
  it('解析期刊引文格式 [J]', () => {
    const text = '张伟, 李明. 基于深度学习的图像分类研究[J]. 计算机学报, 2023, 46(3): 512-525';
    const result = parsePastedLiterature(text);
    expect(result).not.toBeNull();
    expect(result.authors).toBe('张伟, 李明');
    expect(result.title).toBe('基于深度学习的图像分类研究');
    expect(result.venue).toBe('计算机学报');
    expect(result.year).toBe(2023);
  });

  it('解析会议引文格式 [C]', () => {
    const text = 'Charlie, Diana. Graph Neural Networks[C]. ICML, 2022';
    const result = parsePastedLiterature(text);
    expect(result).not.toBeNull();
    expect(result.title).toBe('Graph Neural Networks');
    expect(result.year).toBe(2022);
  });
});

describe('parsePastedLiterature - 自由文本', () => {
  it('两行文本作为标题+摘要', () => {
    const text = '量子计算与机器学习的交叉研究\n本文探讨量子算法在ML中的应用前景。';
    const result = parsePastedLiterature(text);
    expect(result).not.toBeNull();
    expect(result.title).toBe('量子计算与机器学习的交叉研究');
    expect(result.abstract).toContain('量子算法');
  });

  it('自动猜测领域', () => {
    const result = parsePastedLiterature('题名：区块链跨链协议\n摘要：本文研究区块链跨链互操作。');
    expect(result.field).toBe('区块链');
  });

  it('空文本返回 null', () => {
    expect(parsePastedLiterature('')).toBeNull();
    expect(parsePastedLiterature('   ')).toBeNull();
  });

  it('无标题返回 null', () => {
    expect(parsePastedLiterature('作者：张三')).toBeNull();
  });
});

describe('parseBatchPasted', () => {
  it('空行分隔多篇文献', () => {
    const text = `题名：论文一
作者：张三

题名：论文二
作者：李四`;
    const results = parseBatchPasted(text);
    expect(results).toHaveLength(2);
    expect(results[0].title).toBe('论文一');
    expect(results[1].title).toBe('论文二');
  });

  it('空文本返回空数组', () => {
    expect(parseBatchPasted('')).toEqual([]);
  });

  it('无效块被过滤', () => {
    const text = `题名：有效论文

无效内容`;
    const results = parseBatchPasted(text);
    expect(results.length).toBeGreaterThanOrEqual(1);
    expect(results[0].title).toBe('有效论文');
  });
});