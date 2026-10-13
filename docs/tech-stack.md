# 技术选型文档

## 核心技术栈

### React 18.3
**选择原因**：生态成熟、Hooks 简洁、函数式组件性能优
**关键特性**：useState / useMemo / useEffect / useRef / useCallback

### Vite 5.3
**选择原因**：极速 HMR、零配置开箱即用、ESM 原生支持
**配置**：host 0.0.0.0（局域网访问）、port 5173

### Tailwind CSS 3.4
**选择原因**：原子化 CSS、开发效率高、包体积小（PurgeCSS）
**自定义主题**：
- `jutu` 暖橙色系（50~900）：品牌主色
- `dark` 暗灰色系（50~900）：文本/背景
- 自定义阴影：warm / warm-lg / soft
- 自定义动画：glow / flame / fade-in / slide-up

### ECharts 5.5
**选择原因**：功能丰富、中文文档完善、社区活跃
**使用场景**：周报统计图表（折线/柱状/饼图）
**封装**：EChart 组件统一处理 init / resize / dispose

## 架构模式

### 状态管理：Hooks + Props
- 无 Redux / Zustand 等外部状态库
- App 组件持有 7 个 useLocalStorage 状态
- 通过 props 向下传递，回调函数向上通知
- 适合当前规模，如需扩展可引入 Context

### 数据持久化：LocalStorage
- 自定义 useLocalStorage Hook
- 自动序列化/反序列化 JSON
- try-catch 容错（隐私模式/配额超限）
- 7 个持久化 key，统一 `jutu_` 前缀

### 路由：Switch/Case
- 无 React Router，使用 useState + switch 渲染页面
- 适合单页应用，7 个页面切换
- 如需 URL 路由可引入 React Router

### 相似度算法：Jaccard + Cosine
- 纯 JS 实现，无 ML 依赖
- tokenize：中英文分词（正则提取）
- jaccardSimilarity：交集/并集
- cosineSimilarityText：TF 向量余弦
- calculateTopicSimilarity：加权混合（0.4 token + 0.6 keyword）

## 构建产物

```
dist/
├── index.html
├── assets/
│   ├── index-[hash].js    (~200KB gzip)
│   └── index-[hash].css   (~30KB gzip)
└── flame.svg
```

**部署**：静态文件托管，可部署至 Vercel / Netlify / GitHub Pages / OBS 等