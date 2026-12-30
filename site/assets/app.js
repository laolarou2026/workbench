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
      id: "handwriting",
      name: "练字格纸",
      tag: "练习",
      icon: "字",
      desc: "田字格/米字格/拼音格/英语四线格，输入生字自动描红，A4 打印或导出 PNG。",
      path: "tools/handwriting/index.html"
    },
    {
      id: "math-drill",
      name: "口算题",
      tag: "练习",
      icon: "算",
      desc: "一至六年级预设一键出题，横式/竖式、进退位、小数分数，附答案页打印。",
      path: "tools/math-drill/index.html"
    },
    {
      id: "mistake-book",
      name: "错题整理",
      tag: "练习",
      icon: "错",
      desc: "框选试卷照片里的错题攒成错题本，按科目筛选，排版 A4 打印重做。",
      path: "tools/mistake-book/index.html"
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
      id: "scan-fix",
      name: "扫描矫正",
      tag: "图片",
      icon: "正",
      desc: "拍歪的作业拖四角拉正，增白去阴影或黑白扫描，多页打包 ZIP / 合成 PDF。",
      path: "tools/scan-fix/index.html"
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
      id: "pdf-toolbox",
      name: "PDF 工具箱",
      tag: "PDF",
      icon: "箱",
      desc: "合并、拆分、删页、调序、旋转 PDF，还能转图片与压缩扫描件。",
      path: "tools/pdf-toolbox/index.html"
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
      id: "img-compress",
      name: "图片压缩",
      tag: "图片",
      icon: "压",
      desc: "把作业照片批量压到指定大小（如 500KB / 2MB 以内），可打包 ZIP 下载。",
      path: "tools/img-compress/index.html"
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

  // ===== 个性化：工具排序 / 隐藏 =====
  var manageBtn = document.getElementById("manageBtn");
  var ORDER_KEY = "wb_tool_order", HIDDEN_KEY = "wb_tool_hidden";
  var order = [], hidden = [], manageMode = false;
  try { order = JSON.parse(localStorage.getItem(ORDER_KEY)) || []; } catch (e) { order = []; }
  try { hidden = JSON.parse(localStorage.getItem(HIDDEN_KEY)) || []; } catch (e) { hidden = []; }
  function saveOrder() { try { localStorage.setItem(ORDER_KEY, JSON.stringify(order)); } catch (e) { /* ignore */ } }
  function saveHidden() { try { localStorage.setItem(HIDDEN_KEY, JSON.stringify(hidden)); } catch (e) { /* ignore */ } }

  function orderedTools() {
    var map = {}; TOOLS.forEach(function (t) { map[t.id] = t; });
    var out = [];
    order.forEach(function (id) { if (map[id]) { out.push(map[id]); delete map[id]; } });
    TOOLS.forEach(function (t) { if (map[t.id]) out.push(t); });
    return out;
  }
  function matchSearch(t, q) {
    return !q || t.name.toLowerCase().indexOf(q) >= 0 || t.tag.toLowerCase().indexOf(q) >= 0 || t.desc.toLowerCase().indexOf(q) >= 0;
  }
  function toggleHidden(id) { var i = hidden.indexOf(id); if (i >= 0) hidden.splice(i, 1); else hidden.push(id); saveHidden(); render(); }
  function commitOrderFromDOM() {
    var seen = {}, next = [];
    Array.prototype.forEach.call(grid.querySelectorAll(".card"), function (c) { var id = c.getAttribute("data-id"); if (id && !seen[id]) { seen[id] = 1; next.push(id); } });
    orderedTools().forEach(function (t) { if (!seen[t.id]) { seen[t.id] = 1; next.push(t.id); } });
    order = next; saveOrder();
  }
  function nearestCard(x, y) {
    var best = null, bestD = Infinity;
    Array.prototype.forEach.call(grid.querySelectorAll(".card:not(.dragging)"), function (el) {
      var b = el.getBoundingClientRect();
      var d = Math.hypot(x - (b.left + b.width / 2), y - (b.top + b.height / 2));
      if (d < bestD) { bestD = d; best = el; }
    });
    return best;
  }

  function render() {
    grid.innerHTML = "";
    var q = (search.value || "").trim().toLowerCase();
    var list = orderedTools().filter(function (t) {
      if (!matchSearch(t, q)) return false;
      if (!manageMode && hidden.indexOf(t.id) >= 0) return false;
      return true;
    });
    empty.hidden = list.length > 0;
    list.forEach(function (tool) {
      var isHidden = hidden.indexOf(tool.id) >= 0;
      var card = document.createElement("div");
      card.className = "card" + (manageMode ? " editing" : "") + (isHidden ? " is-hidden" : "");
      card.setAttribute("data-id", tool.id);
      card.innerHTML =
        '<div class="card-head"><span class="card-icon">' + tool.icon + '</span><span class="card-tag">' + tool.tag + '</span></div>' +
        '<h2>' + tool.name + '</h2><p>' + tool.desc + '</p>';
      if (manageMode) {
        card.setAttribute("draggable", "true");
        var btn = document.createElement("button");
        btn.type = "button"; btn.className = "card-hide"; btn.textContent = isHidden ? "显示" : "隐藏";
        btn.addEventListener("click", function (ev) { ev.stopPropagation(); toggleHidden(tool.id); });
        card.appendChild(btn);
        card.addEventListener("dragstart", function (ev) { card.classList.add("dragging"); ev.dataTransfer.effectAllowed = "move"; try { ev.dataTransfer.setData("text/plain", tool.id); } catch (e) { /* ignore */ } });
        card.addEventListener("dragend", function () { card.classList.remove("dragging"); commitOrderFromDOM(); });
      } else {
        card.addEventListener("click", function () { openTool(tool.id); });
      }
      grid.appendChild(card);
    });
  }

  grid.addEventListener("dragover", function (e) {
    if (!manageMode) return;
    var dragging = grid.querySelector(".dragging"); if (!dragging) return;
    e.preventDefault();
    var target = nearestCard(e.clientX, e.clientY);
    if (!target || target === dragging) return;
    var b = target.getBoundingClientRect();
    var before = (e.clientY < b.top + b.height / 2);
    if (before) grid.insertBefore(dragging, target); else grid.insertBefore(dragging, target.nextSibling);
  });

  if (manageBtn) {
    manageBtn.addEventListener("click", function () {
      manageMode = !manageMode;
      manageBtn.textContent = manageMode ? "完成" : "管理";
      manageBtn.classList.toggle("on", manageMode);
      render();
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
    render();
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