# Matrix 全 VL 前后台验证

2026-12-03，同一个 Matrix 项目在 Mac 的 Hand 上执行了两张 VL 4.2 图。每个平台前台、后台各两项检查，每项占该维度 50 分。分数衡量本次指定功能的实测覆盖与吻合度。

| 平台 | 前台 | 后台公开 GET | 实际观察 |
| --- | ---: | ---: | --- |
| Discourse Meta | 0/2 · 0 分 | 2/2 · 100 分 | 浏览器打开了分类页，未找到可操作的 Support 链接和主题。分类 API 列出了 Support，按列表返回的 ID 6 查询详情后，ID 和 slug 均吻合。 |
| MediaWiki.org | 2/2 · 100 分 | 2/2 · 100 分 | 从 Manual:Extensions 点击 View history，首条历史记录含修订与差异链接。页面查询返回命名空间 100、pageid 11853。按 pageid 获取的最新修订 8715458，与页面信息和浏览器首条修订相符。 |
| 合计 | **2/4 · 50 分** | **4/4 · 100 分** | 两站等权。 |

Discourse 的独立浏览器复核取得分类页 URL 和标题，控制台记录 195 个错误，可访问性快照为空。该轮使用限定两站来源的隔离浏览器。现有证据无法确定页面未渲染的具体原因。[分类页快照](results/2026-12-03/discourse-categories.txt)

## 工作流与复核

- [前台 VL](platform-frontend.workflow.json) 串行打开两个网站，通过局部快照查找入口，执行点击，再检查目标页面。结果记录落点、链接与错误。Matrix 的节点执行状态与业务断言分别记录。[前台实测回执](results/2026-12-03/frontend.json)
- [后台 VL](platform-backend.workflow.json) 在两个站点各执行一条两步查询链。后一步使用前一步现场返回的 ID。MediaWiki 请求携带可识别的项目 User-Agent。[后台实测回执](results/2026-12-03/backend.json)
- 两图可分别作为 Matrix 任务的 unified plan 绑定运行。所有步骤、依赖、断言与回执写入都在图中声明。设备上的浏览器和 HTTP 传输由 Hand 扩展提供。[安装参数与授权范围](capabilities/README.md)

两份回执保留此次运行 ID、图文件 SHA-256、节点状态和验收观察。结果只覆盖公开分类及文章历史这两条功能链。后台分数衡量公开接口行为，数据库、内部服务及写入路径均不在此次样本中。
