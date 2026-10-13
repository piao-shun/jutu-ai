# 炬途 · AI校园科创方案助手

> 炬火引路，奔赴征途 —— 基于大模型 + RAG + 工具调用的垂直智能体，助力高校师生科技创新竞赛全流程

---

## 📖 项目简介

**炬途** 是一款面向高校师生的科技创新竞赛辅助平台。项目围绕"选题—申报—文献—周报—答辩"全生命周期，以 **垂直智能体** 为核心，集成大语言模型推理、RAG 知识检索、工具调用、任务规划与反思闭环，为参赛团队提供从零到一的 AI 驱动科创方案生成能力。

### 核心价值

| 痛点 | 炬途解决方案 |
|------|-------------|
| 选题迷茫，不知从何入手 | 基于兴趣画像的智能课题推荐，匹配度评分 |
| 申报书撰写耗时费力 | AI 方案生成器，分步引导自动生成申报草案 |
| 文献检索分散低效 | 跨源文献聚合搜索，一键收藏与关联推荐 |
| 科研进度难以追踪 | 周报管理面板，可视化展示阶段性成果 |
| AI 对话不够专业 | **垂直智能体**：RAG 注入领域知识 + 6 大工具调用 + 多步规划 + 反思优化 |

---

## 🤖 垂直智能体架构

炬途的 AI 助手不是简单的聊天机器人，而是一个完整的 **垂直智能体** 系统：

```
用户提问
  │
  ▼
┌─────────────────────────────────┐
│         智能体执行器             │
│      (src/services/agent.js)    │
│                                 │
│  1. 构建系统提示词（含用户画像）  │
│  2. RAG 检索领域知识注入上下文    │
│  3. 调用 LLM 生成执行计划        │
│  4. 循环：工具调用 → 结果反馈     │
│  5. 反思：评估答案质量并补充      │
│  6. 输出最终回答 + 知识来源       │
└─────────────────────────────────┘
  │         │         │
  ▼         ▼         ▼
┌─────┐ ┌─────┐ ┌─────────┐
│ LLM │ │ RAG │ │ 6 Tools │
└─────┘ └─────┘ └─────────┘
```

### 六大工具能力

| 工具 | 功能 |
|------|------|
| `search_topics` | 检索科创课题库，按关键词/专业/难度筛选 |
| `search_literature` | 检索文献库，支持关键词和分类筛选 |
| `get_competitions` | 获取竞赛信息列表 |
| `generate_proposal_outline` | 根据课题自动生成申报书大纲 |
| `analyze_novelty` | 分析课题创新性，评估研究价值 |
| `get_majors_and_fields` | 获取专业方向与研究领域映射 |

### RAG 知识检索

将课题库、文献库、知识库、竞赛信息转化为可检索文档，通过语义匹配注入 LLM 上下文，确保回答基于真实数据而非幻觉。

### 反思闭环

智能体在生成初步回答后，自动评估答案的完整性和准确性，必要时补充工具调用，最多迭代 6 轮，确保输出质量。

---

## 📸 功能截图

### 首页仪表盘
![首页仪表盘](./screenshots/dashboard.jpg)

### 选题推荐
![选题推荐](./screenshots/topic.jpg)

### 申报书生成器
![申报书生成器](./screenshots/proposal.jpg)

### 文献检索
![文献检索](./screenshots/literature.png)

### 周报管理
![周报管理](./screenshots/weekly.png)

### AI 助手（垂直智能体）
![AI助手](./screenshots/ai.png)

### 个人中心
![个人中心](./screenshots/profile.png)

---

## ✨ 功能模块

### 🏠 首页仪表盘
- 科创数据可视化概览（ECharts 动态图表）
- 收藏课题 / 申报方案 / 文献收藏 / 周报数量统计
- 快捷导航与每日科创金句

