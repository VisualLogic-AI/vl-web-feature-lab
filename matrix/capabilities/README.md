# Matrix Hand 的实验权限

在运行项目的设备上安装 `openapi-mcp-rs@0.1.1` 和 `@playwright/mcp@0.0.86`。把两个 OpenAPI 文件放进该设备的持久目录。用设备所有者的 `matrix-client hand capability add` 登记以下标准输入输出扩展。运行时要选择实际承载任务的 Hand 配置。

| 扩展名 | 程序与参数 | 授权工具 |
| --- | --- | --- |
| vl-discourse-get | openapi-mcp --spec <discourse-get.json 的绝对路径> | api_call |
| vl-mediawiki-get | openapi-mcp --spec <mediawiki-get.json 的绝对路径> | api_call |
| vl-platform-browser | node <Playwright MCP cli.js 的绝对路径> 加下列浏览器参数 | browser_navigate,browser_snapshot,browser_click,browser_close |

浏览器使用设备上的 Chrome。此处列出实际运行参数，Chrome 可执行文件路径由设备安装位置决定。

```text
--headless --isolated --executable-path <Chrome>
--block-service-workers --allowed-origins https://www.mediawiki.org;https://meta.discourse.org
--image-responses omit --snapshot-mode none
```

把每个参数作为独立的 argv 值传入，含两个来源的字符串是一个参数。图会显式请求局部快照。两个 API 扩展只声明三个 GET 操作。浏览器的来源过滤单独配置，和 API 的 HTTP 方法约束各自生效。任务还需写入工作区的 outputs/vl-platform-dec03 目录。

Discourse 分类页的应用脚本在外部 CDN 上。为走同源 HTML 导航，在该设备另登记浏览器扩展 `vl-discourse-browser`。沿用上表的浏览器程序、工具清单和隔离参数，将 `--allowed-origins` 设为 `https://meta.discourse.org`，并用 `--config` 指向持久目录中的 [discourse-browser.json](discourse-browser.json)。它只在此浏览器上下文关闭 JavaScript。MediaWiki 继续使用原浏览器扩展。
