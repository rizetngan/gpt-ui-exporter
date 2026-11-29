# 开发与构建

[English](DEVELOPMENT.md) · 简体中文

## 环境要求

- Node.js 22+
- npm
- Google Chrome（用于扩展实测）

## 初始化项目

```bash
git clone https://github.com/rizetngan/gpt-ui-exporter.git
cd gpt-ui-exporter
npm install
```

## 常用命令

| 命令 | 用途 |
| --- | --- |
| `npm run dev` | 启动 WXT 开发构建 |
| `npm run typecheck` | TypeScript 类型检查 |
| `npm test` | 执行 Vitest 测试 |
| `npm run check` | 依次执行类型检查、测试和生产构建 |
| `npm run build` | 构建 Chrome Manifest V3 扩展 |
| `npm run zip` | 生成 Chrome 分发 ZIP |
| `npm run demo` | 重新生成 `docs/demo-export.html` |

未解压生产构建位于 `.output/chrome-mv3/`，分发 ZIP 位于 `.output/`。

## 加载开发版本

1. 执行 `npm run build`。
2. 在 Chrome 打开 `chrome://extensions`。
3. 开启 **开发者模式**。
4. 点击 **加载已解压的扩展程序**。
5. 选择项目下的 `.output/chrome-mv3/`。
6. 打开或刷新 ChatGPT 对话。

修改 content script 后，需要重新加载扩展，并刷新 ChatGPT 标签页。仅重新加载扩展，不会替换已经注入到现有页面中的 content script。

## 项目结构

```text
src/
  entrypoints/
    content.ts          ChatGPT content script 入口
    background.ts      稳定版更新检查
    popup/              工具栏弹窗与采集操作
    preview/            对话预览与导出界面
  lib/
    capture/            DOM 适配、虚拟滚动、iframe 采集与资源归档
    document/           统一文档模型、消息选择与沙箱策略
    export/             交互式 HTML、DOCX、PDF 打印与 RTF 导出
    storage/            扩展本地 IndexedDB
  styles/               公共样式
tests/                  解析、采集与导出回归测试
docs/                   用户指南、架构与验收文档
scripts/                示例生成与安装脚本
```

## 采集适配与回归测试

采集层同时兼容：

- 旧版 ChatGPT 消息节点：`[data-message-author-role]`
- 当前 ChatGPT 消息结构：`[data-conversation-role]`，通过相邻的用户或助手内容节点读取正文

新版页面使用虚拟化对话容器和专用滚动区域。回归测试覆盖两代 DOM、消息顺序、标题识别和滚动位置恢复。

## 发布流程

1. 更新 `package.json` 版本号。
2. 同步更新弹窗版本标识与 `CHANGELOG.md`。
3. 执行 `npm run check`。
4. 执行 `npm run zip`。
5. 提交并推送代码。
6. 推送版本标签，例如 `v0.2.0`；GitHub Release 工作流会构建并附加 Chrome ZIP。

更多实现细节见 [技术架构](ARCHITECTURE.md)、[交互式档案](INTERACTIVE-ARCHIVE.md) 和 [验收说明](VALIDATION.md)。
