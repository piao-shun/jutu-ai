const FIELD_MAP = {
  '题名': 'title', '标题': 'title', 'title': 'title',
  '作者': 'authors', 'author': 'authors', '著者': 'authors',
  '摘要': 'abstract', 'abstract': 'abstract', '文摘': 'abstract',
  '关键词': 'keywords', 'keyword': 'keywords', 'Keywords': 'keywords',
  '来源': 'venue', '期刊': 'venue', '刊名': 'venue', 'journal': 'venue', '来源出版物': 'venue',
  '年份': 'year', '出版年': 'year', 'year': 'year', '出版年份': 'year', '发表年份': 'year',
  '卷': 'volume', '期': 'issue',
  'DOI': 'doi', 'doi': 'doi',
  '引用': 'citations', '被引': 'citations', '引文量': 'citations',
};

function parseLabeled(text) {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const result = {};
  let currentField = null;
  let currentValue = [];

  const flush = () => {
    if (currentField && currentValue.length) {
      result[currentField] = currentValue.join(' ').trim();
    }
    currentField = null;
    currentValue = [];
  };

  for (const line of lines) {
    const match = line.match(/^【?([\u4e00-\u9fa5A-Za-z]+)】?[：:]\s*(.*)$/);
    if (match && FIELD_MAP[match[1].toLowerCase()]) {
      flush();
      currentField = FIELD_MAP[match[1].toLowerCase()];
      currentValue = [match[2]];
    } else if (currentField) {
      currentValue.push(line);
    }
  }
  flush();

  if (!result.title && Object.keys(result).length < 2) return null;
  return result;
}

function parseCitation(text) {
  const cleaned = text.trim().replace(/\s+/g, ' ');
  const match = cleaned.match(/^(.+?)\.\s*(.+?)\[(J|C|D|M|R|N|S|P)\]\.?\s*(.+?),\s*(\d{4})(?:,\s*(\d+)(?:\((\d+)\))?)?(?::\s*(\d+-\d+))?/);
  if (!match) return null;
  const [, authors, title, , venue, year, volume, issue, pages] = match;
  return {
    authors,
    title,
    venue,
    year: parseInt(year),
    volume: volume || '',
    issue: issue || '',
    pages: pages || '',
  };
}

function extractKeywordsFromText(text) {
  const kwMatch = text.match(/关键词[：:]\s*([^\n]+)/);
  if (kwMatch) {
    return kwMatch[1].split(/[;；,，\s]+/).filter((k) => k.length > 1);
  }
  return [];
}

function guessField(title, abstract) {
  const text = (title + ' ' + abstract).toLowerCase();
  const rules = [
    { field: 'AI人工智能', keywords: ['深度学习', '神经网络', '机器学习', 'transformer', 'gpt', 'bert', 'cnn', 'rnn', 'lstm'] },
    { field: '物联网IoT', keywords: ['物联网', 'iot', '边缘计算', '传感器', 'rfid'] },
    { field: '5G通信', keywords: ['5g', '6g', '网络切片', '通信', '信道', '波束'] },
    { field: '区块链', keywords: ['区块链', 'blockchain', '智能合约', '共识'] },
    { field: '新能源', keywords: ['光伏', '风电', '储能', '微电网', '碳中和', '新能源'] },
    { field: '智慧医疗', keywords: ['医学', '医疗', '诊断', '影像', '健康'] },
    { field: '智能制造', keywords: ['制造', '工业', '产线', '缺陷', '数字孪生'] },
    { field: '智慧农业', keywords: ['农业', '农作物', '病虫害', '遥感', '牧场'] },
    { field: '网络安全', keywords: ['安全', '隐私', '攻击', '防御', '入侵检测'] },
    { field: '大数据', keywords: ['大数据', '数据挖掘', '推荐', '图神经网络'] },
  ];
  for (const rule of rules) {
    if (rule.keywords.some((k) => text.includes(k))) return rule.field;
  }
  return '综合';
}

export function parsePastedLiterature(text) {
  if (!text || !text.trim()) return null;

  let parsed = parseLabeled(text);

  if (!parsed) {
    parsed = parseCitation(text);
  }

  if (!parsed) {
    const lines = text.split('\n').filter((l) => l.trim());
    if (lines.length >= 2) {
      parsed = {
        title: lines[0].trim(),
        abstract: lines.slice(1).join(' ').trim(),
      };
    }
  }

  if (!parsed || !parsed.title) return null;

  if (typeof parsed.keywords === 'string') {
    parsed.keywords = parsed.keywords.split(/[;；,，\s]+/).filter((k) => k.length > 1);
  } else if (!parsed.keywords || !parsed.keywords.length) {
    parsed.keywords = extractKeywordsFromText(text);
  }
  if (!parsed.keywords.length) parsed.keywords = ['导入文献'];

  if (typeof parsed.year === 'string') {
    const yearMatch = parsed.year.match(/(\d{4})/);
    parsed.year = yearMatch ? parseInt(yearMatch[1]) : 0;
  }
  if (!parsed.year) parsed.year = 0;

  if (typeof parsed.citations === 'string') {
    parsed.citations = parseInt(parsed.citations) || 0;
  }
  if (!parsed.citations) parsed.citations = 0;

  if (!parsed.field) {
    parsed.field = guessField(parsed.title, parsed.abstract || '');
  }

  return {
    title: parsed.title,
    authors: parsed.authors || '未知',
    venue: parsed.venue || '导入文献',
    year: parsed.year,
    keywords: parsed.keywords,
    abstract: parsed.abstract || '暂无摘要',
    citations: parsed.citations,
    field: parsed.field,
    doi: parsed.doi || '',
    source: '粘贴导入',
  };
}

export function parseBatchPasted(text) {
  if (!text || !text.trim()) return [];
  const blocks = text.split(/\n\s*\n/).filter((b) => b.trim());
  return blocks.map(parsePastedLiterature).filter(Boolean);
}