### 🎯 选题推荐
- 基于用户专业与兴趣的智能课题匹配
- 课题热度标签、难度分级、方向筛选
- 一键收藏 & 一键生成申报书

### 📝 申报书生成器
- 分步向导（StepWizard）引导填写
- AI 辅助生成研究背景、技术路线、预期成果
- 草稿自动保存（LocalStorage 持久化）
- 多方案管理与导出

### 📚 文献检索
- 关键词检索 + 语义相似度推荐
- 文献分类标签与收藏管理
- 热门文献排行与关联推荐

### 📊 周报管理
- 科研进展周报创建与编辑
- 进度条可视化（ProgressBar 组件）
- 历史周报归档与回顾

### 🤖 AI 助手（垂直智能体）
- **大模型驱动**：接入 DeepSeek API，支持流式响应
- **RAG 知识注入**：自动检索课题/文献/竞赛知识，注入上下文
- **工具调用**：6 大专业工具，支持多步规划与执行
- **反思闭环**：自动评估答案质量，迭代优化
- **流式打字效果**：实时展示 AI 思考过程
- **工具执行可视化**：展示每一步工具调用与结果
- **知识来源展示**：标注回答依据的知识来源
- **API Key 设置**：内置设置面板，支持自定义 API 配置
- **离线模式回退**：无 API Key 时自动降级为本地知识匹配
- 对话历史持久化存储

### 👤 个人中心
- 用户画像（专业、年级、兴趣方向）
- 偏好设置与兴趣标签管理（TagInput 组件）
- 个人数据统计概览

---

## 🛠 技术栈

| 分类 | 技术 | 版本 |
|------|------|------|
| 前端框架 | React | 18.3 |
| 构建工具 | Vite | 5.3 |
| 样式方案 | Tailwind CSS | 3.4 |
| 数据可视化 | ECharts | 5.5 |
| 大语言模型 | DeepSeek API | - |
| AI 架构 | RAG + Tool Calling + ReAct | - |
| 状态管理 | React Hooks + useLocalStorage | - |
| 代码规范 | ESLint + Prettier | - |
| 单元测试 | Vitest | - |
| 包管理 | npm | - |

### 架构特点

- **垂直智能体**：LLM + RAG + 工具调用 + 任务规划 + 反思闭环，非简单聊天机器人
- **零后端依赖**：纯前端架构，数据通过 LocalStorage 持久化，开箱即用
- **模型可切换**：修改 `src/config/ai.js` 中 baseURL 即可切换到任意 OpenAI 兼容 API
- **组件化设计**：7 个通用组件 + 7 个页面组件，高复用低耦合
- **响应式布局**：适配桌面端与移动端，侧边栏自适应折叠
- **自定义主题**：Tailwind 自定义 `jutu` 暖色系 + `dark` 暗色系双主题
- **错误边界**：ErrorBoundary 组件捕获异常，优雅降级
- **SEO 优化**：Open Graph / Twitter Card meta 标签

---

## 📁 项目结构

