# 贡献指南

感谢您对炬途项目的关注！欢迎参与贡献。

## 开发环境

```bash
git clone https://gitcode.com/tybx_/my-first-repo.git
cd my-first-repo
npm install
npm run dev
```

## 代码规范

- 使用 ESLint + Prettier 进行代码检查和格式化
- 缩进：2 空格
- 引号：单引号
- 分号：行尾不加分号
- 组件使用函数式组件 + Hooks
- 命名：组件 PascalCase，函数/变量 camelCase，常量 UPPER_SNAKE_CASE

## 提交规范

遵循 [约定式提交](https://www.conventionalcommits.org/zh-hans/)：

```
<type>(<scope>): <description>

type: feat | fix | docs | style | refactor | test | chore
```

示例：
- `feat(proposal): 新增申报书导出 PDF 功能`
- `fix(dashboard): 修复图表不渲染问题`
- `docs: 更新 README 使用说明`

## 分支策略

- `main`：稳定分支
- `dev`：开发分支
- `feature/<name>`：功能分支
- `fix/<name>`：修复分支

## PR 流程

1. Fork 仓库并创建功能分支
2. 编写代码并确保通过 lint 检查
3. 提交 PR 并描述变更内容
4. 等待 Code Review

## 项目结构

详见 [README.md](./README.md) 中的项目结构部分。