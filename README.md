# Roadora Auto · 路远汽车

汽车出口展示站与运营后台。基于 **Next.js 16、React 19、TypeScript、Refine、Supabase 和 Vercel**，支持车辆检索、详情图库、多语言展示、买家询盘与后台管理。

[访问网站](https://guifa-auto-export.vercel.app) · [管理后台](https://guifa-auto-export.vercel.app/admin) · [公开仓库](https://github.com/854771076/guifa-auto-export)

## 功能

- **车辆与配件**：分类、品牌等字典、车辆数据、推荐状态、图库与配件的增删改查；分类迁移与旧地址跳转。
- **内容运营**：首页、关于我们、新闻、FAQ、购车流程、政策页面与六种语言内容，包含阿拉伯语 RTL。
- **网站配置**：Logo、浏览器图标、站点名称、导航与产品名称、页脚文案/链接、SEO 标题模板、搜索摘要、分享图片与 Google 验证码。
- **社交联系**：WhatsApp、Facebook、Instagram、TikTok、WeChat、电话、邮箱等渠道；独立图标、展示位置、排序、默认联系人和二维码。
- **后台权限**：仅 Google 登录；本站管理员成员与真实 Google 会话双重校验，撤销权限后后续请求立即拒绝。
- **询盘与媒体**：客户询盘跟进；图片先进入私有草稿桶，发布时复制到本站公开 Storage。
- **车辆询盘**：详情页一键弹窗自动关联车辆，独立询盘页和后台可搜索选择车辆；后台提供客户联系卡、状态筛选与内部跟进，删除车辆后保留询盘历史摘要。交互说明见 [询盘设计](design/INQUIRIES.md)。

## 本地开发

需要 Node.js 24、npm，以及一个 Supabase 项目。

```powershell
npm ci
Copy-Item .env.example .env.local
# 填写 .env.local 后启动
npm run dev
```

| 环境变量                               | 用途                                                      |
| -------------------------------------- | --------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | Supabase 项目地址                                         |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | 浏览器公开密钥                                            |
| `SUPABASE_SCHEMA`                      | `car_site` 或 `car_site_preview`                          |
| `NEXT_PUBLIC_SITE_URL`                 | 本地/生产规范网址，用于 canonical、robots 与 sitemap      |
| `INQUIRY_RPC_TOKEN`                    | 仅服务端使用的本站网关密钥，用于询盘及 Google 会话登记    |
| `SUPABASE_SERVICE_ROLE_KEY`            | **仅本地初始化、数据导入和隔离测试使用，不部署到 Vercel** |
| `SOURCE_SITE_URL`                      | 可选，初始化数据来源，默认 `https://www.guifacar.com`     |

## Supabase 初始化

使用共享 Supabase 项目时，本站通过独立 schema、RLS 与命名桶隔离业务数据。不会全局关闭共享项目的密码登录。

| 环境       | 业务 schema        | 私有 schema                | 公开图片桶               | 草稿桶                    |
| ---------- | ------------------ | -------------------------- | ------------------------ | ------------------------- |
| Production | `car_site`         | `car_site_private`         | `car-site-media`         | `car-site-drafts`         |
| Preview    | `car_site_preview` | `car_site_preview_private` | `car-site-preview-media` | `car-site-preview-drafts` |

1. 在尚未安装本站数据结构的项目中，按文件名顺序执行 `supabase/migrations/*.sql`。可通过 Supabase SQL Editor，或已登录的 Supabase CLI 执行单个文件：

   ```powershell
   supabase db query --remote=YOUR_PROJECT_REF --file supabase/migrations/20261202054910_car_site_initial.sql --yes
   ```

2. 继续执行后续迁移，直至全部完成。迁移创建两套 schema、表、RPC、RLS、桶和配置默认值；已应用的历史迁移不要重复执行。当前在线项目已完成迁移，无需重新初始化。历史迁移曾直接应用 SQL，不能未经核对就对在线项目执行 `db push`。
3. 确认 Supabase Data API 暴露 `car_site`、`car_site_preview`，保留项目其他应用已有的暴露 schema；不要暴露两个私有 schema。
4. 为每个环境生成并登记网关密钥：

   ```powershell
   node scripts/configure-inquiry.mjs --schema=car_site_preview
   supabase db query --remote=YOUR_PROJECT_REF --file .local/inquiry-token-car_site_preview.sql --yes
   ```

   脚本复用本地已有密钥，不打印密钥。仅当 `.env.local` 的 schema 匹配时更新其中的 `INQUIRY_RPC_TOKEN`。Production 同理使用 `--schema=car_site`；将本地 token 文件中的对应值写入相应 Vercel 环境。不要提交生成文件。

## 初始化数据与图片导入

初始化入口及配套脚本均在 `scripts/`。先完成数据库迁移并填写本地 service role，再按目标环境运行：

```powershell
# 先导入 Preview
npm run data:init -- --schema=car_site_preview

# Production 使用自己的 schema 与 Storage 桶
npm run data:init -- --schema=car_site
```

脚本逐页读取源站车辆，并导入分类/字典、车型、内部价格、站点配置、联系方式、页面、FAQ、流程、新闻、配件及正文翻译。图片下载后转存到所选环境的 Supabase Storage，再登记媒体库；不会向源站写入。

- 已存在的数据库记录按 ID 保留，缺失记录才插入；这是一套**初始化导入流程**，不会把源站修改持续覆盖到本站后台内容。
- 图片映射与源数据按 Supabase 项目、schema、来源分别保存在忽略目录 `.local/import/`；再次运行可复用已成功转存的图片。
- 汇总报告输出到 `reports/source-sync-car_site.json` 或 `reports/source-sync-car_site_preview.json`。有失败时退出码非零，先处理报告，不应将失败视为导入完成。
- 重新导入会补回已删除的源站记录。站点开始运营后，按需执行，避免恢复后台有意删除的数据。
- 导入直接写数据库，不调用后台缓存失效接口；导入后重启本地服务或重新部署线上站点。

| 命令                                     | 作用                                                                         |
| ---------------------------------------- | ---------------------------------------------------------------------------- |
| `npm run data:init -- --schema=...`      | 初始化导入，转存图片并登记媒体                                               |
| `npm run sync:source -- --schema=...`    | 单独导入源站数据及图片                                                       |
| `npm run data:repair -- --schema=...`    | 重试报告中的失败图片，修复缺图记录；仅初始化故障排查时使用，会更新受影响记录 |
| `npm run data:media -- --schema=...`     | 根据本环境图片映射补登记媒体库                                               |
| `node scripts/build-ui-dictionaries.mjs` | 从已提交的原始字典生成按语言加载的字典                                       |
| `node scripts/sync-ui-translations.mjs`  | 从源站重新抓取 UI 翻译；源站资源路径变化时需更新脚本                         |

失败图片的修复示例：

```powershell
npm run data:repair -- --schema=car_site_preview
npm run data:media -- --schema=car_site_preview
```

在线初始数据为 165 辆车辆、1,671 张转存图片、44 条 FAQ、6 个流程步骤及 5 条新闻；源站配件初始为空。首次上线记录见 `reports/source-sync.json`。最新源站数量可能变化。

## Google 登录与管理员

1. 在 Supabase Auth 中启用 Google Provider，并填写 Google OAuth 凭据。Google 控制台回调使用该 Supabase 项目的标准 Auth callback。
2. 在 Supabase Auth URL allow list 添加 `http://localhost:3000/auth/callback` 与生产域名的 `/auth/callback`；新增 Preview 域名也需配置。
3. 管理员先用 Google 访问本站登录页，使账号存在于 Supabase Auth；尚未授权时会被拒绝进入后台。
4. 在本地启用指定环境的管理员成员资格：

   ```powershell
   npm run admin:bootstrap -- admin@example.com car_site_preview
   npm run admin:bootstrap -- admin@example.com car_site
   ```

5. 再次使用 Google 登录。脚本不会修改既有账号密码，也不会向其他用户发送邮件。

授权以 `admin_members` 为准；撤销时将对应 `active` 改为 `false`。服务器验证真实 Google provider token 与 identity，登记绑定 Supabase `session_id` 的本站会话；普通密码、OTP 或邮件链接会话即使属于同一管理员，也不能访问本站管理 API、私有价格和草稿桶。`user_metadata` 不能用于授予权限。

## 分页、缓存与加载

- 公开库存与后台列表默认每页 20 条、上限 100 条，搜索/筛选/总数在数据库执行。前台加载更多只取下一批；后台导出当前页。
- 首页最多读取 8 辆推荐车辆，列表只返回封面，详情才读取完整图库；后台编辑按需读取完整记录。
- 公开库存服务器缓存 60 秒，配置与页面内容缓存 300 秒；键和标签包含 schema。页面按请求组装并复用这些数据缓存，避免整页缓存继续展示旧联系方式或配置；后台成功修改立即使本站数据缓存失效。
- 主导航预取，车辆卡片在悬停、聚焦或触碰时预取；语言字典按语言加载。切换页面时导航和页脚保留，内容区域显示骨架屏。
- 管理接口、会话、私有配置、内部价格、草稿及询盘提交不使用共享公开缓存。

## 检查与性能审计

```powershell
npm run typecheck
npm run build
npm run start -- --port 4179
# 另一个终端；测试只允许 Preview 数据环境
$env:TEST_BASE_URL='http://localhost:4179'
npm run test:e2e
```

端到端测试覆盖发布车辆 → 前台筛选/详情 → 买家询盘 → 后台跟进，并验证分页、网站配置、Google 登录入口、密码/OTP 拒绝、权限撤销、Storage 和共享项目隔离。下游后台测试使用 Preview 专用数据库会话夹具；真实 Google 账号授权仍由账号持有人在浏览器完成。

测试需要本地 service role、已配置的测试管理员及 Supabase CLI 登录。当前受信任夹具通过 CLI 访问测试项目，迁移到其他项目时需修改测试中的项目引用；禁止对 Production 执行这些测试。

```powershell
node scripts/audit-performance.mjs
node scripts/audit-admin.mjs
```

审计默认使用 `http://localhost:4179`，支持 `AUDIT_BASE_URL`。公开页面报告记录 TTFB、FCP、观察窗口内 LCP/CLS、脚本体积及站内切换时间；后台报告记录列表接口体积和就绪耗时。本机无节流数据不能替代真实移动用户现场指标。

## 部署与项目目录

GitHub `main` 已连接 Vercel 自动部署，GitHub Actions 执行类型检查与构建。Vercel Production/Preview 分别配置自己的 schema、网关密钥与公开站点网址，运行时不使用 service role。

`scripts/deploy.ps1`、`deployment-status.ps1`、`vercel-settings.ps1`、`supabase-auth-config.ps1` 是**当前在线项目的运维脚本**，包含项目/团队标识；复用到自己的项目时先调整这些标识与凭据来源。数据导入脚本不依赖这些在线项目标识。

```text
src/app/                 Next.js 路由、API 与元数据
src/components/          前台展示、共享布局与 Refine 后台
src/lib/                 Supabase、权限、缓存、配置与多语言
supabase/migrations/     数据结构、RPC、RLS 与 Storage 策略
scripts/                 初始化、导入、修复、审计与部署
reports/                 导入汇总与性能审计报告
tests/                  端到端流程与隔离验证
```

规格见 [SPEC.md](SPEC.md)，后台设计见 [design/ADMIN-UI-UX.md](design/ADMIN-UI-UX.md)。`.env.local`、`.local/`、Vercel 凭据、原始导入数据和测试 trace 均不提交；公开仓库仅包含环境变量示例。

## 品牌初始化

SVG 标识源文件位于 `public/branding/`，道路与字母 R 组合，使用网站蓝色。以下命令将标识、favicon 和分享图片转存到所选环境 Storage，并设置 Roadora Auto 品牌、页脚和 SEO；会覆盖这些品牌字段，请勿用于保留自定义品牌的环境。车辆和联系人不受影响。

```powershell
npm run site:init -- --schema=car_site_preview
npm run site:init -- --schema=car_site
```

使用 `.env.local` 中的服务端凭据。运行后重新部署以刷新缓存；之后可在后台「网站配置」继续修改。线上地址和仓库名称沿用现有名称。
