# 项目级 AI skills

安装日期：2026-10-28。范围：本项目 .agents/skills/，目标 agent 为 Codex，不使用全局 skill 目录。第三方文件保留官方分发内容，格式化与项目 lint 不扫描这些文件。

## React Best Practices

- 官方来源：https://github.com/vercel-labs/agent-skills
- skill 路径：skills/react-best-practices，安装后的名称为 vercel-react-best-practices。
- 作者：Vercel Engineering；上游声明 MIT，skill metadata 版本为 1.0.0。
- 官方安装方式：https://github.com/vercel-labs/agent-skills#installation
- CLI：skills 1.7.4。官方项目级安装命令加选定 skill、agent、复制文件与非交互参数：

```powershell
npx.cmd --yes skills@1.7.4 add vercel-labs/agent-skills --skill vercel-react-best-practices --agent codex --copy --yes
```

不使用 -g；--copy 避免 Windows 符号链接权限要求。skills-lock.json 保存来源、路径和上游内容 hash；不要将它与 npm 的依赖锁混淆。

适用：React 组件、请求并发、缓存、重复渲染与按需加载。这里使用 React Router 的 lazy 和 TanStack Query；Next.js、RSC、SSR、next/dynamic、SWR 等专用方案不能直接搬入。不要为了遵循举例代码添加第二个路由或缓存方案。

使用示例：

```text
$vercel-react-best-practices 检查知识库功能的请求、衍生状态和渲染，保留 Vite SPA 技术栈。
```

检查和更新：在项目根运行 npx.cmd skills@1.7.4 list，或 npx.cmd skills@1.7.4 update vercel-react-best-practices。更新后查看官方文件和 skills-lock.json 的差异，再运行项目检查。

## Impeccable

- 官网：https://impeccable.style/
- 官网指向的官方仓库：https://github.com/pbakaus/impeccable
- 安装说明：https://github.com/pbakaus/impeccable#installation
- 官方 CLI 与 skill：4.8.0；随 skill 安装的 Windows x64 engine：0.1.18。
- 路径：.agents/skills/impeccable/，包含 SKILL.md、reference/、scripts/ 与官方 agent 定义。

官方 CLI 安装命令：

```powershell
npx.cmd --yes impeccable@4.8.0 install --providers=codex --scope=project --no-hooks --yes
```

本机第一次执行时安装器实际写到了 D:\Code\.agents/，随后只将本次新增的 impeccable skill 移到本项目，并删除本次留下的空 skills 目录。父级原有 .agents 目录保留。最终没有在该父级或用户级目录留下此 skill。重新安装或更新后应检查输出的绝对路径。

官方也支持将 dist/agents/.agents 复制到项目；本项目最终使用的就是该标准 Codex 发现路径。技能本身是项目级文件，CLI 下载缓存和首次运行 engine 的缓存不等于全局 skill 安装。本机 engine 位于 skill 内，其生成的 bin 目录不纳入版本管理；在新电脑上 launcher 可按上游校验清单下载到用户缓存。

本次明确使用 --no-hooks，仅配置 skill 工作流。可选 hooks 需要在 Codex 中另行启用并完成其原生信任步骤；不把安装 skill 当成已启用 hooks。没有启动 live 服务，也未调用概念生成或外部 AI 服务。

本项目已按用户确定的脚手架范围编写 PRODUCT.md 和 DESIGN.md，不虚构业务受众或产品指标。当前页面以阅读与示例交互为主；后续针对具体业务设计时，再执行完整的 Impeccable 访谈与设计流程。

使用示例：

```text
$impeccable audit 首页的键盘交互、加载状态与手机布局。
$impeccable polish 首页，遵循 DESIGN.md，保留现有路由与数据行为。
```

官网通用文档采用 /impeccable <command>；Codex 使用 skill（$impeccable 或 /skills）。以新会话发现到的技能和该版本命令表为准，不把它当成一个 shell 命令。

CLI 的本地检测可直接运行：

```powershell
& .\.agents\skills\impeccable\scripts\impeccable.cmd detect --json src
```

更新前先阅读官方变更说明；在项目目录使用官方 npx.cmd impeccable update，确认实际写入位置，保留本项目 PRODUCT.md、DESIGN.md 和现有用户修改，然后检查文件差异与验证。不要对已有 skill 使用未经审阅的 --force。

## 工作流与来源验证

根 AGENTS.md 说明什么时候读取哪个 skill，以及如何适配此 SPA。新会话先读取项目上下文，再按需读取单个规则，避免把全部参考文件无差别加载。skills 需要在下一个打开于此项目的会话中重新发现。

docs/skill-provenance.json 记录安装后内容 hash，用来核对本次分发快照。它是安装快照，不承诺自动跟踪 upstream。更新属于显式维护动作，不在 npm install 中自动执行。没有安装全局 skill、额外 UI 库或第三方后台服务。
