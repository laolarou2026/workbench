# 文档工作台

把「试卷排版」「图片切割」「PDF 签章」三个网页工具聚合到一个统一入口，运行在 NAS 上，局域网或外网用浏览器访问。

## 目录结构

```
.
├── Dockerfile                # 把站点直接打进镜像（推荐部署方式）
├── docker-compose.yml        # 部署入口
├── nginx/default.conf        # Nginx 站点配置
└── site/                     # 站点根目录
    ├── index.html            # 工作台首页（工具卡片 + 内嵌打开）
    ├── assets/
    │   ├── app.js            # 工具注册、搜索、内嵌路由
    │   ├── style.css         # 首页样式
    │   └── theme.css         # 三个工具共用的深色主题
    └── tools/
        ├── exam/             # 试卷排版（已接入，单文件 index.html）
        ├── image-cut/        # 图片切割（已接入，单文件 index.html）
        └── pdf-sign/         # PDF 签章（已接入，含 css/js/vendor）
```

## 三个工具已接入并验证

三个工具均通过浏览器冒烟测试，视觉已统一为深色主题（试卷白纸、PDF 预览白页保持不变）。三者都是**纯浏览器端处理**，文件不会上传到服务器：

- 试卷排版 → `site/tools/exam/index.html`（单文件，内联 CSS/JS）
- 图片切割 → `site/tools/image-cut/index.html`（单文件，内联 CSS/JS）
- PDF 签章 → `site/tools/pdf-sign/`（index.html + css/js + 自带 pdf.js / pdf-lib 本地库，无需联网）

> 三个工具与门户同源，首页「内嵌打开」可全屏显示，不会触发 X-Frame-Options 限制。
> 替换或升级某个工具时，覆盖对应目录文件、保持入口为 `index.html` 即可；PDF 工具的资源引用为 `./css`、`./js`、`./vendor` 相对路径，整目录拷贝即可。

## 本地预览（不装 Docker 也行）

```bash
cd site && python3 -m http.server 8080
```

浏览器打开 `http://localhost:8080`。


## 在飞牛 NAS 上部署（推荐：镜像内置）

飞牛 OS 基于 Debian，自带 Docker 与 Compose。

1. 把整个项目目录上传到 NAS，例如 `/vol1/1000/doc-workbench`（飞牛「文件」应用上传，或 `scp`）。
2. SSH 登录 NAS，进入该目录；若要对外用 12315，先把 `docker-compose.yml` 的 `ports` 改成 `- "12315:80"`：

   ```bash
   cd /vol1/1000/doc-workbench
   docker compose up -d --build
   ```

3. 浏览器访问：`http://<NAS局域网IP>:12315`。

> **为什么用 `--build`**：`Dockerfile` 会把 `site/` 和 `nginx/default.conf` 直接复制进镜像，不再依赖宿主机相对挂载路径。这样在 NAS / 图形界面里不会出现「挂了个空目录 → 403」的问题，同时在构建时自动 `chmod`，避免权限 403。
>
> 用飞牛「Docker」图形界面：新建 Compose 项目，**项目目录选到含 `Dockerfile` 和 `docker-compose.yml` 的这一层**（即解压后的根目录），再启动即可。

**更新工具内容后**：重新构建并重启

```bash
docker compose up -d --build
```

## 403 Forbidden 排查

`403 Forbidden` 表示 Nginx 起来了，但站点目录里没有可读的 `index.html`，几乎都是「挂载路径不对（空目录）」或「权限不够」。按顺序排查：

```bash
# 1. 容器里到底有没有站点文件（应看到 index.html、assets、tools）
docker exec doc-workbench ls -la /usr/share/nginx/html

# 2. 看容器日志
docker logs --tail 50 doc-workbench

# 3. 确认端口映射（应显示 0.0.0.0:12315->80/tcp）
docker compose ps
```

- 若第 1 步目录为空，说明挂载/构建路径不对：用本 README 的镜像内置版重新 `docker compose up -d --build` 即可根除。
- 若仍使用旧版「相对挂载」方式，必须**在含 `docker-compose.yml` 的目录里**执行 `docker compose`，否则 `./site` 会指到别处；也可改用绝对路径挂载。
- 若是权限问题（挂载版）：`chmod -R a+rX ./site` 后 `docker compose restart`。镜像内置版已在 Dockerfile 里 `chmod -R a+rX`，无需处理。

## 外网访问（两种常见方案）

你既需要局域网、也需要出门能用。下面示例把应用端口记为 `12315`，按你实际映射替换。

### 方案 A：有公网 IP —— DDNS + 端口转发 + HTTPS

1. 在飞牛「远程访问 / 网络」里开启 DDNS，或使用飞牛自带的域名服务。
2. 路由器上把外网端口转发到 NAS 的 `12315`（建议只转发 HTTPS 端口，见下）。
3. 用飞牛自带的证书申请（支持阿里云/腾讯云 DNS）或反向代理（如 Nginx Proxy Manager / Lucky）配置 HTTPS，把 `https://你的域名` 反代到 `http://NAS_IP:12315`。

### 方案 B：无公网 IP —— Cloudflare Tunnel（免费、免端口、自动 HTTPS，推荐）

1. 域名托管到 Cloudflare。
2. 在 NAS 上用 Docker 跑 `cloudflared`，创建 Tunnel 指向 `http://NAS_IP:12315`（或与本项目同网络时用 `http://doc-workbench:80`）。
3. Cloudflare 自动签发证书，分配 `https://doc.你的域名`。
4. 配合 Cloudflare Access 加一道登录校验，公网暴露更安全。

> 纯静态站点本身没有后端，被访问的风险较低；但涉及上传身份证/公章类敏感文件时，务必在入口加鉴权（Cloudflare Access、飞牛应用访问控制，或后续加一个带密码的 Nginx）。

## 安全与后续

- 三个工具**均为纯浏览器端处理**（Canvas / pdf-lib），文件不会上传到 NAS，隐私最好，NAS 只做静态托管，性能压力极小。
- 若某个工具以后需要后端（如大 PDF 合并、服务端盖章），再单独加一个后端容器，并在 `nginx/default.conf` 里加 `location /api/` 反代；对外网务必加账号鉴权。
- 主题色集中在 `site/assets/theme.css`，改一处即三个工具同步生效。

## 上传到自己的 GitHub 仓库

> `.gitignore` 已忽略 `doc-workbench.zip`（构建产物，不入库）。

首次上传：

```bash
git init
git add .
git commit -m "init: 文档工作台"
git branch -M main
git remote add origin https://github.com/你的用户名/仓库名.git
git push -u origin main
```

后续更新：

```bash
git add .
git commit -m "update: 说明改了什么"
git push
```

> GitHub 已不支持用账号密码推送。HTTPS 方式需在 GitHub「Settings → Developer settings → Personal access tokens」生成 Token，推送时用它当密码；或配置 SSH Key 后用 `git@github.com:用户名/仓库名.git`。