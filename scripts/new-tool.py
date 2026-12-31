#!/usr/bin/env python3
"""为「文档工作台」生成一个新工具的脚手架。

用法：
  python3 scripts/new-tool.py <id> <名称> [--tag 标签] [--icon 图标字] [--desc 描述]

示例：
  python3 scripts/new-tool.py img-compress "图片压缩" --tag 图片 --icon 压 --desc "按质量与尺寸压缩图片并下载"

它会：
  1) 创建 site/tools/<id>/index.html（深色主题骨架，可直接开发）
  2) 自动在 site/assets/app.js 的 TOOLS 数组里注册这个工具
"""
import sys
import os
import re
import json
import argparse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TOOLS_DIR = os.path.join(ROOT, "site", "tools")
APP_JS = os.path.join(ROOT, "site", "assets", "app.js")

TEMPLATE = """<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{name}</title>
  <link rel="icon" href="data:," />
  <style>
    :root {{ --bg:#0f1115; --card:#1a1f2b; --line:#262d3b; --text:#e6e9f0; --dim:#8b94a7; --accent:#4f8cff; }}
    * {{ box-sizing: border-box; }}
    body {{ margin:0; min-height:100vh; background:var(--bg); color:var(--text);
      font-family:-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;
      padding:24px; display:flex; justify-content:center; }}
    .wrap {{ width:min(760px,100%); }}
    h1 {{ font-size:20px; margin:0 0 8px; }}
    p.desc {{ color:var(--dim); font-size:13.5px; margin:0 0 20px; }}
    .card {{ background:var(--card); border:1px solid var(--line); border-radius:14px; padding:20px; }}
    button {{ background:var(--accent); color:#fff; border:0; border-radius:10px;
      padding:10px 16px; font-size:14px; cursor:pointer; }}
    button:hover {{ background:#3d78e6; }}
    #out {{ margin-top:14px; color:var(--dim); font-size:13.5px; }}
  </style>
</head>
<body>
  <div class="wrap">
    <h1>{name}</h1>
    <p class="desc">{desc}</p>
    <div class="card">
      <!-- 在这里开发你的工具 UI -->
      <button id="demo">试一下</button>
      <div id="out"></div>
    </div>
  </div>
  <script>
    document.getElementById('demo').addEventListener('click', function () {{
      document.getElementById('out').textContent = '工具已跑起来，开始在这里实现你的功能吧。';
    }});
  </script>
</body>
</html>
"""


def main():
    ap = argparse.ArgumentParser(description="为文档工作台生成新工具脚手架")
    ap.add_argument("id", help="工具 id（小写字母/数字/短横线），同时作为目录名")
    ap.add_argument("name", help="工具名称")
    ap.add_argument("--tag", default="", help="卡片标签，如 图片 / PDF / 排版")
    ap.add_argument("--icon", default="", help="卡片图标（单个汉字），默认取名称首字")
    ap.add_argument("--desc", default="", help="一句话描述")
    ap.add_argument("--group", default="homework", choices=["homework", "study", "life"], help="首页分组：homework 作业文件 / study 学习练习 / life 图片与生活")
    args = ap.parse_args()

    tid = args.id.strip()
    name = args.name.strip()
    tag = args.tag.strip()
    icon = args.icon.strip() or name[:1]
    desc = args.desc.strip() or ("%s工具。" % name)

    if not re.fullmatch(r"[a-z0-9][a-z0-9-]*", tid):
        sys.exit("错误：id 只能用小写字母、数字和短横线，且以字母/数字开头（例如 pdf-merge）")

    tool_dir = os.path.join(TOOLS_DIR, tid)
    if os.path.exists(tool_dir):
        sys.exit("错误：目录已存在 site/tools/%s" % tid)
    if not os.path.isfile(APP_JS):
        sys.exit("错误：找不到 site/assets/app.js")

    os.makedirs(tool_dir)
    with open(os.path.join(tool_dir, "index.html"), "w", encoding="utf-8") as f:
        f.write(TEMPLATE.format(name=name, desc=desc))

    src = open(APP_JS, encoding="utf-8").read()
    marker = "var TOOLS = ["
    idx = src.find(marker)
    if idx == -1:
        sys.exit('错误：app.js 中找不到 "var TOOLS = ["，请手动注册。')
    insert_at = idx + len(marker)

    def js(value):
        return json.dumps(value, ensure_ascii=False)

    entry = (
        "\n    {\n"
        "      id: %s,\n"
        "      name: %s,\n"
        "      tag: %s,\n"
        "      icon: %s,\n"
        "      group: %s,\n"
        "      desc: %s,\n"
        "      path: %s\n"
        "    },"
        % (
            js(tid),
            js(name),
            js(tag),
            js(icon),
            js(args.group),
            js(desc),
            js("tools/" + tid + "/index.html"),
        )
    )
    open(APP_JS, "w", encoding="utf-8").write(src[:insert_at] + entry + src[insert_at:])

    print("已创建工具：")
    print("  目录 : site/tools/%s/" % tid)
    print("  页面 : site/tools/%s/index.html" % tid)
    print("  已注册到 site/assets/app.js 的 TOOLS 数组")
    print("")
    print("下一步：")
    print("  1) 编辑页面实现功能：site/tools/%s/index.html" % tid)
    print("  2) 本地预览：cd site && python3 -m http.server 8080")
    print("  3) 上线：docker compose up -d --build")


if __name__ == "__main__":
    main()
