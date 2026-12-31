/* 文档工作台共用工具：粘贴文件、ZIP 打包、下载、拖拽调序。
   各工具页通过 ../../assets/common.js 引入，使用 window.WBCommon。 */
(function () {
  "use strict";

  // ---- 下载 ----
  function downloadBlob(blob, name) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }

  // ---- ZIP（store 模式，无压缩）----
  var crcTable = null;
  function crc32(data) {
    if (!crcTable) {
      crcTable = new Uint32Array(256);
      for (var i = 0; i < 256; i++) {
        var c = i;
        for (var k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        crcTable[i] = c >>> 0;
      }
    }
    var crc = 0xffffffff;
    for (var j = 0; j < data.length; j++) crc = crcTable[(crc ^ data[j]) & 0xff] ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
  }
  // entries: [{name, data:Uint8Array}] → Blob
  function buildZip(entries) {
    var now = new Date();
    var dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
    var dosDate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
    var chunks = [], central = [], offset = 0, enc = new TextEncoder();
    entries.forEach(function (e) {
      var name = enc.encode(e.name), crc = crc32(e.data), size = e.data.length;
      var lh = new Uint8Array(30 + name.length), lv = new DataView(lh.buffer);
      lv.setUint32(0, 0x04034b50, true); lv.setUint16(4, 20, true); lv.setUint16(6, 0x0800, true);
      lv.setUint16(8, 0, true); lv.setUint16(10, dosTime, true); lv.setUint16(12, dosDate, true);
      lv.setUint32(14, crc, true); lv.setUint32(18, size, true); lv.setUint32(22, size, true);
      lv.setUint16(26, name.length, true); lv.setUint16(28, 0, true);
      lh.set(name, 30);
      var ch = new Uint8Array(46 + name.length), cv = new DataView(ch.buffer);
      cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true); cv.setUint16(10, 0, true);
      cv.setUint16(12, dosTime, true); cv.setUint16(14, dosDate, true);
      cv.setUint32(16, crc, true); cv.setUint32(20, size, true); cv.setUint32(24, size, true);
      cv.setUint16(28, name.length, true); cv.setUint32(42, offset, true);
      ch.set(name, 46);
      chunks.push(lh, e.data); central.push(ch); offset += lh.length + size;
    });
    var centralSize = central.reduce(function (s, c) { return s + c.length; }, 0);
    var eocd = new Uint8Array(22), ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(8, entries.length, true); ev.setUint16(10, entries.length, true);
    ev.setUint32(12, centralSize, true); ev.setUint32(16, offset, true);
    return new Blob(chunks.concat(central, [eocd]), { type: "application/zip" });
  }

  // ---- Ctrl+V / Cmd+V 粘贴文件 ----
  function isEditableTarget(t) {
    return !!(t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName || "")));
  }
  // kind: "image" 或 "pdf"。返回过滤并改名后的 File 数组（无匹配返回 []）。
  function pastedFiles(e, kind) {
    var cd = e.clipboardData; if (!cd) return [];
    var raw = [];
    if (cd.files && cd.files.length) raw = Array.prototype.slice.call(cd.files);
    else if (cd.items) {
      for (var i = 0; i < cd.items.length; i++) {
        if (cd.items[i].kind === "file") { var f = cd.items[i].getAsFile(); if (f) raw.push(f); }
      }
    }
    var matched = raw.filter(function (f) {
      if (kind === "pdf") return f.type === "application/pdf" || /\.pdf$/i.test(f.name || "");
      return /^image\//.test(f.type || "");
    });
    if (!matched.length) return [];
    var d = new Date(), pad = function (n) { return (n < 10 ? "0" : "") + n; };
    var stamp = d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + "_" + pad(d.getHours()) + pad(d.getMinutes()) + pad(d.getSeconds());
    var exts = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/gif": "gif", "image/bmp": "bmp", "image/avif": "avif", "image/svg+xml": "svg" };
    var label = kind === "pdf" ? "粘贴文件" : "粘贴图片";
    return matched.map(function (f, idx) {
      if (f.name && !/^image\.[a-z0-9]+$/i.test(f.name)) return f;
      var ext = kind === "pdf" ? "pdf" : (exts[f.type] || "png");
      var name = label + "_" + stamp + (matched.length > 1 ? "_" + (idx + 1) : "") + "." + ext;
      try { return new File([f], name, { type: f.type, lastModified: Date.now() }); } catch (err) { return f; }
    });
  }
  // 注册粘贴监听：handler(files)；isBusy 可选函数，返回 true 时不拦截。
  function onPaste(kind, handler, isBusy) {
    document.addEventListener("paste", function (e) {
      if ((isBusy && isBusy()) || isEditableTarget(e.target)) return;
      var files = pastedFiles(e, kind);
      if (!files.length) return;
      e.preventDefault();
      handler(files);
    });
  }

  // ---- 列表拖拽调序 ----
  // 卡片需带 draggable=true、data-idx=原下标，拖动时加 .dragging 类（由调用方在 dragstart/dragend 处理，
  // 或用 bindDragCard）。drop 后回调 onReorder(domIds)，domIds 为新顺序的原下标数组。
  function getDragAfter(container, itemSelector, x, y, dragging) {
    var els = Array.prototype.slice.call(container.querySelectorAll(itemSelector + ":not(.dragging)"));
    var best = null, bestD = Infinity, bestRect = null;
    els.forEach(function (el) {
      var b = el.getBoundingClientRect();
      var d = Math.hypot(x - (b.left + b.width / 2), y - (b.top + b.height / 2));
      if (d < bestD) { bestD = d; best = el; bestRect = b; }
    });
    if (!best) return null;
    var before = y < bestRect.top ? true
      : y > bestRect.bottom ? false
      : x <= bestRect.left + bestRect.width / 2;
    if (before) return best;
    var nxt = best.nextElementSibling;
    while (nxt && nxt === dragging) nxt = nxt.nextElementSibling;
    return nxt;
  }
  function bindDragSort(container, itemSelector, onReorder) {
    container.addEventListener("dragover", function (e) {
      var dragging = container.querySelector(".dragging");
      if (!dragging) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
      var after = getDragAfter(container, itemSelector, e.clientX, e.clientY, dragging);
      if (after == null) container.appendChild(dragging);
      else if (after !== dragging) container.insertBefore(dragging, after);
    });
    container.addEventListener("drop", function (e) {
      if (!container.querySelector(".dragging")) return;
      e.preventDefault();
      var domIds = Array.prototype.map.call(container.querySelectorAll(itemSelector), function (c) {
        return parseInt(c.dataset.idx, 10);
      });
      onReorder(domIds);
    });
  }
  // 给单张卡片绑定 dragstart/dragend；isBusy 可选；onDragEnd 可选（恢复显示等）。
  function bindDragCard(card, idx, isBusy, onDragEnd) {
    card.addEventListener("dragstart", function (e) {
      if (isBusy && isBusy()) { e.preventDefault(); return; }
      card.classList.add("dragging");
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = "move";
        try { e.dataTransfer.setData("text/plain", String(idx)); } catch (err) { void err; }
      }
    });
    card.addEventListener("dragend", function () {
      card.classList.remove("dragging");
      if (onDragEnd) onDragEnd();
    });
  }

  window.WBCommon = {
    downloadBlob: downloadBlob,
    crc32: crc32,
    buildZip: buildZip,
    isEditableTarget: isEditableTarget,
    pastedFiles: pastedFiles,
    onPaste: onPaste,
    getDragAfter: getDragAfter,
    bindDragSort: bindDragSort,
    bindDragCard: bindDragCard
  };
})();
