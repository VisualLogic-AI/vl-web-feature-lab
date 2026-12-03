# VL Web Feature Lab

给一个公开网站地址和一个功能问题，工作流从当前页面发现可见控件，选择验证步骤，在独立 Chromium 会话中操作，并输出观察结果、断言和证据缺口。输入只需要网址和问题，无需模型账号。

## Matrix 全 VL 入口

复杂平台的前台操作与后台公开 API 验证，见 [Matrix 原生 VL 工作流与运行记录](matrix/README.md)。

## 本地运行

需要 Rust、Node.js 20+ 和 Chromium。首次安装依赖后，运行下列任一试验。已有 Chromium 时可用环境变量 `CHROMIUM` 指定可执行文件。

```sh
npm ci
npx playwright-core install chromium
cargo run --locked -- https://docs.python.org/3.14/tutorial/appetite.html '教程的下一页会进入哪一章？'
cargo run --locked -- https://docs.python.org/3.14/tutorial/appetite.html '搜索“zipfile”，能找到对应的模块文档吗？'
```

默认在标准输出生成 JSON。当前执行器把问题拆成子目标，每轮读取新的页面状态，只选择一个动作。它可以组合站内搜索、沿本轮搜索结果进入详情页、翻页、回退、查看具名页签或折叠区、编辑草稿、检验统计、刷新并比较恢复状态。搜索、具名导航可以用引号给出关键词或标签。可以只给出关心的性质，例如“这个编辑器怎么算词数和字符数？然后刷新，编辑内容和统计还能恢复吗？”；实验文本及后续对照由规划器选择。

## DAG 与决策记录

`main.workflow.json` 和 `WebFeatureLab.vflow` 提供相同的有向无环图。Discover 解析目标。每一轮 Decide、Check、Act 根据最新页面和前面各步记录选择动作或结束，最多 12 步。Compare 汇总已回答的子目标、失败观察和推断范围。计数实验根据幸存的候选解释，优先选择能区分它们的输入。刷新出现差异时，规划器恢复草稿、延迟后重试；首次刷新成功则跳过该分支。一次否定结果也能回答功能问题，见每步的 pass、preserved 和前后快照。站内搜索可以先找搜索入口，再根据实际新增的链接访问详情。

Rust CLI 解释本图用到的 VL 节点子集。浏览器测试适配器提供 Discover、Decide、Act、Compare，同一会话贯穿各轮。可用正式 VL Workflow Engine 运行同一张图并重建包，绑定方式见 `tests/native.cjs`。规划器通过可见控件、有限的行为模型与规则决定动作。遇到无法表示的问题或找不到支持控件时，报告 incomplete。它没有用大模型自由生成浏览器脚本。

另外五条分支保留性能优化、缺陷修复、发布说明、CI 审计和工具设计所需证据的逐项检查。它们接受已有凭据并报告第一个缺项。例如输入文件包含 `{"skill":"rea-bug-fix","receipts":{}}` 时，`cargo run -- --receipts input.json` 会指出缺少 reproduction。`Services/ReaReview.vs` 是随包提供的 VL 服务版本。设计参考 [REA 公开 skill 目录及固定版本](https://github.com/morluto/rea/tree/517e92b26704aee21bc057f46d0b0467d85421f7/.agents/skills)。

## 多步实测与独立评分

[WordCounter 完整决策记录](examples/wordcounter.json)展示了一次八步调查。四轮编辑区分空格、连字符和逗号的处理。第一次刷新恢复旧文本，工作流据此重新写入最新文本，等待 5 秒并再次刷新；第二次观察到最新文本和统计恢复。这个样本不能确定网站的精确保存周期。

[留出评分](examples/wordcounter-score.json)由另一个全新浏览器会话生成。评分器读取页面 Details 区的两个计数器，调查器读取页面标题区的计数。五组未用过的输入分别核对词数和字符数，各占一分，得到 **7/10**。三组 ASCII 样本的六项预测全部一致；带重音的词数、含 emoji 的词数和字符数出现偏差。独立会话也分别测试了等待 600 毫秒和 5 秒后刷新的表现，刷新两项单列，不计入计数分。重跑命令为 `node tests/holdout.cjs`。网站更新或计时波动会改变结果。

[Python 官方文档多步记录](examples/search-to-detail.json)展示另一个站点上的组合任务。输入“搜索‘zipfile’，然后进入匹配结果”（实际运行使用中文双引号），DAG 提交页面表单，再从现场新增的匹配链接进入模块文档。

### 第一版基线记录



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
