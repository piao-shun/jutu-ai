# 码道使用证明 · 截图索引

> 本文件夹存放炬途项目使用华为云 CodeArts 代码智能体开发过程的证明材料。
> 每张截图证明一个具体事实，与 `docs/开发过程证明.md` 中的文字记录互为印证。
>
> **使用说明**：按下方文件名截取/保存图片到本文件夹即可，无需改动其他内容。
> 截图来源优先级：CodeArts 会话记录 > AtomGit 网页（`atomgit.com/tybx_/my-first-repo`）> 本地终端。

---

## 证据一：核心功能开发的 AI 交互对话与 Prompt

### 01-agent-架构对话.png
- **证明**：垂直智能体执行器（规划→工具循环→反思闭环）的架构由 AI 辅助设计生成
- **截图内容**：CodeArts 会话中，输入"设计智能体执行器（多步任务规划+工具调用+反思闭环+无Key降级）"的 Prompt 与 AI 输出的 `agent.js` 结构
- **截法**：CodeArts 会话记录；找不到旧会话时，可用 `git show 519bb16 --stat` 终端截图替代

### 02-假数据排查对话.png
- **证明**：文献库捏造数据由 AI 审计定位（三类指纹：模板标题/编号作者/模板摘要）
- **截图内容**：CodeArts 会话中"审计文献库真实性"的 Prompt + AI 输出的审计结论
- **截法**：CodeArts 会话记录；找不到时可用本文件夹 08/09 两张数据图替代

### 03-防造假断言对话.png
- **证明**：17+ 条防再犯测试断言由 AI 生成并人工核验迭代（含一次断言过严的修正）
- **截图内容**：CodeArts 会话中"为文献数据层生成防再犯断言"的 Prompt + AI 输出的 `literatures.test.js` 断言
- **截法**：CodeArts 会话记录；找不到时截 `atomgit.com/.../blob/main/src/data/__tests__/literatures.test.js` 页面替代

## 证据二：代码生成、重构、排错的过程记录

### 04-商业计划书AI生成diff.png
- **证明**：商业计划书生成器（9 步向导 + BP 知识库 + 雷达评分 + 格式核验）单次 AI 生成约 2200 行
- **截图内容**：AtomGit 提交页点开"feat: 商业计划书生成器"提交（84cda83 附近），显示新增文件与行数
- **截法**：浏览器打开 `atomgit.com/tybx_/my-first-repo/commits/main` → 点开该提交 → 截 diff 概览（能看到 +2235 行）

### 05-OBS死代码重构.png
- **证明**：AI 辅助识别并删除未启用的 OBS 死代码（4 文件），保持"文档与代码一致"
- **截图内容**：删除 `obs.js / cloud.js / deploy-obs.sh / export-data.sh` 的 diff
- **截法**：提交页点开"refactor: 删除OBS死代码"提交（27b649a）截 diff；或本地终端 `git show 27b649a --stat`

### 06-构建报错定位修复.png
- **证明**：AI 定位 AIAssistant.jsx 重复 JSX 块导致的构建语法错误并修复
- **截图内容**：报错信息（SyntaxError）→ AI 定位重复块 → 修复后构建通过
- **截法**：CodeArts 会话记录；找不到时本地终端 `git show 5427987 --stat`（可见 -31 行重复块）

## 证据三：开发过程与数据可信度

### 07-AtomGit提交历史.png
- **证明**：20+ 次结构化提交，每次对应完整功能/修复闭环
- **截图内容**：提交历史列表（早期"丰富README"到最新"v1.6.0 release wrap-up"）
- **截法**：浏览器打开 `atomgit.com/tybx_/my-first-repo/commits/main` 整页截图

### 08-真假文献对比+DOI验证.png ⭐ 核心证据
- **证明**：捏造文献已清除，verified 文献全部带可点击核验的真实 DOI
- **截图内容**（三合一拼图，或两张并列）：
  1. 清理前的假条目（`张22, 王22` / `前沿技术研究与系统实现3` / `doi: '10.9020/zh.2026'`，见提交 b264e38 的 diff）
  2. 当前真实条目（`10.1109/tpami.2022.3152247`，见 `literatures.js` 中 verified 段）
  3. DOI 点开验证：浏览器访问 `https://doi.org/10.1109/tpami.2022.3152247`，IEEE 页面标题《A Survey on Vision Transformer》
- **截法**：AtomGit blob 页搜 `tpami` + 浏览器打开 DOI + 提交页看假数据 diff

### 09-治理前后数据对比.png
- **证明**：文献库 684 篇（约半数捏造）→ 335 篇（31 篇真实 DOI），17+ 条防造假断言全绿
- **截图内容**：
  1. 终端/网页三个数字：治理前 684（`git show 13f1a74:src/data/literatures.js`）→ 清假后 304（bce4e18）→ 注入真实 DOI 后 335（当前）
  2. `npm test` 文献断言全绿的终端输出（87 个数据层用例 PASSED）
- **截法**：本地终端逐行执行后截屏；网页替代方案为 AtomGit blob 页 `src/data/literatures.js` 顶部行数

---

## 截图完成后

1. 确认 9 个文件都在本文件夹、文件名与本索引一致
2. 在 AtomGit 网页上逐张点开检查清晰度（能看清 DOI、代码关键字）
3. 将本 README 提交推送
4. `docs/开发过程证明.md` 中的 `[截图待补]` 占位符可同步替换为：
   `![描述](../codearts_proof/文件名.png)`