```
my-first-repo/
├── public/                     # 静态资源
├── src/
│   ├── components/             # 通用组件
│   │   ├── Card.jsx            # 卡片容器
│   │   ├── EChart.jsx          # ECharts 封装
│   │   ├── ErrorBoundary.jsx   # 错误边界
│   │   ├── FlameLogo.jsx       # 火焰 Logo（SVG 动画）
│   │   ├── Modal.jsx           # 模态框
│   │   ├── ProgressBar.jsx     # 进度条
│   │   ├── StepWizard.jsx      # 分步向导
│   │   ├── TagInput.jsx        # 标签输入
│   │   └── ThemeToggle.jsx     # 深色模式切换
│   ├── pages/                  # 页面组件
│   │   ├── Dashboard.jsx       # 首页仪表盘
│   │   ├── TopicRecommend.jsx  # 选题推荐
│   │   ├── ProposalGenerator.jsx # 申报书生成器
│   │   ├── LiteratureSearch.jsx  # 文献检索
│   │   ├── WeeklyReport.jsx    # 周报管理
│   │   ├── AIAssistant.jsx     # AI 助手（垂直智能体）
│   │   ├── Profile.jsx         # 个人中心
│   │   └── NotFound.jsx        # 404 页面
│   ├── config/
│   │   └── ai.js               # AI 配置（模型/API/提示词）
│   ├── services/               # 智能体核心服务
│   │   ├── llm.js              # LLM 推理（OpenAI 兼容接口）
│   │   ├── rag.js              # RAG 知识检索
│   │   ├── tools.js            # 6 大工具定义与执行
│   │   └── agent.js            # 智能体执行器（规划+反思）
│   ├── data/                   # 静态数据
│   │   ├── competitions.js     # 竞赛信息
│   │   ├── knowledge.js        # 知识库
│   │   ├── literatures.js      # 文献数据
│   │   ├── majors.js           # 专业方向
│   │   ├── quotes.js           # 科创金句
│   │   └── topics.js           # 课题数据
│   ├── hooks/
│   │   └── useLocalStorage.js  # LocalStorage 持久化 Hook
│   ├── utils/
│   │   ├── date.js             # 日期格式化
│   │   ├── similarity.js       # 语义相似度计算
│   │   ├── text.js             # 文本处理工具
│   │   ├── export.js           # 数据导出/导入
│   │   └── __tests__/          # 单元测试
│   ├── App.jsx                 # 主应用（路由 & 布局）
│   ├── main.jsx                # 入口
│   └── index.css               # 全局样式
├── docs/                       # 设计文档
│   ├── architecture.md         # 架构设计
│   ├── features.md             # 功能规格
│   └── tech-stack.md           # 技术栈说明
├── screenshots/                # 功能截图
├── index.html                  # SEO meta 标签
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
├── .eslintrc.cjs               # ESLint 配置
├── .prettierrc                 # Prettier 配置
├── CHANGELOG.md                # 版本变更日志
├── CONTRIBUTING.md             # 贡献指南
└── package.json
```

---

## 🚀 快速开始

### 环境要求

- Node.js >= 18
- npm >= 9

### 安装与运行

```bash
# 克隆仓库
git clone https://gitcode.com/tybx_/my-first-repo.git
cd my-first-repo

# 安装依赖
npm install

# 启动开发服务器
npm run dev
```

浏览器访问 `http://localhost:5173` 即可使用。

### 配置 AI 模型

1. 进入应用后点击「AI 助手」页面
2. 点击右上角 ⚙ 设置图标
3. 输入 DeepSeek API Key（[获取地址](https://platform.deepseek.com/api_keys)）
4. 开始对话，智能体将自动调用 RAG 和工具

> 未配置 API Key 时，AI 助手自动降级为离线模式（本地知识匹配），仍可基本使用。

### 构建部署

```bash
# 生产构建
npm run build

# 本地预览构建产物
npm run preview
```

构建产物输出至 `dist/` 目录，可部署至任意静态托管平台。

---

## 🎨 设计理念

- **炬火**：象征热情与指引，Logo 采用火焰动效，寓意"星星之火可以燎原"
- **暖色主题**：主色调 `jutu` 暖橙系，营造积极向上的科创氛围
- **暗色侧栏**：深色导航栏搭配暖色高亮，层次分明
- **极简交互**：无冗余弹窗，操作流畅自然

---

## 📌 适用场景

- 高校大学生创新创业训练计划项目（大创）
- "挑战杯"、"互联网+"等科技创新竞赛参赛准备
- 毕业设计课题选题与方案撰写
- 科研团队项目进度管理

---

## 📄 开源协议

本项目采用 [MIT License](./LICENSE) 开源协议。

---

## 🙏 致谢

感谢所有为高校科技创新教育贡献力量的师生与开发者。

> 一束微光亦可燎原，炬火引路，奔赴征途。