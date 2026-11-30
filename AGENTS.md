# AGENTS.md — 炬途 · AI 校园科创方案助手

## 0. 项目速览

- 前端：React 18 + Vite 5 + Tailwind + ECharts，路由用 hash（src/hooks/useHashRoute.js）
- 后端：FastAPI（server/），部署在腾讯云 SCF Web 函数，透明代理 POST /v1/chat/completions
- 线上前端：https://jutu-ai.surge.sh
- 线上后端：https://1544988510-0suhqw1mj6.ap-shanghai.tencentscf.com
- 数据：全部在 localStorage，无账号体系；备份靠导出/导入 JSON
- 它不是 Agent 框架：手写 while 循环 + 6 个工具 + 读写记忆。没有 Planner，不要宣称有。

## 1. 沟通

- 不要迎合。判断错了就直接说错了，第一句给结论，不要把结论埋在第三段。
- 先检查问题本身有没有错误前提。不确定就说不确定，不要用确定的语气猜。
- 编码前说明你的假设；有歧义先问，不要默默选一种然后做一大片。

## 2. 动手前

- 先读相关文件再改，不要凭记忆写代码。
- 多步骤任务先给计划：[步骤] → 验证方式，再动手。
- 只做被要求的事。没被要求的重构、美化、重命名，一律不做。

## 3. 改动纪律

- 只碰必须碰的行；匹配现有代码风格，不顺手"优化"相邻代码。
- 发现无关的坏味道：写进报告的"我发现但我没动"一节，不要动。
- 禁止 git add -A / git add .：只 add 你实际改过的具体文件。
- 路径一律从文件系统复制，不要手打（本项目已三次写错 services/tests 与 services/__tests__）。
- 不新增依赖。确需新增，先说清理由和替代方案。

## 4. 数据与错误

- 禁止用兜底值掩盖缺失数据（?? ''、|| 0、catch 后返回空数组）。该为空就直接抛错或进失败态。
- 三态：成功 / 部分成功 / 失败。部分成功必须告诉用户缺了什么。
- 业务逻辑里不要 try/catch 包住整段再返回假值。错误向上抛，在边界（UI 或 HTTP 层）统一捕获。
- 用户可见的错误必须是人话，且不能暴露 Key、token、内部堆栈。上游回包若回显了 Key 片段（如 ***2e34），必须替换为 [已隐藏]。
- 凡"用户能看到 X"，交付必须给出 文件:行号。

## 5. 交付与自证（本项目完成标准）

- `npx vitest run` 的原始输出，总数不得少于上一轮。
- `npm run build` 成功，并贴出 index 与各 chunk 的 kB / gzip 数字。
- `git status --porcelain` 为空。
- 每条改动：文件:行号 + 改前 3-5 行 + 改后 3-5 行。
- 说"已推送"必须贴出 `git status -sb` 第一行，且含 origin/分支名。
- 最后一节「我没做到 / 不确定的」，如实写，不许留空。

## 6. 测试

- 以纯函数测试为主。组件状态与错误路径的 bug 测不到，必须人工走一遍并写清步骤与看到的结果。
- 改行为时同步改断言：测试会固化旧的错误行为。
- 不要 mock 到只剩自我断言。

## 7. 视觉与交互

- 品牌色沿用朱橙 #F97316，不要改成黑白蓝。
- 动画只动 transform / opacity；严禁动 width / height / margin / padding / top / left。
- 组件过渡 ≤400ms，反馈类 ≤200ms；按钮要有轻微按压缩放。
- 移动端：点击目标 ≥44px，输入框字号 ≥16px（防 iOS 自动缩放），优先单栏。
- 尊重 prefers-reduced-motion。
- 新增元素不要引入 emoji，沿用现有图标；文案精简，不滥用标点。

## 8. 部署与环境

- Windows 终端用 pwsh 7，不要用 Windows PowerShell 5.1。
- 前端：`VITE_API_BASE=<后端地址> npm run build` → `npx surge dist jutu-ai.surge.sh`。
- 部署后先核对线上 index.html 引用的 JS hash 是否等于本地 dist/ 里的文件名；不一致就是没生效。
- 手机端另有 PWA 缓存：改 public/ 下的资源要同步升 public/sw.js 的 CACHE_NAME。
- 后端：server/ 打包上传 SCF；server/scf_bootstrap 必须保持 LF（.gitattributes 已锁）。

## 9. 踩过的坑（不要再踩）

- 配置漂移：localStorage 里的旧 baseURL 会覆盖新默认值 → getConfig 必须剔除 baseURL 再合并。
- 静态站/线上部署存在"半更新窗口"与模块缓存，报"没有这个函数/属性"先重启再看，别急着改代码。
- SSE 分帧靠文本层的 \\n\\n，不要动；HTTP 压缩层交给 httpx aiter_bytes。
- 模型会少字段、改字段名：凡让模型复制字段当主键，就要假设它一定改。
- 静默失败比崩溃危险：兜底不是为了不崩，是为了崩得清楚。

## 10. 禁止

- 禁止提交 .env、server/_scf_pkg/、_wheels/、dist/、node_modules/。
- 禁止在没有 ACCESS_TOKEN 与限流的情况下公开后端。
- 禁止把模型 Key 写进前端代码或 localStorage（当前架构已移除，前端只带 X-Access-Token）。
