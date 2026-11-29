# GPT UI Exporter

[English](README.md) · 简体中文

**导出的不只是文字，而是 GPT 对话的界面结构与图形内容。**

将 ChatGPT 长对话转换为可预览、可编辑、可归档、可分享的文档。保留消息层级、GPT 风格阅读布局，以及页面中可读取的图表、SVG、代码块、表格等富内容。HTML 优先保证视觉还原；DOCX、PDF、RTF 按各自格式特性输出。

[![Latest Release](https://img.shields.io/github/v/release/rizetngan/gpt-ui-exporter?display_name=tag)](https://github.com/rizetngan/gpt-ui-exporter/releases)
[![CI](https://github.com/rizetngan/gpt-ui-exporter/actions/workflows/ci.yml/badge.svg)](https://github.com/rizetngan/gpt-ui-exporter/actions/workflows/ci.yml)
[![License: MPL-2.0](https://img.shields.io/badge/License-MPL--2.0-blue.svg)](LICENSE)

[下载最新版本](https://github.com/rizetngan/gpt-ui-exporter/releases/latest) · [安装指南](docs/INSTALL.zh-CN.md)

<p align="center">
  <img src="docs/images/gpt-ui-exporter-overview.webp" alt="GPT UI Exporter：读取 GPT 对话、选择消息，并将保留图形内容的对话导出为文档" width="100%">
</p>

## 不只是纯文本聊天记录

GPT UI Exporter 会重建对话的阅读结构，而不是把每条消息压平成一大段复制出来的文字。

- **GPT 风格对话布局**：区分用户消息与助手回复，保留清晰的消息层级，并提供独立的对话预览。
- **富文本内容**：保留标题、段落、强调、列表、引用、表格、代码、链接、MathML，以及页面中可读取并经过清理的内联 SVG。
- **交互式 HTML 档案**：保留可读取的嵌入式应用和支持的原生回复组件，并在隔离沙箱中运行。按钮、标签页、折叠面板及支持的应用交互可在独立 HTML 中继续使用。
- **对话中的图形内容**：HTML 阅读视图可保留符合条件的流程图、图表和内联 SVG；支持将可获取的 GPT 生成图片及对话图片嵌入 HTML、DOCX、PDF 和 RTF，离线也可查看。
- **按消息选择导出**：逐条勾选、全选、仅保留 GPT 回复或反选，只导出需要的消息。
- **本地优先**：采集结果保存在浏览器扩展本地数据库，不需要单独注册账号或配置 API。

## GPT UI 实际使用流程

### 1. 预览对话

导出前，先检查重建后的 GPT 风格对话效果。

![GPT UI Exporter 对话预览界面](docs/images/preview-demo.png)

### 2. 选择需要的消息

支持逐条勾选，以及 **全选 / 仅 GPT 回复 / 反选**。已选数量会随操作实时更新。

![GPT UI Exporter 消息级选择界面](docs/images/selection-preview.png)

**保存图片** 默认开启；采集前取消勾选即可跳过图片下载，预览页也可切换 **包含图片**，实现不带图片的导出。原有 SVG 流程图仍保留。

**保留交互内容** 同样默认开启。只想保存静态对话时，可以在采集前关闭。交互内容优先保留在 HTML 中；DOCX、PDF、RTF 使用静态回退。

![图片选择与导出预览（模拟对话的浏览器实测）](docs/images/image-export-preview.png)

### 3. 导出图形化对话

HTML 是视觉还原优先格式，生成包含内嵌样式的独立页面。需要保留 GPT 风格阅读布局和图形内容时，优先选择 HTML。

![GPT UI Exporter HTML 导出效果](docs/images/export-preview.png)

## 导出格式与保真策略

| 格式 | 适合场景 | 输出特点 |
| --- | --- | --- |
| **HTML** | 阅读、归档和分享 | 视觉还原优先的独立页面，内嵌样式、MathML、图片及支持的沙箱交互内容 |
| **DOCX** | 继续编辑、整理成报告 | 可编辑的 Word 文档，保留语义标题、段落、列表、表格和图片；交互组件转为可读静态内容 |
| **PDF** | 固定版式、打印和分享 | 使用 Chrome 原生打印流程，选择“另存为 PDF”；交互组件打印静态快照 |
| **RTF** | 兼容常见文字处理软件 | 保留 Unicode 文本、常用强调、代码、基础表格及内嵌 PNG/JPEG 图片；交互组件转为可读文字 |

## 工作流程

```mermaid
flowchart LR
  A[打开 ChatGPT 对话] --> B[点击 GPT UI Exporter]
  B --> C[读取并重建对话]
  C --> D[预览 GPT 风格阅读界面]
  D --> S[选择需要的消息]
  S --> E{选择导出格式}
  E --> H[HTML]
  E --> W[DOCX]
  E --> P[PDF]
  E --> R[RTF]
```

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
| 保存网页 | 保存网页本身 | 输出独立 HTML 阅读视图，也可导出可编辑的 DOCX 和 RTF |

## 使用 Agent 安装

将下面的任务交给能够操作 Windows 电脑的 Agent：

```text
请从官方 GitHub 仓库安装 GPT UI Exporter：
https://github.com/rizetngan/gpt-ui-exporter

1. 检查电脑是否已安装 Google Chrome。
2. 打开仓库最新稳定版 Release，下载对应版本的 gpt-ui-exporter-<版本号>-chrome.zip 和 SHA256SUMS.txt。
3. 解压前先按发布清单校验 ZIP 的 SHA-256；校验不一致立即停止。
4. 将扩展解压到 %LOCALAPPDATA%\GPT UI Exporter，并保持目录位置不变。
5. 打开 chrome://extensions，引导我开启开发者模式并点击“加载已解压的扩展程序”，选择包含 manifest.json 的目录。首次加载需要我在 Chrome 中确认。
6. 确认扩展已出现在列表中，并告诉我如何固定到工具栏。
7. 安装期间不要读取或采集任何 ChatGPT 对话；我会自行打开目标对话并主动启动采集。
```

完整的手动安装、更新和故障排查见[安装指南](docs/INSTALL.zh-CN.md)。

## 隐私与数据

- 只有用户主动点击采集时，扩展才读取当前 ChatGPT 标签页。
- 交互内容在独立来源隔离的沙箱中运行，不能访问原 ChatGPT 页面或扩展 API；外部资源加载、连接 API、嵌套框架和表单提交均被限制。
- 不连接独立后端，不调用外部 AI API，不上传对话内容。
- 采集结果存储在扩展本地 IndexedDB 中。
- 仅在用户主动导出时调用 Chrome 下载管理器保存文件，不读取已有下载记录。
- 图片数据仅在本地保存；扩展可能向图片来源（包括 OpenAI 图片 CDN）请求可获取的图片。无法访问或超过大小限制的图片将在预览中标记。

## 当前支持范围

- 支持 ChatGPT 网页：`chatgpt.com`、`chat.openai.com`。
- 采集当前打开的对话分支，以及页面实际展示或可读取的内容。
- 当嵌入应用通过 iframe srcdoc 或可读取的同源 iframe 暴露源码时，HTML 可保留交互；原生折叠面板、基础标签页和表单控件也在支持范围内。
- 第三方可执行依赖、需要登录的后端状态，以及无法读取的跨域 iframe 内部内容不会被恢复；这类内容保留静态快照或占位，并可能显示提示。
- 点赞/点踩、重新生成、编辑、分享等 ChatGPT 账号级操作不纳入导出。
- 只有 HTML 保留支持的交互；PDF 使用静态打印快照，DOCX 和 RTF 使用可读回退内容。
- 超长对话有自动扫描步数上限；达到上限时会在预览中提示。
- HTML 是视觉还原优先格式；DOCX 和 RTF 优先保留可编辑的语义结构，而非像素级复制网页。

## 项目文档

- [安装指南](docs/INSTALL.zh-CN.md)
- [开发与构建](docs/DEVELOPMENT.zh-CN.md)
- [技术架构](docs/ARCHITECTURE.md)
- [交互式档案](docs/INTERACTIVE-ARCHIVE.md)
- [验收说明](docs/VALIDATION.md)
- [常见问题](docs/FAQ.zh-CN.md)
- [更新日志](CHANGELOG.md)

## 开源许可

本项目原创软件源代码采用 [MPL-2.0](LICENSE)，原创文档文字与说明性流程图采用 [CC BY 4.0](CONTENT-LICENSE)。产品截图、ChatGPT 界面截图、标识及第三方材料不在内容授权范围内。运行时依赖的许可证见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。本次调整之前的 Release 和 Tag 仍按原 MIT 条款授权。

> **支持自动检查更新的 v0.1.4**：启动时及每六小时检查一次 GitHub 稳定版 Release；发现新版本后提示用户确认并前往下载页面。
