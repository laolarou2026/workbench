# 新增工具完整教程

本教程教你如何给「文档工作台」添加一个新工具——从创建页面、注册到首页、统一样式，到本地测试和上线部署，全流程覆盖，照着做即可。文末附带一个**可直接复制运行的完整示例**和一个**自检清单**。

---

## 目录

1. [工作原理](#一工作原理)
2. [开发前须知](#二开发前须知)
3. [五步新增一个工具](#三五步新增一个工具)
4. [完整示例：从零做一个「图片压缩」工具](#四完整示例从零做一个图片压缩工具)
5. [进阶：多文件工具与第三方库](#五进阶多文件工具与第三方库)
6. [本地预览与上线部署](#六本地预览与上线部署)
7. [常见问题排查](#七常见问题排查)
8. [提交前自检清单](#八提交前自检清单)

---

## 一、工作原理

工作台是**纯静态**的：一个门户页 `site/index.html` + 若干独立工具页。机制非常简单：

- **工具 = 一个目录**：`site/tools/<工具id>/index.html`（工具自己的 css/js/图片/库都放这个目录里）。
- **首页由注册表驱动**：`site/assets/app.js` 顶部的 `TOOLS` 数组决定有哪些卡片、叫什么、点开哪个文件。
- **点卡片 = 全屏内嵌打开**：门户用同源的 `<iframe>` 加载工具页，`ESC`/返回键回到工作台，支持 `#工具id` 深链。
- **共享主题**：`site/assets/theme.css` 提供深色配色，工具按需引入即可与门户风格一致。
- **搜索自动生效**：门户搜索框会自动匹配 `TOOLS` 里的 `name / tag / desc`。

所以你新增工具只需两步：**建目录放页面** + **在 `TOOLS` 里加一条**。不需要后端、不需要构建。

---

## 二、开发前须知

1. **必须通过 HTTP 访问，不能用 `file://` 直接双击打开**。iframe、部分浏览器 API（Worker、fetch）在 `file://` 下会被限制。本地用 `python3 -m http.server` 起服务测试。
2. **工具与门户同源**：工具页必须放在 `site/` 目录下，这样 iframe 内嵌不会有跨域/`X-Frame-Options` 问题。
3. **资源一律用相对路径**：工具页引用自己的资源用 `./css/...`、`./js/...`；引用门户主题用 `../../assets/theme.css`（从 `site/tools/<id>/` 回到 `site/assets/` 是两级 `../`）。
4. **第三方库放本地**：把 js 库放进工具目录（如 `vendor/`），用相对路径引用，**不要用外网 CDN**，否则内网/离线时打不开。
5. **id 用小写英文/短横线**（如 `pdf-merge`、`img-compress`），与目录名保持一致，避免大小写问题。

### `TOOLS` 字段说明

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| `id` | 是 | 唯一标识，建议与目录名一致，用于深链 `#id` |
| `name` | 是 | 卡片标题，也参与搜索 |
| `tag` | 否 | 卡片右上角小标签（如「图片」「PDF」「排版」） |
| `group` | 是 | 首页分组：`homework` 作业文件 / `study` 学习练习 / `life` 图片与生活 |
| `icon` | 否 | 卡片图标，**单个汉字**（如「压」「合」），与现有风格统一 |
| `desc` | 否 | 一句话描述，参与搜索 |
| `path` | 是 | 工具入口，相对站点根，如 `tools/img-compress/index.html` |

---

## 三、五步新增一个工具

> 想更快？可用内置脚手架**一条命令**生成目录、页面骨架并自动注册（需 Python 3），见下方「用脚手架一键生成」。也可以按下面五步手动完成。

### 用脚手架一键生成（可选，推荐）

```bash
python3 scripts/new-tool.py <id> "<名称>" [--tag 标签] [--icon 图标字] [--desc 描述]

# 例：
python3 scripts/new-tool.py img-compress "图片压缩" --tag 图片 --icon 压 --desc "按质量与尺寸压缩图片并下载"
```

脚本会自动：创建 `site/tools/<id>/index.html`（深色主题骨架）并在 `site/assets/app.js` 的 `TOOLS` 里注册好；之后你只需编辑页面实现功能。

### 第 1 步：规划元信息
想好 `id`、`name`、`tag`、`icon`、`group`、`desc`，确认是「单文件工具」还是「多文件工具」（有拆分 css/js 或依赖库就是多文件）。

### 第 2 步：创建目录与页面
新建 `site/tools/<id>/index.html`，把工具页面写进去（见第四节的完整模板）。

### 第 3 步：在 `app.js` 注册
打开 `site/assets/app.js`，在 `TOOLS` 数组里追加一条对象（注意逗号）：

```js
var TOOLS = [
  { /* 已有的工具... */ },
  {
    id: "img-compress",
    name: "图片压缩",
    tag: "图片",
    icon: "压",
    desc: "按质量与尺寸压缩图片并下载，纯本地处理。",
    path: "tools/img-compress/index.html"
  }
];
```

### 第 4 步：让样式与门户一致（可选但推荐）
- **方式 A（推荐，独立样式）**：给工具页自己写一套深色样式，参考本文示例，配色对齐门户（背景 `#0f1115`、卡片 `#1a1f2b`、主色 `#4f8cff`）。
- **方式 B（复用主题）**：在 `<head>` 引入共享主题
  ```html
  <link rel="stylesheet" href="../../assets/theme.css">
  ```
  并在 `<body>` 加上与主题匹配的类（如 `class="theme-img"`），即可继承深色底与控件配色（具体类名见 `theme.css`）。

### 第 5 步：本地预览
```bash
cd site && python3 -m http.server 8080
```
浏览器打开 `http://localhost:8080`，确认首页出现新卡片、点击能打开、功能正常、控制台无报错。

---

## 四、完整示例：从零做一个「图片压缩」工具

下面是一个**不依赖任何库、可直接运行**的完整单文件工具。功能：选择/拖入图片 → 调质量与最大宽度 → 压缩并下载。

### 4.1 新建文件 `site/tools/img-compress/index.html`

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>图片压缩</title>
  <link rel="icon" href="data:," />
  <style>
    :root { --bg:#0f1115; --card:#1a1f2b; --line:#262d3b; --text:#e6e9f0; --dim:#8b94a7; --accent:#4f8cff; }
    * { box-sizing: border-box; }
    body { margin:0; min-height:100vh; background:var(--bg); color:var(--text);
      font-family:-apple-system,"PingFang SC","Microsoft YaHei",sans-serif; padding:24px;
      display:flex; justify-content:center; }
    .wrap { width:min(720px,100%); }
    h1 { font-size:20px; margin:0 0 16px; }
    .drop { border:1.5px dashed #33405a; border-radius:14px; background:rgba(255,255,255,.03);
      padding:28px; text-align:center; color:var(--dim); cursor:pointer; transition:.15s; }
    .drop:hover { border-color:var(--accent); color:var(--text); }
    .row { display:flex; gap:16px; flex-wrap:wrap; margin-top:14px; align-items:flex-end; }
    label { font-size:13px; color:var(--dim); display:flex; flex-direction:column; gap:6px; }
    input[type=range] { accent-color:var(--accent); }
    input[type=number] { width:120px; padding:8px 10px; background:#11151e; color:var(--text);
      border:1px solid var(--line); border-radius:9px; }
    .card { background:var(--card); border:1px solid var(--line); border-radius:14px; padding:16px; margin-top:16px; }
    button { background:var(--accent); color:#fff; border:0; border-radius:10px; padding:10px 16px;
      font-size:14px; cursor:pointer; }
    button:hover { background:#3d78e6; }
    .meta { font-size:13px; color:var(--dim); margin-top:10px; }
    img#preview { max-width:100%; border-radius:10px; display:block; margin-top:12px; }
  </style>
</head>
<body>
  <div class="wrap">
    <h1>图片压缩</h1>
    <div class="drop" id="drop">点击选择图片，或把图片拖到这里</div>
    <input type="file" id="file" accept="image/*" hidden />
    <div class="card" id="panel" hidden>
      <div class="row">
        <label>质量 <span id="qv">0.8</span>
          <input type="range" id="quality" min="0.1" max="1" step="0.05" value="0.8" />
        </label>
        <label>最大宽度(px)
          <input type="number" id="maxw" value="1600" />
        </label>
        <button id="go">压缩并下载</button>
      </div>
      <div class="meta" id="meta"></div>
      <img id="preview" alt="" hidden />
    </div>
  </div>
  <script>
    const $ = (s) => document.querySelector(s);
    const drop = $('#drop'), file = $('#file'), panel = $('#panel'),
          preview = $('#preview'), meta = $('#meta');
    let img = null, baseName = 'image';

    drop.addEventListener('click', () => file.click());
    drop.addEventListener('dragover', (e) => e.preventDefault());
    drop.addEventListener('drop', (e) => {
      e.preventDefault();
      if (e.dataTransfer.files[0]) load(e.dataTransfer.files[0]);
    });
    file.addEventListener('change', () => { if (file.files[0]) load(file.files[0]); });
    $('#quality').addEventListener('input', (e) => { $('#qv').textContent = e.target.value; });

    function load(f) {
      baseName = f.name.replace(/\.[^.]+$/, '');
      const im = new Image();
      im.onload = () => {
        img = im;
        panel.hidden = false; preview.hidden = false; preview.src = im.src;
        meta.textContent = `原图 ${im.width}×${im.height}，${(f.size / 1024).toFixed(0)} KB`;
      };
      im.src = URL.createObjectURL(f);
    }

    $('#go').addEventListener('click', () => {
      if (!img) return;
      const q = parseFloat($('#quality').value);
      const maxw = parseInt($('#maxw').value, 10) || img.width;
      const scale = Math.min(1, maxw / img.width);
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      c.toBlob((blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = `${baseName}-compressed.jpg`; a.click();
        URL.revokeObjectURL(url);
        meta.textContent = `已压缩：${c.width}×${c.height}，约 ${(blob.size / 1024).toFixed(0)} KB`;
      }, 'image/jpeg', q);
    });
  </script>
</body>
</html>
```

> 这个页面完全独立、无外部依赖。若想让它跟着门户主题走，可在 `<head>` 加 `<link rel="stylesheet" href="../../assets/theme.css">` 并给 `<body>` 加 `class="theme-img"`。

### 4.2 在 `site/assets/app.js` 注册

```js
{
  id: "img-compress",
  name: "图片压缩",
  tag: "图片",
  icon: "压",
  desc: "按质量与尺寸压缩图片并下载，纯本地处理。",
  path: "tools/img-compress/index.html"
}
```

保存后刷新首页，就会出现「图片压缩」卡片，点开即可用。

---

## 五、进阶：多文件工具与第三方库

当工具较大（要拆分 css/js、用到第三方库或 Web Worker）时，采用「一个目录 + 多文件」结构。参考现成的 `site/tools/pdf-sign/`：

```
site/tools/pdf-sign/
├── index.html          # 入口，引用 ./css、./js、./vendor
├── css/style.css
├── js/app.js
└── vendor/
    ├── pdf-lib.min.js
    ├── pdf.min.js
    └── pdf.worker.min.js   # pdf.js 的 worker，需正确配置 workerSrc
```

要点：
- `index.html` 引用资源用**相对当前文件**的路径：`<link href="./css/style.css">`、`<script src="./js/app.js">`、`<script src="./vendor/pdf-lib.min.js">`。
- 第三方库统一放 `vendor/`，随仓库提交，**不依赖 CDN**。
- 若库依赖 Web Worker（如 pdf.js），把 worker 文件也放 `vendor/`，并按库文档设置 `workerSrc`（pdf-sign 里就是这么做的）。
- 目录整体拷到 `site/tools/<id>/`，`app.js` 里 `path` 指向 `tools/<id>/index.html` 即可。

### 大文件与性能提示
- 处理大文件时（图片/PDF）尽量用 `canvas`、`Blob`、`FileReader`、`Worker`，避免阻塞主线程。
- 需要放行大上传时，Nginx 侧已设 `client_max_body_size 100m`（见 `nginx/default.conf`）。

---

## 六、本地预览与上线部署

### 本地预览
```bash
cd site && python3 -m http.server 8080   # 打开 http://localhost:8080
```

### 上线生效（按你的部署方式选一种）

- **Docker（打进镜像）**：改完文件后重建
  ```bash
  docker compose up -d --build
  ```
- **挂载卷模式**（改了 `docker-compose.override.yml` 把 `./site` 挂进容器的）：直接刷新浏览器即可，无需重建。
- **临时试效果**：把新目录拷进运行中的容器
  ```bash
  docker cp site/tools/img-compress doc-workbench:/usr/share/nginx/html/tools/
  docker cp site/assets/app.js doc-workbench:/usr/share/nginx/html/assets/
  ```
- **走 GitHub + 自动构建镜像**：`git add . && git commit -m "feat: 新增图片压缩工具" && git push`，Actions 会自动重建并推送新镜像；NAS 上 `docker compose pull && docker compose up -d` 即可更新。

---

## 七、常见问题排查

| 现象 | 可能原因 | 解决 |
| --- | --- | --- |
| 首页没有新卡片 | `app.js` 没保存/语法错误/数组漏逗号 | 打开浏览器控制台看报错，检查 `TOOLS` 语法 |
| 点开卡片一片空白 | `path` 写错或文件没放对 | 确认 `site/tools/<id>/index.html` 存在，`path` 与目录一致 |
| 工具页样式/脚本 404 | 资源用了绝对路径或错误相对路径 | 用 `./` 相对路径；从门户主题引入是 `../../assets/theme.css` |
| `file://` 打开不正常 | 直接双击 html | 必须用 HTTP 服务访问 |
| 第三方库报错/跨域 | 用了外网 CDN 或被 CORS 限制 | 库放 `vendor/` 本地引用 |
| iframe 打不开工具 | 工具不在 `site/` 下（跨源） | 工具必须放在 `site/tools/<id>/` |
| 路径大小写不一致 404 | Linux 区分大小写 | 统一用小写文件名与路径 |
| 中文/特殊字符文件名 404 | 编码问题 | 文件名一律用英文小写 |

---

## 八、提交前自检清单

- [ ] 目录名为小写英文/短横线，入口是 `index.html`
- [ ] `app.js` 的 `TOOLS` 增加了一条，`id` 与目录名一致，JSON 逗号正确
- [ ] `path` 为 `tools/<id>/index.html`
- [ ] 资源都用相对路径，第三方库已放本地 `vendor/`
- [ ] 通过 `python3 -m http.server` 实际打开测试：首页有卡片、能打开、功能正常、无控制台报错
- [ ] 若引入 `theme.css`，`<body>` 类名正确
- [ ] 部署后（build / 挂载 / CI）刷新可见
- [ ] 提交信息清晰，如 `feat: 新增 XXX 工具`
