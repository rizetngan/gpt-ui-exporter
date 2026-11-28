# GPT UI Exporter

一款本地优先的 Chrome 扩展，将 ChatGPT 对话还原为高保真、可复用的文档。

**HTML · DOCX · PDF · RTF**

![GPT UI Exporter 对话还原效果](docs/images/export-preview.png)

## 核心能力

采集当前 ChatGPT 对话，重建内容与阅读布局，预览确认后再导出。

- 还原用户消息气泡、助手回复、字体层级与阅读节奏。
- 保留标题、加粗、斜体、列表、表格、代码、链接、图片、公式及页面可读取的 SVG 图表。
- 自动扫描长对话和虚拟滚动区域，按消息标识合并，减少遗漏与重复。
- 支持独立 HTML、可编辑 Word、浏览器原生打印 PDF、RTF。
- 采集结果保存在扩展本地 IndexedDB。
- 不连接独立账号、不调用外部 API、不上传聊天内容、不采集分析数据。

## 安装

1. 从 [GitHub Releases](https://github.com/rizetngan/gpt-ui-exporter/releases) 下载最新 ZIP 并解压。
2. 打开 `chrome://extensions`，开启右上角 **开发者模式**。
3. 点击 **加载已解压的扩展程序**，选择解压后包含 `manifest.json` 的文件夹。
4. 在 [ChatGPT](https://chatgpt.com) 打开一条对话，点击浏览器工具栏中的 GPT UI Exporter。
5. 点击 **预览并导出**，检查还原效果，再选择导出格式。

## 导出格式

| 格式 | 结果 |
| --- | --- |
| HTML | 带内嵌样式与 MathML 的独立网页，优先还原原始阅读体验 |
| DOCX | 可继续编辑的 Word 文档，支持标题、段落、列表、表格、代码和链接 |
| PDF | 打开 Chrome 原生打印窗口，选择 **另存为 PDF** |
| RTF | 富文本格式，保留 Unicode 文本、强调样式、代码和基础表格 |

## 开发

环境要求：Node.js 22+、npm。

```bash
npm install
npm run dev
npm run typecheck
npm test
npm run build
npm run zip
npm run demo
```

`npm run demo` 会重新生成 `docs/demo-export.html` 示例导出文件。

Chrome 解压构建目录：`.output/chrome-mv3/`。

## 隐私

只有用户点击采集后，扩展才会读取当前 ChatGPT 标签页。不会请求账号凭据，不会把聊天内容发送到服务器。采集结果保存在扩展本地 IndexedDB。

## 当前范围

- 支持 `chatgpt.com` 与 `chat.openai.com`。
- 采集当前选中的对话分支，以及页面实际展示或可读取的内容。
- 首版图片保留源地址；临时或需登录的媒体地址可能过期。
- 交互卡片保留页面中可读取的静态内容。
- DOCX、RTF 优先保证可编辑性和语义结构；HTML 是还原度优先的格式。

## 许可证

MIT，详见 [LICENSE](LICENSE)。