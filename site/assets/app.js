(function () {
  "use strict";

  var TOOLS = [
    {
      id: "exam",
      name: "试卷排版",
      tag: "排版",
      icon: "卷",
      desc: "按模板快速排版试卷，统一字号、版式与题距，导出可打印文档。",
      path: "tools/exam/index.html"
    },
    {
      id: "image-cut",
      name: "图片切割",
      tag: "图片",
      icon: "图",
      desc: "批量裁切、分割图片，按指定尺寸或网格切块，一键导出。",
      path: "tools/image-cut/index.html"
    },
    {
      id: "pdf-sign",
      name: "PDF 签章",
      tag: "PDF",
      icon: "签",
      desc: "为 PDF 加盖签名或印章，支持指定位置与批量处理。",
      path: "tools/pdf-sign/index.html"
    },
    {
      id: "img2pdf",
      name: "图片转 PDF",
      tag: "PDF",
      icon: "转",
      desc: "把多张图片按顺序合成一个 PDF，每张一页，可调页面尺寸与边距。",
      path: "tools/img2pdf/index.html"
    },
    {
      id: "img-convert",
      name: "图片格式互转",
      tag: "图片",
      icon: "换",
      desc: "把图片批量转换为 PNG / JPEG / WebP，可调质量与尺寸。",
      path: "tools/img-convert/index.html"
    },
    {
      id: "id-photo",
      name: "证件照助手",
      tag: "图片",
      icon: "证",
      desc: "AI 抠人像、换底色、按一寸/二寸等规格裁切，支持 6 寸相纸排版打印。",
      path: "tools/id-photo/index.html"
    },
    {
      id: "rate-clock",
      name: "汇率·大写·时钟",
      tag: "工具",
      icon: "汇",
      desc: "金额大写（人民币/美元/欧元）、美元欧元兑人民币实时汇率、可自选城市的世界时钟。",
      path: "tools/rate-clock/index.html"
    },
    {
      id: "collage",
      name: "拼图工具",
      tag: "图片",
      icon: "拼",
      desc: "多张截图拼成一张 A4：模板顺序拼接 / 自由拖动缩放，导出 PNG/JPG/A4 PDF。",
      path: "tools/collage/index.html"
    }
  ];

  var grid = document.getElementById("grid");
  var empty = document.getElementById("empty");
  var search = document.getElementById("search");
  var overlay = document.getElementById("overlay");
  var overlayTitle = document.getElementById("overlayTitle");
  var frame = document.getElementById("frame");
  var backBtn = document.getElementById("backBtn");
  var newTab = document.getElementById("newTab");

  function findTool(id) {
    for (var i = 0; i < TOOLS.length; i++) {
      if (TOOLS[i].id === id) return TOOLS[i];
    }
    return null;
  }

  function render(list) {
    grid.innerHTML = "";
    if (!list.length) {
      empty.hidden = false;
      return;
    }
    empty.hidden = true;

    list.forEach(function (tool) {
      var card = document.createElement("button");
      card.type = "button";
      card.className = "card";
      card.setAttribute("data-id", tool.id);

      card.innerHTML =
        '<div class="card-head">' +
        '<span class="card-icon">' + tool.icon + "</span>" +
        '<span class="card-tag">' + tool.tag + "</span>" +
        "</div>" +
        "<h2>" + tool.name + "</h2>" +
        "<p>" + tool.desc + "</p>";

      card.addEventListener("click", function () {
        openTool(tool.id);
      });

      grid.appendChild(card);
    });
  }

  function openTool(id) {
    var tool = findTool(id);
    if (!tool) return;
    overlay.classList.add("active");
    overlay.setAttribute("aria-hidden", "false");
    overlayTitle.textContent = tool.name;
    frame.src = tool.path;
    newTab.href = tool.path;
    document.body.style.overflow = "hidden";
    if (location.hash !== "#" + id) {
      history.pushState(null, "", "#" + id);
    }
  }

  function closeTool() {
    overlay.classList.remove("active");
    overlay.setAttribute("aria-hidden", "true");
    frame.src = "about:blank";
    document.body.style.overflow = "";
    if (location.hash) {
      history.pushState(null, "", location.pathname + location.search);
    }
  }

  function syncFromHash() {
    var id = location.hash.replace(/^#/, "");
    if (id && findTool(id)) {
      openTool(id);
    } else {
      closeTool();
    }
  }

  search.addEventListener("input", function () {
    var q = search.value.trim().toLowerCase();
    if (!q) {
      render(TOOLS);
      return;
    }
    render(
      TOOLS.filter(function (t) {
        return (
          t.name.toLowerCase().indexOf(q) !== -1 ||
          t.tag.toLowerCase().indexOf(q) !== -1 ||
          t.desc.toLowerCase().indexOf(q) !== -1
        );
      })
    );
  });

  backBtn.addEventListener("click", function () {
    closeTool();
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && overlay.classList.contains("active")) {
      closeTool();
    }
  });

  window.addEventListener("popstate", syncFromHash);

  render(TOOLS);
  syncFromHash();
})();