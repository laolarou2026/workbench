(function () {
  "use strict";

  var GROUPS = [
    { id: "homework", name: "作业文件" },
    { id: "study", name: "学习练习" },
    { id: "life", name: "图片与生活" }
  ];

  var TOOLS = [
    {
      id: "scan-fix",
      name: "扫描矫正",
      tag: "图片",
      icon: "正",
      group: "homework",
      desc: "拍歪的作业拖四角拉正，增白去阴影或黑白扫描，多页打包 ZIP / 合成 PDF。",
      path: "tools/scan-fix/index.html"
    },
    {
      id: "collage",
      name: "图片排版打印",
      tag: "图片",
      icon: "拼",
      group: "homework",
      keywords: "拼图 图片转PDF 拼成一页 多页",
      desc: "多张截图拼成一张 A4，或每张一页合成 PDF，共用图片列表拖拽调序。",
      path: "tools/collage/index.html"
    },
    {
      id: "image-cut",
      name: "图片切割",
      tag: "图片",
      icon: "图",
      group: "homework",
      desc: "批量裁切、分割图片，按指定尺寸或网格切块，一键导出。",
      path: "tools/image-cut/index.html"
    },
    {
      id: "pdf-toolbox",
      name: "PDF 工具箱",
      tag: "PDF",
      icon: "箱",
      group: "homework",
      keywords: "签章 盖章 骑缝章 合并 拆分",
      desc: "合并、拆分、删页、调序、旋转、签章，还能转图片与压缩扫描件。",
      path: "tools/pdf-toolbox/index.html"
    },
    {
      id: "mistake-book",
      name: "错题整理",
      tag: "练习",
      icon: "错",
      group: "study",
      desc: "框选试卷照片里的错题攒成错题本，按科目筛选，排版 A4 打印重做。",
      path: "tools/mistake-book/index.html"
    },
    {
      id: "math-drill",
      name: "口算题",
      tag: "练习",
      icon: "算",
      group: "study",
      desc: "一至六年级预设一键出题，横式/竖式、进退位、小数分数，附答案页打印。",
      path: "tools/math-drill/index.html"
    },
    {
      id: "handwriting",
      name: "练字格纸",
      tag: "练习",
      icon: "字",
      group: "study",
      desc: "田字格/米字格/拼音格/英语四线格，输入生字自动描红，A4 打印或导出 PNG。",
      path: "tools/handwriting/index.html"
    },
    {
      id: "exam",
      name: "试卷排版",
      tag: "排版",
      icon: "卷",
      group: "study",
      desc: "按模板快速排版试卷，统一字号、版式与题距，导出可打印文档。",
      path: "tools/exam/index.html"
    },
    {
      id: "img-compress",
      name: "图片转换压缩",
      tag: "图片",
      icon: "压",
      group: "life",
      keywords: "格式互转 格式转换 压缩到指定大小 EXIF GPS 定位 去除",
      desc: "把图片压到指定大小、批量转换格式，或查看/去除/编辑 EXIF（含 GPS 定位）。",
      path: "tools/img-compress/index.html"
    },
    {
      id: "id-photo",
      name: "证件照助手",
      tag: "图片",
      icon: "证",
      group: "life",
      desc: "AI 抠人像、换底色、按一寸/二寸等规格裁切，支持 6 寸相纸排版打印。",
      path: "tools/id-photo/index.html"
    },
    {
      id: "rate-clock",
      name: "汇率·大写·时钟",
      tag: "工具",
      icon: "汇",
      group: "life",
      desc: "金额大写（人民币/美元/欧元）、美元欧元兑人民币实时汇率、可自选城市的世界时钟。",
      path: "tools/rate-clock/index.html"
    }
  ];

  // 合并前的旧工具 id → 合并后工具（深链别名，query 打开对应页签/模式）
  var ALIASES = {
    "pdf-sign": { id: "pdf-toolbox", query: "" },
    "img-convert": { id: "img-compress", query: "?tab=convert" },
    "img2pdf": { id: "collage", query: "?mode=pdf" }
  };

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
  function groupName(id) {
    for (var i = 0; i < GROUPS.length; i++) if (GROUPS[i].id === id) return GROUPS[i].name;
    return "";
  }

  // ===== 个性化：工具排序 / 隐藏 =====
  var manageBtn = document.getElementById("manageBtn");
  var ORDER_KEY = "wb_tool_order", HIDDEN_KEY = "wb_tool_hidden";
  var order = [], hidden = [], manageMode = false;
  try { order = JSON.parse(localStorage.getItem(ORDER_KEY)) || []; } catch (e) { order = []; }
  try { hidden = JSON.parse(localStorage.getItem(HIDDEN_KEY)) || []; } catch (e) { hidden = []; }
  if (!Array.isArray(order)) order = [];
  if (!Array.isArray(hidden)) hidden = [];
  // 旧存档迁移：旧 id 映射到合并后工具并去重。隐藏口径：旧工具或合并工具任一被隐藏过，
  // 合并卡片默认隐藏（用户可在管理模式重新显示）。
  function migrateIds(list) {
    var seen = {}, out = [];
    list.forEach(function (id) {
      var mapped = ALIASES[id] ? ALIASES[id].id : id;
      if (findTool(mapped) && !seen[mapped]) { seen[mapped] = 1; out.push(mapped); }
    });
    return out;
  }
  order = migrateIds(order);
  hidden = migrateIds(hidden);
  function saveOrder() { try { localStorage.setItem(ORDER_KEY, JSON.stringify(order)); } catch (e) { /* ignore */ } }
  function saveHidden() { try { localStorage.setItem(HIDDEN_KEY, JSON.stringify(hidden)); } catch (e) { /* ignore */ } }

  // 组内顺序：按已保存排序，未保存的按 TOOLS 默认顺序
  function orderedGroupTools(groupId) {
    var inGroup = TOOLS.filter(function (t) { return t.group === groupId; });
    var rank = {};
    order.forEach(function (id, i) { rank[id] = i; });
    return inGroup.slice().sort(function (a, b) {
      var ra = rank[a.id] != null ? rank[a.id] : 1000 + TOOLS.indexOf(a);
      var rb = rank[b.id] != null ? rank[b.id] : 1000 + TOOLS.indexOf(b);
      return ra - rb;
    });
  }
  function matchSearch(t, q) {
    if (!q) return true;
    var hay = (t.name + " " + t.tag + " " + t.desc + " " + (t.keywords || "") + " " + groupName(t.group)).toLowerCase();
    return hay.indexOf(q) >= 0;
  }
  function toggleHidden(id) { var i = hidden.indexOf(id); if (i >= 0) hidden.splice(i, 1); else hidden.push(id); saveHidden(); render(); }
  function commitOrderFromDOM() {
    var seen = {}, next = [];
    Array.prototype.forEach.call(grid.querySelectorAll(".card"), function (c) {
      var id = c.getAttribute("data-id");
      if (id && !seen[id]) { seen[id] = 1; next.push(id); }
    });
    TOOLS.forEach(function (t) { if (!seen[t.id]) { seen[t.id] = 1; next.push(t.id); } });
    order = next; saveOrder();
  }
  function nearestCard(container, x, y) {
    var best = null, bestD = Infinity;
    Array.prototype.forEach.call(container.querySelectorAll(".card:not(.dragging)"), function (el) {
      var b = el.getBoundingClientRect();
      var d = Math.hypot(x - (b.left + b.width / 2), y - (b.top + b.height / 2));
      if (d < bestD) { bestD = d; best = el; }
    });
    return best;
  }

  function render() {
    grid.innerHTML = "";
    var q = (search.value || "").trim().toLowerCase();
    var total = 0;
    GROUPS.forEach(function (g) {
      var list = orderedGroupTools(g.id).filter(function (t) {
        if (!matchSearch(t, q)) return false;
        if (!manageMode && hidden.indexOf(t.id) >= 0) return false;
        return true;
      });
      if (!list.length) return;
      total += list.length;
      var section = document.createElement("section");
      section.className = "tool-group";
      var title = document.createElement("h2");
      title.className = "group-title";
      title.textContent = g.name;
      section.appendChild(title);
      var groupGrid = document.createElement("div");
      groupGrid.className = "grid";
      groupGrid.setAttribute("data-group", g.id);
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
          card.addEventListener("dragend", function () { card.classList.remove("dragging"); commitOrderFromDOM(); render(); });
        } else {
          card.addEventListener("click", function () { openTool(tool.id); });
        }
        groupGrid.appendChild(card);
      });
      section.appendChild(groupGrid);
      grid.appendChild(section);
    });
    empty.hidden = total > 0;
  }

  // 拖动排序只在组内生效：拖到其他组区域不移动卡片，松手后按 DOM 顺序保存并重渲染恢复。
  grid.addEventListener("dragover", function (e) {
    if (!manageMode) return;
    var dragging = grid.querySelector(".dragging"); if (!dragging) return;
    var groupGrid = dragging.parentNode;
    var rect = groupGrid.getBoundingClientRect();
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) return;
    e.preventDefault();
    var target = nearestCard(groupGrid, e.clientX, e.clientY);
    if (!target || target === dragging) return;
    var b = target.getBoundingClientRect();
    var before = (e.clientY < b.top + b.height / 2) ||
      (e.clientY <= b.bottom && e.clientX < b.left + b.width / 2);
    if (before) groupGrid.insertBefore(dragging, target);
    else groupGrid.insertBefore(dragging, target.nextSibling);
  });

  if (manageBtn) {
    manageBtn.addEventListener("click", function () {
      manageMode = !manageMode;
      manageBtn.textContent = manageMode ? "完成" : "管理";
      manageBtn.classList.toggle("on", manageMode);
      render();
    });
  }

  function openTool(id, query) {
    var tool = findTool(id);
    if (!tool) return;
    overlay.classList.add("active");
    overlay.setAttribute("aria-hidden", "false");
    overlayTitle.textContent = tool.name;
    frame.src = tool.path + (query || "");
    newTab.href = tool.path + (query || "");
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
    } else if (id && ALIASES[id]) {
      openTool(ALIASES[id].id, ALIASES[id].query);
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

  render();
  syncFromHash();
})();
