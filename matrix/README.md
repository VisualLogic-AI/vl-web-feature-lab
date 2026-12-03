# Matrix 原生 VL 前后台验证

这两个 Workflow Spec 4.2 文件可分别绑定到 Matrix 任务的 unified plan。所有实验步骤、依赖、断言和结果写入都在 VL 图中声明，使用设备上现有的 Matrix Hand 工具。本目录的两个入口运行时不调用仓库里的浏览器适配器、Rust CLI 或模型。

| 平台 | 前台流程 | 后台流程 |
| --- | --- | --- |
| [Discourse](https://github.com/discourse/discourse) | 在分类页找到 Support 的可见入口，点击并检查主题列表 | 从 categories.json 发现 Support 的 ID，再按 ID 请求分类详情，比较 ID 与 slug |
| [MediaWiki](https://github.com/wikimedia/mediawiki) | 打开 Manual:Extensions，找到历史入口，点击并检查修订列表 | 先查标题、命名空间、pageid 和 lastrevid，再按 pageid 请求修订并比对 ID |

[前台图](platform-frontend.workflow.json)与[后台图](platform-backend.workflow.json)各有四项布尔断言，每个平台各两项。每个维度全部执行时，分数为通过项数除以四再乘以 100。前台用实际浏览器操作，后台只覆盖公开读取契约。站点可在两次请求之间产生新修订，需要结合现场证据解释差异。

## 运行证据

2026-12-03，Matrix 在设备上实际运行两个图。两者均完成资源绑定。前台在申请独立浏览器时被设备权限拒绝，后台在首批 HTTP 读取时被拒绝。实际取证项为前台 0/4、后台 0/4，两项得分均为 N/A。资源目录列出能力和运行时许可是两次独立检查。

执行需要当前设备 Hand 对独立浏览器的观察与操作许可、对 meta.discourse.org 和 www.mediawiki.org 的 HTTPS GET 许可，以及对任务工作区输出目录的文件写入权限。输出位于任务工作区的 outputs/vl-platform-dec03。任务设备的运行报告提供每个节点的状态；核对该次运行新写的单项结果之后再计分。
