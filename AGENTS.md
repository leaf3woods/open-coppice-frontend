# 项目协作约定

## 初版前开发原则：默认不保留历史兼容负担

- OpenCoppice 尚未发布初版，没有稳定的向后兼容承诺。优先选择能验证当前设计的最简洁一致实现。
- 新方案验证通过后移除被替代的实现、兼容适配层、旧接口、无用开关及过时测试和文档。不要仅为假设中的用户或回退而保留双轨逻辑、预留抽象。
- 重大重构前保留清晰的 Git 提交；需要恢复旧实现时从 Git 获取，而不是把历史实现留在当前代码中。
- 允许打破内部接口和调整数据模型，协调前端、后端及 CLI 同步演进；保护有价值的数据，破坏性数据库操作需明确授权。
- 保留权限与身份隔离、正确性、可访问性和关键行为回归测试。只有明确存在的当前需求才值得保留兼容性。

## 开始之前

- 先读 README.md、PRODUCT.md 和 DESIGN.md，再读本次涉及的 feature。
- 保持 React + TypeScript + Vite SPA；没有 SSR、RSC 或 Next.js。
- 使用中文解释决定，遵循现有命名与样式。最小变更，不擅自添加依赖或提交。

## 代码边界

- app/ 负责组合路由、全局 Provider 与布局；features/<name>/ 就近放置页面、请求和测试。
- 先在 feature 内组织代码，出现真实跨功能复用时才引入 shared/。避免 barrel 导出和空架构层。
- 服务端数据使用 TanStack Query；URL 状态使用 React Router；局部状态使用 React。
- 衍生值在 render 中计算。不要默认引入全局状态、表单、动画库或 memo。
- 保持 strict、类型感知 ESLint、语义化 HTML、键盘操作和可见焦点。

## UI 控件：Lab 优先

- 改界面先查 /lab（src/features/lab/understory-lab.tsx），再复用 src/shared/ui 中同款组件及已有变体。
- 没有合适控件时，在 src/shared/ui 新建或扩展组件，并在同一改动补可交互的 Lab 样例。覆盖适用的选中、禁用、焦点或错误状态；不要在业务页临时凑一个只在该页出现的控件。
- app/、features/ 和 Lab 演示不直接写原生 button、input、select、textarea、details 等控件；ESLint 会检查。原生语义保留在共享组件内部，不用 div 模拟按钮。正常链接、表单容器和结构标签不受此限制。

## 仓库级 skills

- React 开发、数据获取与性能检查：先读 .agents/skills/vercel-react-best-practices/SKILL.md，再按需读 rules/ 下适用规则。
- Vercel skill 的 Next.js、RSC、SSR、next/dynamic、SWR 专用方案不直接适用于这里。使用现有 React Router lazy 和 TanStack Query 实现相同目标，不添加第二套缓存库。
- UI 设计与打磨：先读 .agents/skills/impeccable/SKILL.md，以 PRODUCT.md 和 DESIGN.md 为上下文。按安装版本的命令表选择操作。
- 用户在 Codex 可用 $vercel-react-best-practices 或 $impeccable 显式调用。若 slash 菜单没有匹配命令，直接用自然语言指定 skill 和任务。
- skill 的通用建议与项目约束冲突时，以用户需求、正确性和可访问性为先；不为优化示例代码过度工程化。
- 第三方 skill 文件按上游保留，不随项目格式化。来源、安装和更新见 docs/ai-skills.md。

## 完成检查

- npm run check：格式、lint、测试、类型检查与 production build。
- 修改路由、请求或关键交互时运行 npm run test:e2e；首次运行前 npm run test:e2e:install。
- 清楚说明实际执行的检查和未验证范围。不把本地验证当作部署成功。
