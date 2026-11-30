# 炬途 · AI 校园科创方案助手

> 一个手写 function-calling 循环的垂直 Agent：从"我想做个校园科创项目"到一份带来源标注的申报方案。

**在线体验**：[https://jutu-ai.surge.sh](https://jutu-ai.surge.sh)　（免费静态托管，国内访问可能需要几秒）

![对话与工具调用](screenshots/ai_new.png)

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

## 三个值得看的地方

### 1. 手写 Agent Loop，而不是用一个框架

主循环在 `src/services/agent.js`：`while (iteration < MAX_ITERATIONS)`，`MAX_ITERATIONS = 6`。

- 流式返回下，工具调用的参数是**分片到达**的，按 `tc.index` 累加 `arguments` 再 `JSON.parse`（`src/services/llm.js`）
- 每条 `role: "tool"` 消息的 `tool_call_id` 与上一轮 assistant 的 `tool_calls` 严格对应
- 中间状态通过 `onStep / onToolCall / onToolResult` 回调暴露给界面，用户能看见"它正在查什么"

### 2. 9 个工具，单一注册表

| 工具 | 做什么 |
|---|---|
| `search_topics` | 从 229 条课题库里检索方向 |
| `search_literature` | 335 条文献检索（含 DOI 校验） |
| `get_competitions` | 竞赛信息与时间节点 |

| `get_majors_and_fields` | 专业与学科方向映射 |
| `analyze_novelty` | TF-IDF 查重，判断选题是否撞车 |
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
npm run dev      # 开发
npm test         # 229 用例
npm run build    # 产物在 dist/
```

首次使用在设置里填自己的 API Key（前端直连模型，Key 只存在本机浏览器）。

---

## 已知限制（诚实清单）

1. ~~API Key 存在浏览器 localStorage~~ **已解决**：模型 Key 已挪到服务端（FastAPI 代理），前端不再持有 Key，localStorage 永不落 apiKey。
2. **没有 Planner** —— 需要"模型自己拆子任务"的场景做不到，8 步是固定流程。
3. ~~单包 583 KB（gzip）~~ **已解决**：代码分割后首屏 gzip 80.83 kB（文献在线化后），echarts/react 独立 chunk。
4. **国内访问依赖第三方静态托管** —— surge.sh 在国内不稳定。
5. **移动端安装包（APK）已遗失** —— 当前只有 Web/PWA 可用。
6. **查重功能已下线** —— 原实现基于内置 335 条文献库，数据来源不可靠。后续如需查重，应接入专业查重服务，不做本地近似比对。

## 数据说明

题库 229 条、知识问答 57 条、竞赛 12 条、商业计划书参考 28 条，为结构化整理的**离线知识库**，随代码一起发布。
文献检索已改为在线（OpenAlex / Crossref），不再内置文献数据——**数据不完整比没有更危险**。
