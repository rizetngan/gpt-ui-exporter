# GPT UI Exporter 安装指南

[English](INSTALL.md) · 简体中文

GPT UI Exporter 以 Chrome 解压扩展形式分发。首次安装需要在 Chrome 扩展管理页完成一次手动加载。扩展使用 Chrome 下载权限保存用户主动导出的文件，不读取已有下载记录。

## Windows 快速安装

打开 PowerShell，执行：

```powershell
irm https://raw.githubusercontent.com/rizetngan/gpt-ui-exporter/main/scripts/install-windows.ps1 | iex
```

安装脚本会自动：

1. 获取 GitHub 最新 Release。
2. 下载 Chrome 扩展 ZIP；如果 Release 提供 `SHA256SUMS.txt`，会先校验文件完整性。
3. 解压到 `%LOCALAPPDATA%\GPT UI Exporter`。
4. 打开 Chrome 扩展管理页。

然后在 Chrome 中完成一次加载：

1. 开启右上角 **开发者模式**。
2. 点击 **加载已解压的扩展程序**。
3. 选择 `%LOCALAPPDATA%\GPT UI Exporter`。
4. 将 GPT UI Exporter 固定到浏览器工具栏。

## 手动安装

1. 打开 [GitHub Releases](https://github.com/rizetngan/gpt-ui-exporter/releases)。
2. 下载名称为 `gpt-ui-exporter-<版本号>-chrome.zip` 的安装包。
3. 将 ZIP 解压到一个长期保留的文件夹。
4. 在 Chrome 地址栏打开 `chrome://extensions`。
5. 开启 **开发者模式**。
6. 点击 **加载已解压的扩展程序**。
7. 选择解压后包含 `manifest.json` 的文件夹。

![Chrome 加载已解压的扩展程序](images/install-load-unpacked.png)

加载成功后，GPT UI Exporter 会出现在扩展程序列表中。建议固定到工具栏，方便随时调用。

![GPT UI Exporter 已加载到 Chrome](images/install-extension-card.png)

## 首次使用

1. 在 [ChatGPT](https://chatgpt.com) 打开一条对话。
2. 如果该页面在安装扩展前就已经打开，先刷新一次。
3. 点击 Chrome 工具栏中的 GPT UI Exporter。
4. 点击 **预览并导出**。
5. 在预览页检查对话内容，并使用逐条勾选、全选、仅 GPT 回复或反选确定导出范围。
6. 选择 HTML、DOCX、PDF 或 RTF，仅导出已选消息。

## 更新

扩展会在启动时及每六小时自动检查 GitHub 稳定版 Release。发现新版本时，工具栏会显示 NEW 标记，弹窗也会出现更新入口。点击后打开对应 Release 页面，由用户确认下载和替换。

Chrome 的解压扩展不能直接覆盖或重载自身文件，因此更新仍需按下面的步骤完成。保持原安装目录不变，可以保留扩展身份和本地采集记录。

### 使用 Windows 安装脚本

再次执行快速安装命令。脚本会将最新版本下载并解压到同一目录。

然后：

1. 打开 `chrome://extensions`。
2. 点击 GPT UI Exporter 卡片上的重新加载图标。
3. 刷新已经打开的 ChatGPT 页面。

### 手动更新

1. 下载最新 Release ZIP。
2. 解压并覆盖原来的扩展目录。
3. 打开 `chrome://extensions`，点击 GPT UI Exporter 的重新加载图标。
4. 刷新 ChatGPT 页面。

通过“加载已解压的扩展程序”安装后，不要随意移动或删除扩展目录，否则 Chrome 会找不到原来的加载路径。

## 常见问题

| 问题 | 处理方法 |
| --- | --- |
| 工具栏看不到 GPT UI Exporter | 打开拼图形状的扩展程序菜单，将它固定到工具栏 |
| 弹窗提示需要打开 ChatGPT 对话 | 切换到 `chatgpt.com` 或 `chat.openai.com` 的对话页面 |
| 点击采集后没有读取到消息 | 刷新 ChatGPT 页面，等待对话加载完成后重试 |
| 更新后功能仍然没有变化 | 在 `chrome://extensions` 点击重新加载，再刷新 ChatGPT 页面 |
| 导出图片无法显示 | 检查保存图片及包含图片选项；图片地址过期、访问受限或体积超限时可能无法保存 |

## 卸载

1. 打开 `chrome://extensions`。
2. 找到 GPT UI Exporter。
3. 点击 **移除** 并确认。

移除扩展时，该 Chrome 用户配置下的本地采集数据库也会一并删除。
