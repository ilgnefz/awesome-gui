# Awesome Gui Frameworks

> 语言：**简体中文** · [English](README.md)
>
> **官网：<https://ilgnefz.github.io/awesome-gui/>** —— 浏览和分享请用这个地址；本仓库是它背后的数据源。

一份按编程语言分组的 GUI 框架索引——原生控件、自绘引擎、WebView 混合架构，每条附一句介绍、官网、仓库与实时 Star 数。

## 如何贡献

站点内容全部来自 JSON，所以绝大多数 PR 只是改数据：

| 想做什么 | 改哪里 |
| --- | --- |
| 新增或修正一个框架 | `data/languages/<lang>.json` + `data/i18n/*.json` |
| 新增一个编程语言分区 | 新建 `data/languages/<lang>.json` |
| 新增或调整标签 | `data/tags.json` + `data/i18n/*.json` |
| 加图标 | `assets/icons/` |
| 改进翻译 | `data/i18n/<locale>.json` |

有几条规则适用于以上所有改动：

- **结构与文案分开。** 链接、标签 id、颜色、图标放在 `data/languages/*.json`、`data/tags.json`、`data/meta.json`；所有自然语言文案放在 `data/i18n/<locale>.json`。结构文件里写文案、或文案文件里写链接，都会校验失败。
- **`data/frameworks.json` 是生成物。** 不要手动编辑，`scripts/build_data.py` 会从源文件重新生成，并对语言、框架按字母排序。
- **`id` 一旦存在就不能改。** 文案文件靠它对齐，重命名会让已有翻译全部失联。
- **名称首字母大写。** `name` 是展示用字符串（`Gtkmm`、`Egui`、`Relm4`）；前三个字符里已经带大写的品牌写法保持原样（`wxWidgets`、`.NET MAUI`、`NW.js`）。

### 用本地编辑器加条目

加一条要改四个文件（源文件 + 三份文案），所以有个小编辑器把它们一次写完：

```bash
python scripts/editor.py        # 自动打开 http://127.0.0.1:8765
```

Windows 上把 `python3` 换成 `py` 或 `python`：官方安装包只装 `python.exe`，没有 `python3.exe`，照抄 `python3` 会报「不是内部或外部命令」。

选语言（可多选，勾选的每门语言都会写入一份条目）、填表、勾标签、选许可（可多选，按 `A / B` 写入）、写介绍（可选），提交即可。它会往每个选中的 `data/languages/<lang>.json` 追加条目、往三份文案加 `frameworks.<id>`、重新生成 `data/frameworks.json` 并跑校验——**校验不通过会把所有改动的文件还原**。介绍只写一种语言时，保存时会自动复制到另外两种；三种都留空也行，卡片上就不显示介绍段落。输入过程中就会去重：`id`、`name`、`repo` 在全库范围内必须唯一（忽略大小写与符号），名称高度相似、官网相同的会提示。服务只监听 `127.0.0.1`，不对外网开放。

编辑器界面本身也有三语：右上角可以在简体中文 / 繁体中文 / English 之间切换，选择会记住；标签与分组名称、预览、检查提示、以及服务端返回的校验消息都跟着换语言。

下面这些手工步骤就是编辑器做的事，需要一次改多条时用得上。

### 新增一个框架

**① 条目**：在 `data/languages/<lang>.json` 的 `frameworks` 数组末尾追加一条。位置无所谓，构建时会排序。

```json
{
  "id": "mygui",
  "name": "MyGUI",
  "homepage": "https://example.com/",
  "repo": "owner/repo",
  "tags": ["webview", "hybrid", "declarative", "windows", "macos", "linux"],
  "license": "MIT",
  "icon": ""
}
```

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| `id` | ✓ | 全局唯一、小写连字符、不可改名 |
| `name` | ✓ | 展示名，不翻译 |
| `homepage` | | 必须 `http(s)://` 开头；与仓库页是同一个地址时留空（卡片上已有仓库按钮）；留空则官网按钮置灰 |
| `repo` | | GitHub 写 `owner/name`（显示 Star）；GitLab / Gitee / Codeberg 等其他平台写完整 http(s) URL（只跳转、不显示 Star），按钮文案与图标按平台自动切换；留空则不显示仓库按钮 |
| `tags` | ✓ | 必须是 `tags.json` 里已定义的 id，**至少一个 `render` 标签**，平台标签按实际支持的目标逐个列 |
| `license` | | 照上游写的许可证标识；有多个时用 ` / ` 连接（`MIT / Apache-2.0`、`GPL-3.0 / Commercial`），写成数组 `["MIT", "Apache-2.0"]` 也一样。「带例外」的写法保持原样：`GPL-2.0 + Classpath Exception`。留空显示「未知」 |
| `status` | | 只能是 `archived` 或 `beta`。卡片右下角显示状态标记、介绍下方显示小字说明，左侧「状态」筛选也能单独过滤；正常状态不填 |
| `icon` | | `assets/icons/` 里的文件名、远程图片 URL，或留空 |

