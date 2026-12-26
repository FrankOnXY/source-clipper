<img src="extension/icons/icon-128.png" width="80" height="80" alt="Source Clipper 图标">

# Source Clipper

[English](README.md) · [版本下载](https://github.com/FrankOnXY/source-clipper/releases/latest) · [问题反馈](https://github.com/FrankOnXY/source-clipper/issues)

Source Clipper 是用于整理写作和研究资料的 Chrome 扩展。它按需记录当前页面的标题和链接，在本地列表中去重、筛选，并将选中的条目复制为 Markdown 引用或纯链接。

<img src="docs/media/popup.png" width="390" alt="Source Clipper 在 Chrome 中显示已保存的来源和导出按钮">

## 安装与更新

1. 从 [GitHub Releases](https://github.com/FrankOnXY/source-clipper/releases/latest) 下载 ZIP，并解压到固定目录。
2. 在桌面 Chrome 打开 `chrome://extensions`，开启**开发者模式**。
3. 点击**加载已解压的扩展程序**，选择包含 `manifest.json` 的目录。从源码安装时选择 `extension/`。
4. 将 Source Clipper 固定到浏览器工具栏。更新时替换原安装目录中的文件，然后在扩展程序页面点击**重新加载**。

## 使用方式

打开资料网页，从工具栏打开 Source Clipper，点击 **Save current page**。扩展会清理常见跟踪参数，并按处理后的链接去重。可按标题或网址筛选，在当前筛选结果中复制 Markdown 引用或纯链接。清空筛选框即可复制全部来源。每条记录旁的 **Remove** 可以删除该条。

## 数据与权限

`activeTab` 用于在你打开扩展后读取当前页的标题和网址。`storage` 用于把来源保存在当前 Chrome 配置文件的 `chrome.storage.local`。扩展没有全站访问权限、账号、统计或网络请求。迁移浏览器配置或卸载前，如需保留来源，请先复制导出。

## 开发与发布

开发环境需要 Node.js 22.12 或更新版本，打包需要 Python 3。

```sh
npm ci --ignore-scripts
npm test
CHROME_PATH="/path/to/chrome" npm run test:chrome
python3 scripts/package.py
```

GitHub Actions 会运行单元测试，核对 ZIP 是否可重复构建，并在 Chrome 中用实际安装包测试工具栏采集、筛选和复制。与清单版本一致的 Git 标签会把通过测试的 ZIP 发布到 GitHub Releases。

报告问题时请提供 Chrome 版本和复现步骤，适用时附上可公开访问的样例链接。项目使用 [MIT 许可证](LICENSE)。
