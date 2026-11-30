# 炬途项目规则（Trae）

完整准则见仓库根目录 AGENTS.md。核心要求：

- 只改必须改的行，不顺手重构，不新增依赖。
- 禁止 git add -A / git add .；路径从文件系统复制，不手打。
- 禁止用兜底值掩盖缺失数据；采用三态：成功 / 部分成功 / 失败。
- 交付必须自证：vitest 原始输出、build kB/gzip、git status --porcelain、每条改动的文件:行号。
- 说"已推送"必须贴 git status -sb 第一行且含 origin/分支名。
- 凡"用户能看到 X"，必须给文件:行号；组件类改动写人工自测步骤。
- 动画只动 transform/opacity，≤400ms；移动端点击目标 ≥44px，输入框 ≥16px。
- 用户可见错误要人话，不暴露 Key/token/堆栈；上游回显的 Key 片段替换为 [已隐藏]。
- 后端：没有 ACCESS_TOKEN 与限流，不允许公开部署。
