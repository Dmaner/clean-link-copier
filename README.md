# Clean Link Copier

Clean Link Copier 是一个极简的 Chrome / Edge Manifest V3 扩展，用来把当前页面复制成干净、可自定义标题的链接。

它的目标很明确：

- 点击扩展图标后直接复制，不弹出 popup
- 自动清理页面标题里的站点后缀，例如 ` - YouTube`、` · GitHub`
- 支持自定义输出格式，例如 Markdown、纯文本、HTML、飞书/文档友好的富文本链接
- 支持快捷键复制

## 运行效果

在 YouTube 页面：

```text
Title: Lecture 101: Learning CUTLASS the hard way - YouTube
URL:   https://www.youtube.com/watch?v=jGouxuAHIfQ&t=211s
```

点击扩展图标后，默认复制结果是：

```md
[Lecture 101: Learning CUTLASS the hard way](https://www.youtube.com/watch?v=jGouxuAHIfQ&t=211s)
```

也就是会自动去掉标题末尾的 ` - YouTube`。

在 GitHub 页面：

```text
Title: zaki-yama/copy-title-and-url-as-markdown: Chrome Extension: Quickly copy the title & url of current tab as Markdown style · GitHub
URL:   https://github.com/zaki-yama/copy-title-and-url-as-markdown
```

默认会复制成：

```md
[zaki-yama/copy-title-and-url-as-markdown: Chrome Extension: Quickly copy the title & url of current tab as Markdown style](https://github.com/zaki-yama/copy-title-and-url-as-markdown)
```

## 为什么不用 popup

很多同类扩展会在点击图标时弹出一个确认窗口或复制结果窗口。这个扩展不这样做：

1. 点击扩展图标
2. 后台读取当前 tab 的标题和 URL
3. 按配置清洗标题
4. 写入剪贴板
5. 扩展图标短暂显示 `OK`

整个流程不打断当前页面。

## 安装方式

当前版本适合以 unpacked extension 的方式安装。

1. 下载或 clone 这个仓库
2. 打开 Chrome / Edge
3. 进入扩展管理页

```text
chrome://extensions/
```

或：

```text
edge://extensions/
```

4. 打开右上角的 `Developer mode`
5. 点击 `Load unpacked`
6. 选择本项目目录

本地开发时，当前目录是：

```text
/Users/dman/Documents/Codex/2026-05-03/copy-youtube-link-github-link-https
```

安装完成后，建议把扩展固定到浏览器工具栏，方便一键复制。

## 使用方式

### 点击图标复制

打开任意网页，点击工具栏里的 Clean Link Copier 图标即可复制当前页面。

复制成功后，图标 badge 会短暂显示：

```text
OK
```

复制失败时会显示：

```text
ERR
```

### 快捷键复制

默认快捷键：

```text
macOS:         Command+Shift+C
Windows/Linux: Alt+Shift+C
```

如果快捷键冲突，可以在这里修改：

```text
chrome://extensions/shortcuts
```

## 推荐配置

### Markdown 笔记

如果你主要粘贴到 Markdown、Obsidian、GitHub issue、README：

```text
Copy mode: Markdown text
Markdown / text template: [{title}]({url})
```

输出示例：

```md
[Lecture 105: cuDNN mxfp8 attention](https://www.youtube.com/watch?v=HcnybHRbTcc)
```

### 飞书文档 / Google Docs / Notion

如果你主要粘贴到飞书文档、Google Docs、Notion 这类富文本文档：

```text
Copy mode: Rich link for docs
HTML template: <a href="{url}">{title}</a>
```

这会同时写入：

- `text/plain`: Markdown 文本，作为 fallback
- `text/html`: 真正的 HTML 链接

支持富文本粘贴的文档编辑器会优先读取 `text/html`，因此粘贴后更可能直接显示为可点击的标题链接。

## 自定义标题

在扩展详情页点击 `Extension options` 可以打开配置页。

可用变量：

```text
{title}       最终标题
{cleanTitle}  清洗后的页面标题
{rawTitle}    浏览器原始标题
{url}         当前页面 URL
{domain}      当前页面域名
{selection}   当前页面选中的文字
```

默认标题模板：

```text
{cleanTitle}
```

常见写法：

```text
{cleanTitle}
{domain}: {cleanTitle}
{selection} - {cleanTitle}
```

## 自定义输出格式

默认 Markdown 模板：

```text
[{title}]({url})
```

你可以改成：

```text
{title}
{url}
```

或者：

```text
- [{title}]({url})
```

或者带来源域名：

```text
[{domain}] {title}: {url}
```

## 标题清洗规则

标题清洗规则使用 JavaScript 正则表达式，一行一个。

默认规则：

```text
\s+-\s+YouTube$
\s+·\s+GitHub$
\s+\|\s+GitHub$
\s+-\s+GitHub$
```

含义：

- `\s+-\s+YouTube$` 去掉 YouTube 标题末尾的 ` - YouTube`
- `\s+·\s+GitHub$` 去掉 GitHub 标题末尾的 ` · GitHub`
- `\s+\|\s+GitHub$` 去掉 ` | GitHub`
- `\s+-\s+GitHub$` 去掉 ` - GitHub`

如果你还想去掉 Bilibili、知乎、Medium 等站点后缀，可以继续添加：

```text
_\s*哔哩哔哩_bilibili$
\s+-\s+知乎$
\s+\|\s+Medium$
```

## 文件结构

```text
.
├── manifest.json    Chrome 扩展声明文件
├── background.js    点击图标、读取 tab、清洗标题、写入剪贴板
├── options.html     配置页面
├── options.css      配置页面样式
├── options.js       配置保存、预览和默认值
└── README.md
```

## 权限说明

这个扩展只声明了三个权限：

```text
activeTab
scripting
storage
```

用途：

- `activeTab`: 点击扩展时读取当前 tab 的标题和 URL
- `scripting`: 在当前页面注入一小段复制逻辑，用于写入剪贴板
- `storage`: 保存你的模板和标题清洗规则

它不需要常驻读取所有网页内容，也不需要请求所有 URL 的 host permission。

## 开发检查

可以用 Node 检查脚本语法：

```bash
node --check background.js
node --check options.js
```

可以用 jq 检查 manifest：

```bash
jq . manifest.json
```

修改代码后，在浏览器扩展管理页点击本扩展的 reload 按钮即可重新加载。

## 当前限制

- Chrome 不允许扩展在部分内部页面运行，例如 `chrome://extensions/`
- 部分网页可能限制异步剪贴板 API，扩展已经包含 `document.execCommand("copy")` fallback
- 富文本粘贴效果取决于目标编辑器，飞书、Google Docs、Notion 等文档工具的行为可能不同
