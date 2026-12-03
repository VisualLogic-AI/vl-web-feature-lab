# VL Web Feature Lab

给一个公开网站地址和一个功能问题，工作流从当前页面发现可见控件，选择验证步骤，在独立 Chromium 会话中操作，并输出观察结果、断言和证据缺口。输入只需要网址和问题，无需模型账号。

## 本地运行

需要 Rust、Node.js 20+ 和 Chromium。首次安装依赖后，运行下列任一试验。已有 Chromium 时可用环境变量 `CHROMIUM` 指定可执行文件。

```sh
npm ci
npx playwright-core install chromium
cargo run --locked -- https://docs.python.org/3.14/tutorial/appetite.html '教程的下一页会进入哪一章？'
cargo run --locked -- https://docs.python.org/3.14/tutorial/appetite.html '搜索“zipfile”，能找到对应的模块文档吗？'
```

默认在标准输出生成 JSON。分页问题会查找页面声明的下一页关系或可见的翻页文字。搜索问题需用引号标出关键词，并有可见的 GET 搜索表单；验证要求页面新增与关键词匹配的结果链接。定向导航支持如“打开「Contents」”的请求，使用可见的同名站内链接。匹配不了的目标会返回 `incomplete`。运行时网络或控件错误由进程以非零状态报告。适用范围为单项公开界面行为，复杂多步问题应拆开验证。

## DAG 与执行

`main.workflow.json` 是入口，`WebFeatureLab.vflow` 是 VisualLogic 工作流包。网站分支依次执行 Discover、Plan、Observe、Compare，再检查证据字段。Plan 根据问题类型和当次页面观察选择控件，站点 URL 和选择器均无需预写到工作流中。当前规划器使用有限规则，不调用大模型。报告的 `oracle` 字段表示本次浏览器行为断言；与独立真值的对照单独记录在评分文件。

Rust CLI 解释本图用到的 VL 节点子集，调用随仓库提供的浏览器测试适配器。已使用正式 VL Workflow Engine 验证工作流并重跑翻页案例。导入包后，宿主需提供 Discover、Plan、Observe、Compare 四项同会话服务；绑定示例见 `tests/native.cjs`。公开仓库包含独立复跑所需项目源码，平台私有引擎无需下载。

另外五条分支保留性能优化、缺陷修复、发布说明、CI 审计和工具设计所需证据的逐项检查。它们接受已有凭据并报告第一个缺项。例如输入文件包含 `{"skill":"rea-bug-fix","receipts":{}}` 时，`cargo run -- --receipts input.json` 会指出缺少 reproduction。`Services/ReaReview.vs` 是随包提供的 VL 服务版本。设计参考 [REA 公开 skill 目录及固定版本](https://github.com/morluto/rea/tree/517e92b26704aee21bc057f46d0b0467d85421f7/.agents/skills)。

## 真实平台试验

| 平台及任务 | 观察 |
| --- | --- |
| Python 3.14 教程，第一章翻页 | 进入第二章 Using the Python Interpreter，浏览器回退到第一章 |
| Python 3.14 文档，搜索 zipfile | 结果含模块文档及 ZipFile 类的精确锚点 |
| Hacker News 首页翻页 | 当次浏览器会话未找到下一页控件，保留 incomplete |

[评分记录](examples/score.json)使用 CPython v3.14.10 固定源码核对下一章文件名、章节标题、模块和类。4 项相符，3 个实际任务完成 2 个。样本量很小；两个指标分别衡量已产生结论的吻合度、尝试任务的覆盖率。评分参考来自评估脚本，规划器没有读取参考源码。浏览器回退另有现场观察。实际报告位于 [examples](examples/)。

```sh
python3 tests/score.py
# 有 VL Workflow Engine 的开发环境还可运行以下集成检查并重建包
VL_ENGINE=/path/to/vl-workflow-engine node tests/native.cjs
```

这个工具在本地操作公开页面。测试使用全新浏览器上下文，仅允许 GET/HEAD 请求及同源页面导航。请仅输入自己打算公开观察的网址和问题；运行报告包含目标 URL、公开链接和关键词。网站可能因版本、地区或渲染时间而返回不同结果。
