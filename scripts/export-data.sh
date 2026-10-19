#!/bin/bash
# 导出本地数据为 JSON（用于上传到 OBS）
# 用法: bash scripts/export-data.sh
# 产出: dist-data/literatures.json, dist-data/policies.json, dist-data/topics.json

set -e

OUT_DIR="./dist-data"
mkdir -p "$OUT_DIR"

echo "=== 导出数据为 JSON ==="

node --input-type=module -e "
import { literatures } from '../src/data/literatures.js';
import { policies } from '../src/data/policies.js';
import { topics } from '../src/data/topics.js';
import { writeFileSync } from 'fs';

writeFileSync('$OUT_DIR/literatures.json', JSON.stringify(literatures, null, 2));
writeFileSync('$OUT_DIR/policies.json', JSON.stringify(policies, null, 2));
writeFileSync('$OUT_DIR/topics.json', JSON.stringify(topics, null, 2));

console.log('literatures:', literatures.length, '条');
console.log('policies:', policies.length, '条');
console.log('topics:', topics.length, '条');
"

echo ""
echo "导出完成到 $OUT_DIR/"
echo "上传到 OBS: obsutil cp -r -flat $OUT_DIR/ obs://<bucket>/data/"