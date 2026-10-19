# 变更日志

本项目遵循 [语义化版本](https://semver.org/lang/zh-CN/) 规范。

## [1.6.0] - 2026-10-19

### 新增
- 答辩评分接入大模型真实评估：有 API Key 时由 LLM 按"内容质量而非字数"逐维度评分，输出评委点评 + 针对性建议；无 Key / 超时 / 异常自动降级为规则评分并明确标注
- LLM 评分超时保护（60s Promise.race）+ JSON 稳健解析 + 分数夹取 0-100
- AIAssistant 双模型端点切换：DeepSeek / 华为云 ModelArts（OpenAI 兼容协议，一键切换 baseURL+model）
- README 新增「差异化创新点：科创领域数据可信度治理机制」章节
- docs/开发过程证明.md：码道深度使用记录（Prompt 实录 + 数据治理四轮闭环 + 调试排错）
- 答辩评分 LLM 降级路径单测（超时/解析失败/越界夹取）

### 修复
- 答辩 LLM 评分无超时保护：请求挂起时按钮卡在"评分中"→ 60s 超时降级
- AIAssistant.jsx 编辑残留导致重复 JSX 块（构建语法错误）
- README 平台命名修正：代码托管如实标注为 AtomGit（clone 地址修正）
- README 华为云接入表述如实精简：CodeArts（开发智能体）+ ModelArts（推理端点）

### 移除
- OBS 静态托管/数据存储死代码（obs.js/cloud.js/deploy-obs.sh）：功能未启用且无业务调用，删除以保持文档与代码一致

## [1.5.0] - 2026-10-17

### 新增
- 文献在线学术检索：接入 Semantic Scholar（2亿+论文）和 OpenAlex（2.4亿+作品），支持 CORS 浏览器直连
- 文献粘贴导入：从知网/万方/Google Scholar 复制文本，自动解析标签格式/引文格式/自由文本，批量导入
- 导入文献来源标签 + 可删除，与内置文献合并展示
- 商业计划书生成器：9步向导 + AI逐字段生成 + 互联网+雷达评分 + Word预览 + 保存/加载/删除
- academicApi.js 单测（10 tests）+ parseLiterature.js 单测（12 tests）

## [1.4.0] - 2026-10-17

### 新增
- 申报书 AI 逐字段生成：10个字段支持 ✨AI 生成按钮，有 Key 走 LLM、无 Key 走模板降级
- AI 生成超时保护（60s Promise.race）+ LLM 返回内容清洗（去代码块/前缀）
- specificGoals AI 生成后自动解析回数组（防 P0 崩溃）
- aiGenerate.js 单测覆盖（buildContext/templateGenerate/parseSpecificGoals）
- 移动端非首页返回栏（← 返回 + 当前页面名）
- GitHub Actions CI 守护（build + test）
- 全局 UIContext Provider（Toast + Confirm），消除各页面重复实例

### 修复
- 申报书底部按钮移动端拥挤：功能按钮可水平滚动行 + 上一步/下一步独占一行
- AI 悬浮球可拖拽（Pointer Events + touch-action:none + setPointerCapture try-catch）
- RubricScorer「码道深度使用」恒75分 → 基于内容关键词真实评估
- 答辩题库洗牌改 Fisher-Yates 无偏算法
- API Key 空值保存校验 + toast 提示
- 图标按钮 aria-label 无障碍提升

### 变更
- 删除死代码 useToast.jsx / useConfirm.jsx（功能迁至 UIContext.jsx）
- Field 组件扩展可选 aiField/onAiGenerate/aiLoading props

## [1.3.0] - 2026-10-17

### 新增
- AI 模拟答辩页面：3种答辩类型×3种难度×45道题，4维度评分（内容完整性/逻辑性/表达清晰度/创新性）
- 答辩记录持久化 + 历史查看
- useConfirm / useToast Hooks（Promise化确认弹窗 + Toast通知）
- Hash 路由（useHashRoute Hook）

### 修复
- updateArrayItem 字符串数组数据损坏 bug
- AIAssistant 离线模式 thinking 状态竞态（setTimeout → await Promise）
- AIAssistant 降级 fallback 无异常处理
- ProposalGenerator handleReview 状态卡死 + window.open 空检查
- exportProposal.js 原生 alert 替换为返回错误对象
- App.jsx 移动端数据管理入口可见
- RubricScorer「码道深度使用」恒75分 → 基于申报书内容真实评估
- 答辩题库洗牌算法改 Fisher-Yates
- 评分增加"仅供参考"说明

### 变更
- STORAGE_KEYS 增加 jutu_defense_records（导出/导入含答辩历史）
- package.json 删除无效 allowScripts 字段
- esbuild 升级至 0.25.0 + overrides 解决 Node.js v24 兼容性

## [1.2.0] - 2026-10-16

### 新增
- 垂直智能体改造：AI Agent 执行器（规划+反思链）、LLM 推理层、RAG 检索、9个工具定义
- 离线模式问答（10类问题模式匹配 + 知识库检索）
- 事实核验链（review_proposal 工具，7维核验）
- 中文分词 bigram 相似度计算
- 悬浮助手组件（FloatingAssistant，上下文感知问答）
- services 层单元测试（rag/offline/agent，34条测试）

### 修复
- 聊天记录上限50条 + 存储失败提示
- 竞赛日期移入数据文件
- 反思闭环多维度评分改进

## [1.1.0] - 2026-10-14

### 新增
- README.md / LICENSE / .gitignore / CONTRIBUTING.md
- ESLint + Prettier 配置
- ErrorBoundary 全局错误边界
- NotFound 404 页面
- ThemeToggle 深色模式
- 数据导出/导入功能
- SEO meta 标签
- docs/ 设计文档

### 修复
- vite 端口冲突修复

## [1.0.0] - 2026-10-12

### 新增
- 首页仪表盘：科创数据可视化概览、每日金句、推荐竞赛
- 选题推荐：基于专业/领域/难度的智能筛选、收藏管理、一键生成申报书
- 申报书生成器：8 步分步向导、草稿自动保存、预览与多方案管理
- 文献检索：关键词搜索、选题查重、研究思路提炼、收藏管理
- 周报管理：周报创建/编辑/删除、进度条可视化、ECharts 统计图表
- AI 助手：基于知识库的智能问答、快捷问题分类、对话历史持久化
- 个人中心：用户画像、兴趣标签管理、过往经验记录、数据汇总
- LocalStorage 持久化 Hook（useLocalStorage）
- 语义相似度计算工具（Jaccard、Cosine、TopicSimilarity）
- 自定义 Tailwind 主题（jutu 暖色系 + dark 暗色系）
- 火焰 Logo SVG 动画组件
- 响应式布局（桌面端侧边栏 + 移动端折叠菜单）

### 技术栈
- React 18.3 + Vite 5.3 + Tailwind CSS 3.4 + ECharts 5.5