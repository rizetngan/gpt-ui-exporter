# GPT UI Exporter

[English](README.md) · 简体中文

将 ChatGPT 长对话还原为可预览、可编辑、可分享的文档。

[![Latest Release](https://img.shields.io/github/v/release/rizetngan/gpt-ui-exporter?display_name=tag)](https://github.com/rizetngan/gpt-ui-exporter/releases)
[![CI](https://github.com/rizetngan/gpt-ui-exporter/actions/workflows/ci.yml/badge.svg)](https://github.com/rizetngan/gpt-ui-exporter/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

[下载最新版本](https://github.com/rizetngan/gpt-ui-exporter/releases/latest) · [安装指南](docs/INSTALL.zh-CN.md)

<p align="center">
  <img src="docs/images/popup-overview.png" alt="GPT UI Exporter Chrome 扩展弹窗" width="374">
</p>

<p align="center">
  <img src="docs/images/preview-demo.png" alt="GPT UI Exporter 对话预览界面" width="100%">
</p>

<p align="center">
  <img src="docs/images/selection-preview.png" alt="按消息勾选并筛选 GPT 回复" width="100%">
</p>

## 能做什么

- **还原对话结构**：区分用户消息与助手回复，保留标题、段落、强调、列表、引用、表格、代码和链接。
- **处理长对话**：扫描 ChatGPT 虚拟滚动区域，按消息标识去重，并恢复采集前的页面滚动位置。
- **按消息选择导出**：逐条勾选、全选、仅保留 GPT 回复或反选，只导出需要的消息。
- **本地优先**：采集结果保存在浏览器扩展本地数据库，不需要单独注册账号或配置 API。

## 工作流程

```mermaid
flowchart LR
  A[打开 ChatGPT 对话] --> B[点击 GPT UI Exporter]
  B --> C[扫描并整理消息]
  C --> D[预览与检查]
  D --> S[选择需要的消息]
  S --> E{选择导出格式}
  E --> H[HTML]
  E --> W[DOCX]
  E --> P[PDF]
  E --> R[RTF]
```

## 导出格式

| 格式 | 适合场景 | 输出特点 |
| --- | --- | --- |
| HTML | 保留阅读体验、归档和分享 | 独立网页，内嵌样式与 MathML，优先保证视觉还原 |
| DOCX | 继续编辑、整理成报告 | 可编辑的 Word 文档，保留语义结构 |
| PDF | 固定版式、打印和分享 | 使用 Chrome 原生打印，选择“另存为 PDF” |
| RTF | 兼容常见文字处理软件 | 保留 Unicode 文本、常用强调、代码和基础表格 |

## HTML 导出样例

HTML 是视觉还原优先格式，可独立打开和归档。

![HTML 导出文档示例](docs/images/export-preview.png)

## 安装

### Windows 快速安装

在 PowerShell 中执行：

```powershell
irm https://raw.githubusercontent.com/rizetngan/gpt-ui-exporter/main/scripts/install-windows.ps1 | iex
```

脚本会下载最新 Release、解压到本地，并打开 Chrome 扩展管理页。首次安装仍需在 Chrome 中完成一次加载：

1. 打开右上角 **开发者模式**。
2. 点击 **加载已解压的扩展程序**。
3. 选择目录：`%LOCALAPPDATA%\GPT UI Exporter`。
4. 将 GPT UI Exporter 固定到工具栏。
5. 刷新已经打开的 ChatGPT 页面。

### 手动安装

1. 前往 [GitHub Releases](https://github.com/rizetngan/gpt-ui-exporter/releases) 下载最新的 Chrome ZIP。
2. 将 ZIP 解压到一个长期保留的文件夹。
3. 在 Chrome 地址栏打开 `chrome://extensions`。
4. 开启 **开发者模式**，点击 **加载已解压的扩展程序**。
5. 选择解压后包含 `manifest.json` 的文件夹。
6. 打开或刷新 ChatGPT 对话页面。

![Chrome 加载已解压的扩展程序](docs/images/install-load-unpacked.png)

![GPT UI Exporter 已加载到 Chrome](docs/images/install-extension-card.png)

完整步骤与更新方法见 [安装指南](docs/INSTALL.zh-CN.md)。

## 使用

1. 在 `chatgpt.com` 打开需要归档的对话。
2. 点击 Chrome 工具栏中的 GPT UI Exporter。
3. 点击 **预览并导出**。
4. 在消息列表中逐条勾选，或使用“全选 / 仅 GPT 回复 / 反选”。
5. 选择 HTML、DOCX、PDF 或 RTF，仅导出已选消息。

首次安装或更新扩展后，如果 ChatGPT 标签页一直处于打开状态，请先刷新该页面，再开始采集。

## 与常见保存方式的区别

| 方式 | 主要用途 | GPT UI Exporter 的补充价值 |
| --- | --- | --- |
| 复制粘贴 | 快速摘录片段 | 一次整理当前对话，减少长内容分段复制和格式重排 |
| 浏览器打印 | 打印当前网页 | 先重建用户与助手的消息结构，再生成 PDF |
| 保存网页 | 保存网页本身 | 输出独立 HTML，也可导出可编辑的 DOCX 和 RTF |

## 隐私与数据

- 只有用户主动点击采集时，扩展才读取当前 ChatGPT 标签页。
- 不连接独立后端，不调用外部 AI API，不上传对话内容。
- 采集结果存储在扩展本地 IndexedDB 中。
- 仅在用户主动导出时调用 Chrome 下载管理器保存文件，不读取已有下载记录。
- 图片在首版中保留来源地址；临时或需要登录的图片链接可能过期。

## 当前支持范围

- 支持 ChatGPT 网页：`chatgpt.com`、`chat.openai.com`。
- 采集当前打开的对话分支，以及页面实际展示或可读取的内容。
- 交互卡片按页面可读取的静态内容呈现，不序列化隐藏的运行时状态。
- 超长对话有自动扫描步数上限；达到上限时会在预览中提示。
- HTML 是视觉还原优先格式；DOCX 和 RTF 优先保留可编辑的语义结构。

## 项目文档

- [安装指南](docs/INSTALL.zh-CN.md)
- [开发与构建](docs/DEVELOPMENT.zh-CN.md)
- [技术架构](docs/ARCHITECTURE.md)
- [验收说明](docs/VALIDATION.md)
- [常见问题](docs/FAQ.zh-CN.md)
- [更新日志](CHANGELOG.md)

## License

MIT，详见 [LICENSE](LICENSE)。
