# Guifa Auto Export

Next.js + Refine 汽车出口网站，使用共享 Supabase 项目中的独立业务 schema、Auth 和 Storage，部署于 Vercel。

- 网站：https://guifa-auto-export.vercel.app
- 后台：https://guifa-auto-export.vercel.app/admin
- 私有仓库：https://github.com/854771076/guifa-auto-export
- 首位管理员：`fuyang854771076@gmail.com`，使用 Google 登录。

## 本地运行

Node.js 24；执行 `npm ci`，复制 `.env.example` 为 `.env.local`，填写当前环境变量，再执行 `npm run dev`。

`NEXT_PUBLIC_SUPABASE_URL`、`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` 为浏览器公开配置。`SUPABASE_SCHEMA` 选择环境；`INQUIRY_RPC_TOKEN` 仅服务器使用，由对应独立 schema 的私有表校验哈希。运行时不使用 service role。`SUPABASE_SERVICE_ROLE_KEY` 仅本地导入和隔离测试需要，不部署到 Vercel。

## 环境与权限

| 环境 | 业务 schema | 私有 schema | 公开图片桶 | 草稿图片桶 |
| --- | --- | --- | --- | --- |
| Production | `car_site` | `car_site_private` | `car-site-media` | `car-site-drafts` |
| Preview | `car_site_preview` | `car_site_preview_private` | `car-site-preview-media` | `car-site-preview-drafts` |

Google OAuth 使用 PKCE。服务器在 `/auth/callback` 验证真实 Google provider token、Google identity 和管理员成员记录，然后登记绑定 Supabase `session_id` 的本站授权。API、数据表、私有价格和 Storage 管理写入都检查该会话登记及有效管理员成员资格。本站不接受密码、邮件链接或密码恢复登录；共享 Supabase 项目其他应用的 Auth 登录方式保持原样。

添加管理员时，由可信运维在目标 schema 的 `admin_members` 写入现有 Supabase 用户 UUID。用户仍必须通过本站 Google 登录；撤销时将 `active` 改为 false，现有会话也会被后续请求拒绝。不要将 `user_metadata` 当作管理员权限。

在 Supabase Auth URL allow list 添加部署域名下的 `/auth/callback`。Google provider 已启用，Google 控制台使用 Supabase 项目的标准回调地址。新预览域名也需要添加允许的回调；使用固定生产域名登录最方便。

## 后台与数据

后台支持车辆、分类、车身类型、品牌、燃料、变速箱、驱动方式、配件分类、FAQ 分类、配件、询盘、联系方式、网站配置、页面、新闻、FAQ、流程、媒体及翻译的管理。车辆分类可迁移后删除；分类改名保留旧地址跳转。被引用的媒体和字典不能直接删除。

联系方式支持 WhatsApp、Facebook、Instagram、TikTok、WeChat、电话、邮箱、YouTube、Telegram、LinkedIn、X 和网站，并可设置展示位置、默认联系人、排序、启用状态和二维码。各渠道使用独立图标。

上传图片进入私有草稿桶；发布时复制到公开桶并替换链接。公开 URL 适用于公开内容，已公开素材不能通过撤回页面来撤回外部既有副本。

源站初始数据已导入：165 辆车辆、1,671 张转存图片、44 条 FAQ、6 个流程步骤、5 条新闻及多语言页面内容。配件源数据为空。`reports/source-sync.json` 记录导入结果。重新导入前应审查脚本，尤其修复脚本可能覆盖内容，不应作为定时同步使用。

## 分页与缓存

- `/api/catalog` 支持 `offset`、`limit`、`q`、`category`、`brand`、`body`、`fuel`、`sort`。默认 20、上限 100。返回 `{items,total}`，每辆车仅返回一张封面，完整图库由详情页单独读取。
- `/api/admin/{resource}` 列表支持 `offset`、`limit`、`q`、`status`，默认 20、上限 100，返回 `{data,total}`。`id` 查询返回单条完整记录。列表搜索、筛选、排序和总数在数据库执行。
- 前台列表首屏仅加载第一页；加载更多只拉下一批。首页只取最多 8 辆推荐车。后台编辑按需读取完整车辆；媒体和询盘也使用服务端分页。后台导出按钮导出当前页。
- 库存查询服务器缓存 60 秒，公开配置和页面内容缓存 300 秒。缓存键和标签包含业务 schema；后台成功修改即让本站数据和页面缓存失效。公共 API 浏览器每次重新验证。主导航完整预取，车辆卡片在悬停、聚焦或触碰时预取；预取页面在浏览器保留最多 30 秒。
- 翻译字典拆为按语言加载的独立代码块，FAQ/关于我们等正文翻译通过公开缓存接口按当前语言获取。管理接口、会话、草稿、私有配置、内部价格和询盘提交不进入共享公共缓存。概览直接返回数据库聚合与最近 5 条询盘，不下载完整库存。

## 检查与部署

执行 `npm run typecheck`、`npm run build` 和 `npm run test:e2e`。端到端测试仅针对 Preview schema，覆盖发布、公开检索、询盘跟进、社交配置、分类迁移、媒体发布、管理员撤销和跨应用隔离。

下游后台流程测试使用数据库注入的 Preview 专用可信会话夹具；这不等同于真实 Google OAuth 授权成功测试。另有测试确认普通邮件会话即使属于管理员，也无法访问后台 API、直接写表或上传草稿。真实 Google 账号授权需由账号持有人在浏览器完成。

SQL 变更保存在 `supabase/migrations`；仅影响本站 schema 和命名桶。迁移脚本按顺序执行，已应用的脚本不要重复执行。部署环境变量由 Vercel 项目管理。`scripts/deploy.ps1` 支持 Preview/Production 部署，`scripts/deployment-status.ps1` 检查状态。GitHub Actions 验证构建与类型。

凭据、原始导入数据、临时授权材料和测试 trace 均在 Git 忽略的本地目录。不要提交 `.env.local`、`.local/` 或 Vercel CLI 凭据。

性能审计脚本为 `scripts/audit-performance.mjs`，需先运行生产构建及本地生产服务。报告记录每页 TTFB、FCP、观察窗口内 LCP/CLS、长任务、脚本体积与站内切换完成时间；本机无节流测量不能代替真实移动用户的现场指标。