**② 介绍（可选）**：在三份文案的 `frameworks` 里各加一两句（`data/i18n/zh-CN.json`、`zh-TW.json`、`en.json`）：

```json
"mygui": "它是什么、怎么渲染、适合什么场景。"
```

介绍可以只写一种语言，用编辑器提交时会自动复制给其余两种；三种都空也可以，卡片上只是不显示介绍段落。手工改 JSON 时没写的语言会回退到简体中文。

**③ 重新构建**：`python scripts/build_data.py && python scripts/validate_data.py`。页面只读生成物，不重新构建就不会生效。

多语言框架在对应的每个 `data/languages/<lang>.json` 里**各写一份真实条目**，没有 `languages` 字段，也没有构建生成的镜像副本。多份条目的名称、链接、标签、许可、图标、状态必须一致，否则校验会报错。左上角「框架」总数按 `id` 去重。

### 新增一个编程语言分区

新建 `data/languages/<id>.json`（`id` 必须与文件名一致）。文案文件不用动——分区只显示名称，没有介绍段落。

```json
{
  "id": "zig",
  "name": "Zig",
  "color": "#f7a41d",
  "frameworks": [
    { "id": "mygui", "name": "MyGUI", "homepage": "https://example.com/",
      "repo": "owner/repo", "tags": ["native", "windows", "linux"], "license": "MIT", "icon": "" }
  ]
}
```

`color` 是导航小圆点（`#RRGGBB`），`id` 用作分区锚点与左侧导航的激活依据。分区至少要有 1 个框架，所以只加你能填满内容的语言。顺序由构建脚本决定：按 `name` 字母序，`#` 排在 `+` 之后，所以 C 家族读作 C → C++ → C#。

### 新增或调整标签

`data/tags.json` 只放结构，分三组：

```json
"webview": { "group": "render", "color": "#8b5cf6" }
```

- **`render`**：界面到底由谁画。`webview`、`native`、`self-rendered`、`browser`、`hybrid`，每个框架至少一个。
- **`paradigm`**：UI 怎么组织。`immediate-mode`、`retained-mode`、`declarative`。
- **`platform`**：实际运行的目标平台，一个目标一个标签：`windows`、`macos`、`linux`、`ios`、`android`、`web`、`embedded`。故意不设 `desktop` / `mobile` / `cross-platform`——把真实目标列全，跨平台自然就表达出来了。

然后在三份文案的 `tags` 里补 `label` 与 `description`，筛选栏会自动出现这个标签。每个标签都有自己的 `color`，卡片上的圆点、边框与底色、筛选栏色块都用它渲染；七个平台标签各用不同色相，卡片上才不会出现一排同样的灰点。七个平台标签还各带一个 `icon`（SVG 内部片段，如 `<path .../>`），卡片会把这些平台**单独放在一行**、用图标 + 名称展示，筛选栏里的平台胶囊也带图标；嵌入式用的是专门的芯片图标。新增平台标签时可以不填 `icon`，会退化为纯文字。

状态不属于标签：`status: archived` / `beta` 的条目在卡片右下角显示状态标记，说明文字用小字跟在介绍下面，左侧筛选栏底部的「状态」组可单独勾选，和普通标签是「且」的关系。

**许可证不是标签。** 卡片上许可证紧跟在名称下面，和名称同在图标右侧一列。在框架条目的 `license` 字段里照上游写标识即可，归类由页面自己完成：含 `GPL` / `LGPL` / `AGPL` / `MPL` / `EPL` / `CDDL` 归为 Copyleft，含 `Commercial` / `Proprietary` 归为商业 / 闭源，其余（MIT、Apache、BSD、ISC、PSF、Unlicense…）归为宽松，留空显示「未知」。有多个版本时用 `/` 隔开（`MIT / Apache-2.0`），页面会把整串当作一个徽章显示，只按里面的关键词着色。所以新增一种许可证不需要改任何数据文件。

### 加图标

把文件放进 `assets/icons/`，然后填 `"icon": "egui.svg"`；也可以直接填远程图片，例如 `"icon": "https://cdn.simpleicons.org/electron"`。图标缺失或加载失败会自动回退成首字母渐变色块，留空也没问题。细则见 [`assets/icons/README.md`](assets/icons/README.md)。

填完必须重新构建（`python scripts/build_data.py`）：页面只读 `data/frameworks.json`，只改源文件不重建，图标不会出现。文件名大小写要和磁盘上完全一致，写了 `Egui.SVG` 而文件是 `egui.svg` 校验会直接报错（部署到 Linux 会 404）。

纯白 / 纯黑的灰度 logo 只放一份就行，不用准备深浅两套：构建时（`build_data.py`）会量图标亮度写进 `iconTone`，页面在会隐身的那套主题里自动翻转（浅色主题翻转亮色 logo，深色主题翻转暗色 logo）。彩色 logo 和自带底色的 logo（白字黑底那种方图）不翻转；也可以在源文件里写 `"iconTone": "light" / "dark" / "none"` 手动指定或关掉。

### 改进翻译

