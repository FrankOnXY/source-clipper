<img src="extension/icons/icon-128.png" width="80" height="80" alt="Source Clipper 图标">

# Source Clipper

[![OpenSSF Best Practices](https://www.bestpractices.dev/projects/19008/badge)](https://www.bestpractices.dev/en/projects/19008/passing)

[项目官网](https://frankonxy.github.io/source-clipper/zh.html) · [English](README.md) · [版本下载](https://github.com/FrankOnXY/source-clipper/releases/latest) · [问题反馈](https://github.com/FrankOnXY/source-clipper/issues)

[参与贡献](CONTRIBUTING.md) · [报告安全问题](SECURITY.md) · [版本变更](CHANGELOG.md) · [质量检查](docs/quality-checks.md)

[架构](docs/architecture.md) · [安全设计与验证](docs/assurance.md) · [升级指南](docs/upgrade.md) · [维护流程](docs/maintenance.md) · [路线图](docs/roadmap.md)

[项目治理](GOVERNANCE.md) · [行为准则](CODE_OF_CONDUCT.md) · [核验发布签名](docs/signatures.md)

Source Clipper 是一款用于资料研究和写作的 Chrome 扩展。保存网页标题和链接，补充标签与笔记，再按需导出 Markdown 引用、纯链接、CSV 或 TSV。

<img src="docs/media/popup.png" width="420" alt="Source Clipper 的 Chrome 弹窗，显示来源、标签、笔记与导出功能">

## 安装

1. 在 GitHub Releases 下载并解压安装 ZIP。
2. 打开 `chrome://extensions`，启用「开发者模式」。
3. 选择「加载已解压的扩展程序」，打开包含 `manifest.json` 的目录。
4. 把 Source Clipper 固定在工具栏，在任意 HTTP 或 HTTPS 页面打开扩展。

## 收集与导出

1. 点击 **Save current page**。扩展会移除常见跟踪参数，再用清理后的 URL 去重。
2. 点 **Edit** 修改标题、添加笔记或标签，也可设置阅读状态和置顶。标签一行一个，每条来源最多 12 个标签，笔记最多 2,000 字符。
3. 按 **/** 跳到搜索框。可搜索标题、URL、标签和笔记，再用标签和阅读状态筛选。优先跟进的来源可以置顶。
4. 用 **Copy Markdown**、**Copy URLs** 或 **Copy CSV** 导出。有勾选时导出所选来源，包括当前被筛选隐藏的来源。没有勾选时导出当前结果。**Preview** 可检查文本、下载文件或手动复制。TSV 包含阅读状态与置顶列。
5. **Remove** 删除一条来源。当前弹窗关闭前，可用 **Undo removal** 撤销最后一次删除。

点 **Edit selected** 可批量修改阅读状态、置顶或取消置顶，也可为选中的来源加标签。弹窗会显示本批数量，其中可能包含被当前筛选隐藏的已选来源。

## 跨筛选整理来源

这些操作需要 0.6.0 或更高版本。如果最新发行版尚未包含这些功能，可用单独的 Chrome 个人资料加载当前源码中的 [extension 目录](extension)，用示例数据试用。

1. 筛选一个标签，点击 **Select results**。切换到另一个标签，继续勾选需要的来源。
2. 打开 **Selected only** 核对全部所选项。关闭后即可回到之前的筛选结果。
3. 用 **Preview** 检查导出内容，或在 **Edit selected** 里复核要修改的条目。详见[选择与批量编辑](docs/selection.md)。

## 粘贴来源

在 **Back up or restore** 中打开 **Paste links**。将纯链接或本扩展生成的 Markdown 引用按一行一条粘贴进去，点击 **Check links** 核对新增和重复数，再点击 **Import links** 写入。

### 逐行核对（开发版）

开发版支持一次核对最多 500 条链接。检查在本地进行，期间不会访问链接或改动收藏。

1. 点击 **Check links** 或按 **Ctrl+Enter**（macOS 用 **⌘+Enter**）。每行显示清理后的网址或错误原因。**Already saved** 表示已经收藏，**Repeat of line** 标出本批首次出现该网址的行号。
2. 点击 **First error** 或行号，在原文中选中对应行。修正或删除所有无效行后再检查。原文或收藏有改动时，本次检查结果会清空。
3. 勾选想保留的新增来源。聚焦复选框后可按空格切换。剩余容量不足时，可以用 **Select first** 按顺序勾选能放下的前几条，也可逐条选择。仅在原文和已有收藏都未改变时，重复检查才会保留勾选。
4. 点击 **Import links** 按原顺序写入选中项，已有标题和笔记保持不变。写入前可按 **Esc** 放弃导入。

## 备份与迁移

在 **Back up or restore** 中选择 **Download JSON**，备份整套来源及标签、笔记和采集日期。在新的 Chrome 配置中选择 **Merge JSON backup** 可合并备份。导入前会校验整份文件，重复 URL 保留本地记录，并报告本次导入和跳过的数量。收藏总数上限为 500 条。

使用已解压方式安装后，可保留原目录，替换文件，再去 Chrome 扩展管理页点击「重新加载」。迁移目录或卸载前建议下载一份备份。

### 核对 JSON 合并（开发版）

1. 选择 **Merge JSON backup**，打开版本 1 的备份，先核对再保存。默认只勾选新增网址。如果文件里多条记录对应同一网址，只有第一条可选。
2. 在已有网址下展开 **Compare**，对照本地值、备份值和合并结果。希望更新的记录需要逐条勾选 **Combine**。合并保留本地标题与采集日期，补充缺失的标签，另起一段追加不同的笔记。任一版本已置顶就保留置顶，阅读进度取较靠后的阶段。合并后若超过 12 个标签或笔记超过 2,000 个字符，该记录保持原样。
3. 按需调整勾选。容量不足时，**Select first** 按文件顺序选择能放下的新增记录。合并已有网址不占新名额。点击 **Merge selected** 保存，或按 **Esc** 取消。
4. 审查期间收藏发生变化时，点击 **Review again** 重新核对选择。合并后，若弹窗尚未关闭且收藏没有再次变动，可点击 **Undo merge** 恢复合并前的内容与顺序。

## 权限与数据

| Chrome 权限 | 用途 |
| --- | --- |
| `activeTab` | 打开工具栏弹窗后临时读取当前页的标题和 URL。 |
| `storage` | 把收藏保存在当前 Chrome 配置的本地存储。 |

扩展无需账号、网站全局访问权限或后台联网。下载的备份可能包含私人链接和笔记，请按原始研究资料保存。

## 开发与发布

需要 Node.js 22.x（至少 22.18.0）或 Node.js 24 及以上版本，以及用于打包的 Python 3。运行 `npm ci --ignore-scripts` 和 `npm test`，再用 `CHROME_PATH=/path/to/chrome npm run test:chrome` 验证真实浏览器。`python3 scripts/package.py` 打包扩展。CI 会复验 ZIP 可重现、测试已打包扩展并生成 SHA-256 校验和。

运行 `CHROME_PATH=/path/to/chrome npm run test:statements` 可核对全部扩展脚本的语句覆盖率，包括弹窗和后台脚本。签名版本会同时发布安装 ZIP、源码压缩包和 SHA256SUMS。

运行 `npm run test:coverage` 可生成 `lcov.info`。报告只统计单元测试加载的扩展模块，不包含单独运行的 Chrome 测试。向 `main` 推送或从同一仓库提交代码审查时，CI 会将报告上传到 Codecov。

参见 [最新 50 轮迭代记录](docs/iterations-50.md)和[验收标准](docs/quality.md)。反馈问题时请附上 Chrome 版本、复现步骤和可分享的示例 URL。项目使用 [MIT 许可证](LICENSE)。
