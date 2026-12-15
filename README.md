# Open Coppice 前端

基于 React Starter 的 Open Coppice Web 客户端。保留 React、TypeScript、Vite、Tailwind CSS v4、React Router、TanStack Query，以及模板的 ESLint、Prettier、Vitest 和 Playwright 配置。

## 当前状态

原产品页面（首页、知识库、阅读、讨论、账号、团队与智能体）已整体移除，不再沿用旧页面实现。当前只保留 Understory 设计工作台 `/lab`，访问 `/` 会重定向到 `/lab`。

`/lab` 是后续页面重做的唯一设计来源：新的页面结构、组件组合和视觉层级都应从它出发，而不是参照已删除的旧页面。数据层（API 客户端、会话状态、查询配置）仍保留在仓库中，供重建页面时使用。

## 启动

使用 Node.js 24.15+（24.x LTS）和 npm 12。按同级 `open-coppice-backend` 的 README 启动 PostgreSQL、Redis、DbSeeder 和 Web API，开发 API 默认使用 `https://localhost:7247`。

```powershell
npm ci
npm run dev
```

打开 `http://127.0.0.1:5173/lab`。如需调整 API 地址或登录验证码行为，将 `.env.example` 复制为 `.env.local` 并编辑。Vite 为浏览器代理同源的 `/api/` 请求。

## 设计工作台

`/lab` 不显示站点导航、页头和页脚。页面顶部可以切换林冠 / 林下表面和动效开关，用来检查按钮、图标按钮、字段、下拉、搜索、内容行、分页、Tabs、表格、菜单、对话框、运行层、运行记录、凭证和反馈状态。设计规范见 [DESIGN.md](DESIGN.md)。

工作台当前保留在 `src/features/lab/`。它是一份完整的视觉与交互参考，不是产品页面；新的正式页面应从这里提炼组件与版式，再按真实数据和流程重新实现。

## 检查与部署

```powershell
npm run check
npm run test:e2e:install
npm run test:e2e
```

Playwright 测试当前覆盖 `/lab` 的入口与主题控制。若已安装 Edge，可以设置 `PLAYWRIGHT_CHANNEL=msedge` 后运行同一套测试。

`npm run build` 生成 `dist/`。静态托管需要把前端路径回退到 `index.html`，并优先把 `/api/` 请求代理给 Open Coppice Web API。生产站点通过 HTTPS 访问。浏览器构建中的 `VITE_*` 变量公开可读。

模板的项目级 AI skills 保留在 `.agents/skills/`，来源与维护方式见 [docs/ai-skills.md](docs/ai-skills.md)。
