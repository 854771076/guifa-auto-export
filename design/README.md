# 后台设计交付

直接用浏览器打开 `guifa-admin.html` 查看可点击原型；入口不需要安装依赖或启动服务。所有数据是本地演示数据，不连接真实服务。

- `ADMIN-UI-UX.md`：完整页面、视觉、组件、流程和状态规范。
- `../design-system/MASTER.md`：全局设计系统。
- `VERIFICATION.md`：已执行检查与仍需正式实现的验收范围。
- `previews/design-board.png`：四个主要页面的设计总览。
- `previews/`：概览、车辆列表、联系人、询盘、车辆编辑和手机预览。
- `admin-prototype/`：原型可编辑源文件与检查脚本。

修改原型源文件后运行 `python design/admin-prototype/build.py`，重新生成可离线打开的 `guifa-admin.html`。也可在源码目录运行 Python 的本地 HTTP 服务进行评审。

生产实施继续遵循项目主规格中的 Next.js、Refine、Supabase、GitHub 和 Vercel 架构。该交付没有执行真实账号登录、邮件发送、数据库迁移或部署。
