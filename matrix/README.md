# Matrix 全 VL 前后台验证

2026-12-03，同一个 Matrix 项目在 Mac 的 Hand 上执行了两张 VL 4.2 图。每个平台前台、后台各两项检查，每项占该维度 50 分。分数衡量本次指定功能的实测覆盖与吻合度。

| 平台 | 前台 | 后台公开 GET | 实际观察 |
| --- | ---: | ---: | --- |
| Discourse Meta | 2/2 · 100 分 | 2/2 · 100 分 | 浏览器从分类页点击 Product Support，进入分类 6，读取到主题链接。分类 API 列出了 Support，按列表返回的 ID 6 查询详情后，ID 和 slug 均吻合。 |
| MediaWiki.org | 2/2 · 100 分 | 2/2 · 100 分 | 从 Manual:Extensions 点击 View history，首条历史记录含修订与差异链接。页面查询返回命名空间 100、pageid 11853。按 pageid 获取的最新修订 8715458，与页面信息和浏览器首条修订相符。 |
| 合计 | **4/4 · 100 分** | **4/4 · 100 分** | 两站等权。 |

首次运行中，Discourse 前台为 0/2。[首次回执](results/2026-12-03/frontend.json) · [空白快照](results/2026-12-03/discourse-categories.txt)

在同一台 Mac 上对同一分类页做浏览器对照，两次主文档均返回 HTTP 200。仅允许站点来源、开启 JavaScript 时，可见 Support 链接数为 0。浏览器拦下了来自 global.discourse-cdn.com 和 sea3.discourse-cdn.com 的脚本请求。关闭该隔离会话的 JavaScript 后，站点自带的 HTML 导航出现，能看到 Support 链接。Matrix 复测沿用相同的点击、落点和主题链接断言，两项均通过。此结果只覆盖 Discourse 的公开 HTML 浏览，不涵盖依赖 JavaScript 的交互。


## 工作流与复核

- [前台 VL](platform-frontend.workflow.json) 串行打开两个网站，通过局部快照查找入口，执行点击，再检查目标页面。结果记录落点、链接与错误。Matrix 的节点执行状态与业务断言分别记录。[修复后前台回执](results/2026-12-03/frontend-repaired.json)
- [后台 VL](platform-backend.workflow.json) 在两个站点各执行一条两步查询链。后一步使用前一步现场返回的 ID。MediaWiki 请求携带可识别的项目 User-Agent。[后台实测回执](results/2026-12-03/backend.json)
- 两图可分别作为 Matrix 任务的 unified plan 绑定运行。所有步骤、依赖、断言与回执写入都在图中声明。设备上的浏览器和 HTTP 传输由 Hand 扩展提供。[安装参数与授权范围](capabilities/README.md)

两份回执保留此次运行 ID、图文件 SHA-256、节点状态和验收观察。结果只覆盖公开分类及文章历史这两条功能链。后台分数衡量公开接口行为，数据库、内部服务及写入路径均不在此次样本中。
