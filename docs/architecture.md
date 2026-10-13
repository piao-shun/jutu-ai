# 系统架构文档

## 整体架构

```
┌─────────────────────────────────────────────────┐
│                   浏览器 (Client)                 │
│  ┌─────────────────────────────────────────────┐ │
│  │              React SPA (App.jsx)             │ │
│  │  ┌──────────┐  ┌──────────────────────────┐  │ │
│  │  │  Header   │  │       Main Content       │  │ │
│  │  │  (Nav)    │  │  ┌────────────────────┐  │  │ │
│  │  │           │  │  │   Page Router      │  │  │ │
│  │  │  7 items  │  │  │  (switch/case)     │  │  │ │
│  │  │           │  │  │                    │  │  │ │
│  │  │  Flame    │  │  │  7 Pages:          │  │  │ │
│  │  │  Logo     │  │  │  Dashboard         │  │  │ │
│  │  │           │  │  │  TopicRecommend    │  │  │ │
│  │  │  Slogan   │  │  │  ProposalGenerator │  │  │ │
│  │  └──────────┘  │  │  LiteratureSearch  │  │  │ │
│  │                │  │  WeeklyReport       │  │  │ │
│  │                │  │  AIAssistant        │  │  │ │
│  │                │  │  Profile            │  │  │ │
│  │                │  │  NotFound (404)     │  │  │ │
│  │                │  └────────────────────┘  │  │ │
│  │                └──────────────────────────┘  │ │
│  └─────────────────────────────────────────────┘ │
│                                                   │
│  ┌─────────────────────────────────────────────┐ │
│  │              数据层 (Data Layer)              │ │
│  │  ┌────────────┐  ┌───────────┐  ┌─────────┐  │ │
│  │  │ LocalStorage│  │ Static    │  │ Utils   │  │ │
│  │  │ (Hook)      │  │ Data      │  │         │  │ │
│  │  │             │  │           │  │ similarity│ │ │
│  │  │ 7 keys:     │  │ 6 files:  │  │ date    │  │ │
│  │  │ topics      │  │ topics    │  │ text    │  │ │
│  │  │ proposals   │  │ liters    │  │         │  │ │
│  │  │ drafts      │  │ comps     │  └─────────┘  │ │
│  │  │ litatures   │  │ majors    │               │ │
│  │  │ reports     │  │ quotes    │               │ │
│  │  │ chat        │  │ knowledge │               │ │
│  │  │ profile     │  │           │               │ │
│  │  └────────────┘  └───────────┘               │ │
│  └─────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────┘
```

## 组件层级

```
App
├── ErrorBoundary
├── Header (Nav)
│   ├── FlameLogo
│   └── NavItems × 7
└── Main
    └── PageRouter
        ├── Dashboard
        │   ├── Card
        │   ├── FlameLogo
        │   └── EChart (via WeeklyReport)
        ├── TopicRecommend
        │   ├── Card
        │   └── Modal
        ├── ProposalGenerator
        │   ├── Card / Modal / StepWizard
        │   ├── ProgressBar / TagInput
        │   └── Field (inline)
        ├── LiteratureSearch
        │  5│   ├── Card / Modal
        │   └── ResearchSummary (internal)
        ├── WeeklyReport
        │   ├── Card / Modal / ProgressBar
        │   ├── EChart
        │   └── ReportDetail (internal)
        ├── AIAssistant
        │   └── (inline chat UI)
        ├── Profile
        │   ├── Card / TagInput
        │   └── InfoField (internal)
        └── NotFound
```

## 数据流

```
用户操作 → setState → useLocalStorage → LocalStorage 持久化
     ↓
  React 重渲染 → 页面更新
```

**单向数据流**：App 持有所有状态（7 个 useLocalStorage），通过 props 向下传递给页面组件，页面通过回调函数向上通知状态变更。

## 关键设计决策

| 决策 | 原因 | 权衡 |
|------|------|------|
| 纯前端架构 | 开箱即用，零部署成本 | 数据仅存 LocalStorage，不跨设备 |
| useLocalStorage Hook | 统一持久化逻辑，7 处复用 | 无数据迁移机制 |
| 静态数据文件 | 课题/文献/竞赛数据内置，无需 API | 数据更新需发版 |
| Jaccard 相似度 | 实现简单，无需 ML 依赖 | 精度有限，无语义理解 |
| 自定义 Tailwind 主题 | 品牌色统一管理 | 增加配置复杂度 |