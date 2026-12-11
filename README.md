# 文档工作台 · Doc Workbench

把「试卷排版」「图片切割」「PDF 签章」三个纯前端工具聚合到一个统一入口的轻量工作台。零后端依赖、静态托管即可运行，支持 Docker 一键部署与 GitHub Actions 自动构建镜像。

[![Docker](https://img.shields.io/badge/Docker-Ready-2496ED?logo=docker&logoColor=white)](https://github.com/laolarou2026/workbench/pkgs/container/workbench)
![Backend](https://img.shields.io/badge/Backend-None-success)
![License](https://img.shields.io/badge/License-MIT-blue)
[![Live Demo](https://img.shields.io/badge/GitHub%20Pages-Live%20Demo-2ea44f?logo=github&logoColor=white)](https://laolarou2026.github.io/workbench/)

---

## 简介

Doc Workbench 是一个「一个门户 + 多个小工具」的静态 Web 应用。首页以卡片形式列出所有工具，点击即可全屏内嵌使用，返回即回到工作台；全部工具共用同一套深色主题。所有处理都在浏览器本地完成，**文件不会上传到服务器**，NAS 只负责托管静态页面，隐私好、开销小。
做这个东西的初衷是苦于因为给孩子的微信图片作业转换格式、切割图片而每天到处找在线工具，每个需求痛点都要不同的工具，来回切换，甚至有的时候遇到网站404就开始抓瞎，用PS慢慢手搓，用AI还特别慢。所以萌生了自己用AI做一个工具集合的想法。后面有好的工具我也会尽量加进来，但是不保证百分百好用，只能说是凑合吧大家。

## 功能特性

- **一体化门户**：卡片式工具入口、关键词搜索、全屏内嵌打开、ESC/返回键回到主页、URL 深链（`#工具id`）。
- **三大内置工具**：试卷排版、图片切割、PDF 签章（见下表）。
- **统一深色主题**：所有工具共享 `site/assets/theme.css`，改一处即全局生效。
- **纯前端 · 隐私安全**：Canvas / pdf.js / pdf-lib 均在本地处理，文件不出浏览器。
- **响应式布局**：桌面、平板、手机自适应。
- **零后端 · 极简部署**：任意静态服务器 / Nginx / Docker 均可运行。
- **自动化 CI/CD**：推代码即自动构建并推送镜像到 GitHub Container Registry（GHCR）。

## 内置工具

| 工具 | 说明 | 入口 |
| --- | --- | --- |
| 试卷排版 | 按模板排版 A4 试卷，调整字号、行距、题距，导出可打印文档 | `site/tools/exam/` |
| 图片切割 | 批量裁切、按尺寸或网格分割图片，一键导出 | `site/tools/image-cut/` |
| PDF 签章 | 为 PDF 加盖签名/印章，可调位置、大小，支持批量 | `site/tools/pdf-sign/` |

## 技术栈

- **前端**：原生 HTML / CSS / JavaScript（无框架、无构建步骤）
- **PDF**：内置 `pdf.js`（渲染预览）与 `pdf-lib`（写入签章），随项目本地打包，离线可用
- **托管**：Nginx（静态资源、gzip、缓存）
- **部署**：Docker / Docker Compose
- **CI**：GitHub Actions → GHCR（`ghcr.io`）

## 项目结构

```
.
├── Dockerfile                     # 构建镜像（站点与配置打包进镜像）
├── docker-compose.yml             # 一键部署
├── nginx/
│   └── default.conf               # Nginx 站点配置（gzip / 缓存 / 大文件上限）
├── site/                          # 站点根目录（静态资源）
│   ├── index.html                 # 工作台首页
│   └── assets/
│       ├── app.js                 # 工具注册表、搜索、内嵌路由
│       ├── style.css              # 首页样式
│       └── theme.css              # 三个工具共用的深色主题
│   └── tools/
│       ├── exam/                  # 试卷排版
│       ├── image-cut/             # 图片切割
│       └── pdf-sign/              # PDF 签章（含 css/js/vendor）
├── .github/workflows/
│   └── docker-publish.yml         # 自动构建并推送镜像
├── scripts/
│   └── new-tool.py                # 新增工具脚手架（一键生成+自动注册）
├── docs/
│   └── ADDING_TOOLS.md            # 新增工具完整教程
├── .gitignore
└── README.md
```

## 快速开始

### 方式一：Docker Compose（推荐）

```bash
git clone https://github.com/你的用户名/你的仓库名.git
cd 你的仓库名

# 如需要，先改 docker-compose.yml 里的端口映射（默认 8080:80）
docker compose up -d --build

# 浏览器访问
# http://<主机IP>:8080
```

更新代码后重新构建即可：`docker compose up -d --build`。

### 方式二：使用预构建镜像（GHCR）

无需本地构建，直接拉取 CI 产出的镜像：

```bash
docker pull ghcr.io/你的用户名/你的仓库名:latest

docker run -d --name doc-workbench \
  -p 8080:80 --restart unless-stopped \
  ghcr.io/你的用户名/你的仓库名:latest
```

或在 `docker-compose.yml` 中直接用镜像：

```yaml
services:
  doc-workbench:
    image: ghcr.io/你的用户名/你的仓库名:latest
    ports:
      - "8080:80"
    restart: unless-stopped
```

> 若镜像包为私有，需先 `docker login ghcr.io -u 你的用户名`（密码用 Personal Access Token）；公开分享时可在该 Package 的 Settings 里把可见性设为 Public。

### 方式三：本地静态托管

不需要 Docker，任意静态服务器即可：

```bash
# 方式 A：Python 内置服务器
cd site && python3 -m http.server 8080

# 方式 B：用 Nginx 将 root 指向 site 目录
#   root /path/to/site;  index index.html;
```

浏览器打开 `http://localhost:8080`。

## 配置说明

| 配置项 | 位置 | 说明 |
| --- | --- | --- |
| 端口映射 | `docker-compose.yml` → `ports` | 左侧为对外端口，如 `"12315:80"` |
| Gzip / 缓存 / 上传上限 | `nginx/default.conf` | 默认开启 gzip、静态缓存，`client_max_body_size 100m` |
| 主题配色 | `site/assets/theme.css` | 改 CSS 变量即可整体换肤 |
| 工具清单 | `site/assets/app.js` → `TOOLS` | 首页卡片与搜索数据源 |

## 自动构建镜像（GitHub Actions → GHCR）

仓库已内置 `.github/workflows/docker-publish.yml`：

- **触发**：推送到任意分支、打 `v*` 标签、或在 Actions 页手动 Run。
- **动作**：检出代码 → 构建根目录 `Dockerfile` → 推送到 `ghcr.io/<用户名>/<仓库名>`。
- **标签**：分支名、语义化版本（`v1.2.3` → `1.2.3`、`1.2`）、默认分支的 `latest`。

> 首次使用请在仓库设置中确认 Actions 已启用；镜像 Package 默认私有，如需公开拉取请到 Package 设置改为 Public。仓库建议使用**英文小写**名（GHCR 要求镜像名全小写）。

## 部署到 GitHub Pages（在线演示）

仓库内置 `.github/workflows/pages.yml`，会把 `site/` 目录发布为静态站点（仅托管静态资源，**不含登录鉴权**）。

启用步骤：

1. 仓库 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**；
2. push 到 `main`（或手动在 Actions 里运行 **Deploy to GitHub Pages**）；
3. 访问地址（项目仓库为子路径）：

   　　`https://<用户名>.github.io/<仓库名>/`

在仓库首页加链接：

- **仓库主页右侧 → About 旁的齿轮 → 勾选 Use your GitHub Pages website**，或手动在 **Website** 填上面的地址（首页简介处会显示可点链接）；
- **README 顶部**已放一个「Live Demo」徽章，把其中的 `<用户名>/<仓库名>` 换成你的即可。

> 注意：GitHub Pages 只能托管静态页面、**不支持 Nginx Basic Auth**，因此 Pages 版本是**免登录公开**的。需要密码/外网鉴权请继续用 NAS + Docker 部署；或在 Pages 前套 Cloudflare Access。

## 扩展开发

### 新增一个工具

1. 新建目录并放入页面，例如 `site/tools/pdf-merge/index.html`；
2. 在 `site/assets/app.js` 的 `TOOLS` 数组追加一项：

```js
{
  id: "pdf-merge",
  name: "PDF 合并",
  tag: "PDF",
  icon: "合",                       // 卡片图标：单个汉字
  desc: "把多个 PDF 合并成一个文件。",
  path: "tools/pdf-merge/index.html"
}
```

保存后首页自动出现新卡片，搜索也会匹配它。工具内部的第三方库请放到自身目录、用相对路径引用（不依赖外网 CDN）。

> 完整图文教程（含可运行示例、多文件/第三方库做法、排错与自检清单）见 [`docs/ADDING_TOOLS.md`](docs/ADDING_TOOLS.md)。

### 修改主题 / 换肤

所有颜色集中在 `site/assets/theme.css` 的 CSS 变量里，改一处三个工具同步生效。

### 增加访问控制（可选）

默认无登录。如需给公网访问加一层保护，可用 Nginx Basic Auth：

```nginx
# nginx/default.conf 的 server 段内
auth_basic "Doc Workbench";
auth_basic_user_file /etc/nginx/.htpasswd;
```

生成密码文件：`openssl passwd -apr1 '你的密码' > .htpasswd`，并在 `Dockerfile` 中 `COPY` 该文件；然后 `docker compose up -d --build`。

> Basic Auth 凭据经 HTTP 明文传输，公网使用时请务必配合 HTTPS（Cloudflare Tunnel / 反向代理证书），否则建议改用 VPN 访问。

### 接入自定义后端（可选）

若以后需要服务端处理（如大文件合并、服务端盖章），可另起一个后端容器，在 `nginx/default.conf` 增加 `location /api/` 反向代理；对外网务必加鉴权。

## 常见问题

- **访问返回 403**：Nginx 起来了但读不到 `index.html`，多为挂载目录为空或权限不足。用本题提供的 `Dockerfile`（把站点打进镜像）可避免空目录问题；权限问题可对宿主机站点目录执行 `chmod -R a+rX`。
- **拉取 GHCR 镜像报 denied**：包仍是私有，去 Package 设置改为 Public，或先 `docker login ghcr.io`。
- **CI 报 Node 20 弃用警告**：仅为警告，不影响构建；升级到 `actions/checkout@v5` 与 `docker/*-action` 新版即可消除。
- **CI 报 `mismatched algorithm: client SHA1; server sha256`**：仓库是 SHA-256 对象格式，Actions 暂不支持，请改用 SHA-1 格式仓库。

## 隐私与安全

所有工具均为**纯浏览器端处理**，输入的文件不会离开你的设备、不会上传到服务器；服务器仅托管静态页面，无数据库、无日志留存业务数据。请自行做好访问控制与传输加密。

## 许可证

MIT License（如需，可在仓库中添加 `LICENSE` 文件）。
