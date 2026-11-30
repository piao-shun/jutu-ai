# 炬途 · AI 校园科创方案助手

> 一个手写 function-calling 循环的垂直 Agent：从"我想做个校园科创项目"到一份带来源标注的申报方案。

**在线体验**：[https://jutu-ai.surge.sh](https://jutu-ai.surge.sh)　（免费静态托管，国内访问可能需要几秒）

![首屏](docs/images/01-overview.png)

![AI 助手 · 工具调用与来源标注](docs/images/02-assistant1.png)

![AI 助手 · 完整回答与知识来源](docs/images/02-assistant2.png)

![文献在线检索（OpenAlex / Crossref）](docs/images/03-literature.png)

![深色模式](docs/images/04-dark.png)

---

## 它是什么

面向高校学生的科创竞赛辅助工具，覆盖 `选题 → 文献 → 申报书 → 答辩` 一条线。核心不是"套一个大模型接口"，而是**一个自己写的 Agent 循环**：

```
用户提问
  → 模型决定调哪个工具（Tool Call）
  → 代码执行工具，把结果回填给模型
  → 模型继续判断：还要不要查
  → 最多 6 轮，最后流式输出答案，并标注每条信息来自哪个工具
```

## 它不是什么（重要）

- **没有 Planner**。8 步表单是写死的流程，不是模型自己规划出来的子任务。
- **不是 Multi-Agent**。只有一个循环、一个模型，没有多个角色互相讨论。
- **不是微调模型**。全部能力来自提示词 + 工具 + 检索。

把边界写清楚，比多写三个"企业级"更值钱。

---

## 近期变化（简而精改造）

- **文献**：从内置 335 条示例库改为 **OpenAlex / Crossref 在线检索**（2.4 亿+ 真实论文，含 DOI 与被引次数）。
- **政策**：不再内置任何政策条文，改为输入关键词**一键跳转官方网站核对**（Bing site:gov.cn）。
- **数据备份**：一键导出 / 导入 JSON（含商业计划书），换设备不丢数据；清空需手输确认词。
- **Markdown 导出**：申报书、商业计划书、周报均可一键导出为 .md（带 BOM，Word 打开中文不乱码）。
- **图片检索**：已移除（SVG 占位图对正式申报无价值）。
- **首屏体积**：代码分割 + echarts 按图表类型拆分，首屏 gzip 从 583 kB 降到 81 kB。

---

## 三个值得看的地方

### 1. 手写 Agent Loop，而不是用一个框架

主循环在 `src/services/agent.js`：`while (iteration < MAX_ITERATIONS)`，`MAX_ITERATIONS = 6`。

- 流式返回下，工具调用的参数是**分片到达**的，按 `tc.index` 累加 `arguments` 再 `JSON.parse`（`src/services/llm.js`）
- 每条 `role: "tool"` 消息的 `tool_call_id` 与上一轮 assistant 的 `tool_calls` 严格对应
- 中间状态通过 `onStep / onToolCall / onToolResult` 回调暴露给界面，用户能看见"它正在查什么"

### 2. 6 个工具，单一注册表

| 工具 | 做什么 |
|---|---|
| `search_topics` | 从 229 条课题库里检索方向 |
| `search_literature` | 在线检索真实文献（OpenAlex / Crossref，2.4 亿+ 论文，含 DOI 与被引次数） |
| `get_competitions` | 竞赛信息与时间节点 |
| `get_majors_and_fields` | 专业与学科方向映射 |
| `generate_proposal_outline` | 按模板拼申报书骨架 |
| `review_proposal` | 7 项规则核验（不是让模型自己打分） |


`src/services/tools.js` 里每个工具是 `{ name, definition, handler }` 一条，`TOOL_DEFINITIONS` 由它派生——**新增工具只加一条，不会漏改第 2、3 处**。

### 3. 出错时能说清错在哪（这一层最花时间）

| 能力 | 实现 |
|---|---|
| 工具失败不炸循环 | 参数非法 / 执行抛错 → 回填 `{ error }` 给模型，让它自己修正或换路 |
| 重复调用检测 | 同一工具 + 同一参数：第 2 次拦下并提示，第 3 次中断并降级回答 |
| 请求超时 | `AbortController` 60 秒**真取消**，不是 `Promise.race` 假超时 |
| 失败重试 | 只对超时 / 429 / 5xx 重试 1 次；4xx 不重试 |
| Context 预算 | 估算 token（中文 1 字 1 token、其余 4 字符 1 token），24K 告警、32K 按轮压缩 |
| 按轮压缩 | 压缩必须以"一轮"为单位整体替换，否则 `tool_calls` 与 `tool` 消息配对断裂会 400 |

测试：**229 个用例，20 个文件**（`npm test`）。

---

## 一个真实踩过的坑

事实核验结果从来没生效过。原因：

```js
const reviewResult = executeTool('review_proposal', data);  // 少了 await
for (const c of reviewResult.checks || []) { ... }          // 恒为 undefined，被兜底吞掉
```

`|| []` 安静地把 bug 变成了"这个功能不存在"。

**兜底不是为了不崩，是为了崩得清楚。**

---

## 技术栈

React 18 · Vite 5 · Tailwind · ECharts · Vitest
模型：DeepSeek / 华为云 ModelArts（同一套 OpenAI 兼容协议，可一键切换）

## 本地运行

```bash
npm install
npm run dev      # 开发（需同时启动 server/：cd server && .venv\Scripts\python -m uvicorn main:app --port 8000）
npm test         # 199 用例
npm run build    # 产物在 dist/
```

模型 Key 由服务端持有（server/.env 配置），前端不再接触任何 Key。

---

## 已知限制（诚实清单）

1. **查重功能已下线** —— 原实现基于内置 335 条文献库，数据不可靠；如需查重请使用专业查重服务。
2. **周报与团队协作为早期版本** —— 后续将重构为"进度记录 + 角色分工建议"。
3. **手机端安装（PWA）依赖 Chrome 与 Google 服务** —— 国产浏览器可能不提供"添加到主屏幕"。
4. **对话与生成内容由大模型产生，可能存在错误** —— 请自行核对。

## 数据说明

- **文献数据**：实时来自 OpenAlex / Crossref，不落库、不内置。
- **用户数据**：仅保存在浏览器 localStorage，不上传服务器。
- **模型 API Key**：保存在服务端环境变量（server/.env），前端不接触。