编辑 `data/i18n/<locale>.json`。`name`、`id`、`repo`、`homepage`、标签 id、`color`、`icon` 以及 Rust / Go / C++ 这类品牌名一律不翻；`ui` 的键在三份文件里必须完全一致；Star 数字格式 `12k / 1.2m` 三语通用。右上角下拉里的三个语言名直接写在 `index.html`，永远用各自母语显示（简体中文 / 繁體中文 / English），不受文案文件控制。繁体按台湾技术惯用语处理（軟體、介面、控制項、宣告式、記憶體、快取），不是简单的简繁字符替换。

## 提 PR 之前

```bash
python scripts/build_data.py      # 合并源文件，生成 data/frameworks.json
python scripts/validate_data.py   # 必须退出码 0，且没有 ✗ 开头的行
python scripts/serve.py           # 本地预览 http://127.0.0.1:8000，顺带自动重建
```

`serve.py` 会在每次页面请求时先检查源文件（`data/languages/*.json`、`data/meta.json`、`assets/icons/`）有没有更新，改过就先重建再返回，所以预览时改完直接刷新页面即可，不用记着手动跑 `build_data.py`。它还对所有响应加了 `no-store`，不会看到浏览器缓存的旧数据（用 `python -m http.server` 就没有这个待遇：它只发文件、不重建，改完 JSON 或换了图标要自己跑构建，否则页面永远是旧的）。

Windows 上用 `python` 或 `py` 都行；预览更省事的做法是直接双击根目录的 `serve.bat`——它会先重新构建，再在 8000 起服务并打开浏览器。第一次启动要解码全部图标（几秒，之后按文件指纹走缓存），终端会打印 `[build] 正在检查源文件并重建数据……`，看到这一行说明在正常工作，不是卡死。

不要双击 `index.html`——`file://` 下浏览器会拦截本地 JSON 的 `fetch`，页面只会显示数据加载失败。

自查清单：

- [ ] `build_data.py` 与 `validate_data.py` 都通过
- [ ] 重新生成的 `data/frameworks.json` 已包含在改动里
- [ ] 标签 / 分组文案三语齐全；框架介绍至少写一种语言，或确认留空
- [ ] 新 id 唯一，且没有重命名任何已有 id
- [ ] 多语言框架在每个语言文件里都有对应真实条目，且各份字段一致
- [ ] 一个 PR 只做一件事（一个框架、一个分区或一个标签）

## CI 与自动合并

每个 PR 都会自动跑 `.github/workflows/validate.yml`（名为「校验数据」）：重新构建 `data/frameworks.json`、跑一遍 `validate_data.py`，再检查生成物是否跟源文件一致——只想改源文件却忘了提交生成物，这一步就会红。错误会以行内注解的形式出现在 PR 的 Files changed 里，Summary 里也有一份结论。

通过之后由 `.github/workflows/auto-merge.yml` 处理：

- 只改 `data/**/*.json`、`assets/icons/`、`README*.md` 的 PR，Actions 会直接 approve，并在「数据校验」通过后自动 squash 合并；
- 动了 `index.html`、`assets/js`、`assets/css`、`.github/workflows` 的 PR 只排进合并队列，等人工 approve；
- 给 PR 打上 `no-automerge` 标签，或把它转成草稿，自动审查和合并都会跳过。

首次给这个仓库提 PR 的账号，GitHub 默认要维护者点一次「Approve and run workflows」才会开始跑，之后同一账号的 PR 就是全自动的。

另有一个每日任务 `.github/workflows/stars.yml`（「更新 Star 快照」）：每天 02:17 UTC 用内置 `GITHUB_TOKEN` 跑 `scripts/fetch_stars.py`，把 125 个 GitHub 仓库的 Star 数写进 `data/stars.json`。只有数字真的变了才提交，所以不会天天产生空提交；页面首屏直接用这份快照，不再让访客浏览器去撞 GitHub 的 60 次/小时限流。GitLab / Gitee 等非 GitHub 地址会自动跳过（那里没有 Star 可抓）。

`main` 的分支保护只禁强推和删除、没开「必过检查」——开了的话这种机器提交会被 `GH006` 拒掉（直接推送的提交身上没有检查状态）。校验仍然卡在自动合并这一层：`auto-merge.yml` 只在「数据校验」成功后才会排队合并。

## 官网

站点由 GitHub Pages 直接从 `main` 发布：**<https://ilgnefz.github.io/awesome-gui-frameworks/>**。服务端没有构建环节——浏览器读的是 `scripts/build_data.py` 已经生成好的 JSON，所以每个数据 PR 都必须把 `data/frameworks.json` 一起提交。合进 `main` 后一分钟内生效。

本地预览跑 `python scripts/serve.py`，打开 <http://127.0.0.1:8003/>；源文件一改它就会重建，并带 `no-store`，刷新就能看到最新数据。

## 许可

代码、文档与目录数据（`data/**/*.json`）均采用 [MIT](LICENSE)——可自由复用，带个回链更好但不强制。条目为人工整理，官网、仓库地址与项目状态可能随上游变化；各框架名称、商标与图标归各自权利人所有。
