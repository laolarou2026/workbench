(function () {
  "use strict";

  const MM_PER_PT = 25.4 / 72;      // 1pt = 25.4/72 mm
  const PT_PER_MM = 72 / 25.4;      // 1mm = 72/25.4 pt

  const state = {
    mode: "riding",
    pdfDoc: null,
    pdfBytes: null,
    numPages: 0,
    currentPage: 1,
    sealImg: null,       // HTMLImageElement
    sealPngBytes: null,  // Uint8Array（统一转 PNG，保留透明）
    sealAspect: 1,       // 高 / 宽
    sealLoaded: false,
    pxPerMm: 1,
    scaleCss: 1,         // CSS px / pt
    pageW: 0,            // pt
    pageH: 0,            // pt
    renderTask: null,
    params: {
      sealWidthMm: 40,
      opacity: 0.9,
      rotation: 0,
      binding: "right",
      vert: "center",
      vertOffsetMm: 0,
      rideOffsetMm: 0,
      posX: 0.8,
      posY: 0.82,
      allPages: true,
      startPage: 1,
      endPage: 1
    }
  };

  const $ = (id) => document.getElementById(id);

  const el = {
    pdfInput: $("pdfInput"),
    pdfDrop: $("pdfDrop"),
    pdfInfo: $("pdfInfo"),
    sealInput: $("sealInput"),
    sealDrop: $("sealDrop"),
    sealInfo: $("sealInfo"),
    sealThumb: $("sealThumb"),
    sealThumbPlaceholder: $("sealThumbPlaceholder"),
    sealPreviewImg: $("sealPreviewImg"),
    modeTabs: document.querySelectorAll(".mode-tab"),
    ridingParams: $("ridingParams"),
    stampParams: $("stampParams"),
    posGrid: $("posGrid"),
    sealWidth: $("sealWidth"),
    sealWidthVal: $("sealWidthVal"),
    opacity: $("opacity"),
    opacityVal: $("opacityVal"),
    rotation: $("rotation"),
    rotationVal: $("rotationVal"),
    vertOffset: $("vertOffset"),
    vertOffsetVal: $("vertOffsetVal"),
    rideOffset: $("rideOffset"),
    rideOffsetVal: $("rideOffsetVal"),
    allPages: $("allPages"),
    rangeWrap: $("rangeWrap"),
    startPage: $("startPage"),
    endPage: $("endPage"),
    rangeHint: $("rangeHint"),
    generateBtn: $("generateBtn"),
    statusMsg: $("statusMsg"),
    stage: $("stage"),
    canvas: $("pdfCanvas"),
    sealEl: $("sealEl"),
    sealImgEl: $("sealImgEl"),
    previewWrap: $("previewWrap"),
    emptyState: $("emptyState"),
    stageLoading: $("stageLoading"),
    pageLabel: $("pageLabel"),
    prevPage: $("prevPage"),
    nextPage: $("nextPage"),
    modeChip: $("modeChip")
  };

  // ---------------- 工具函数 ----------------
  function setStatus(msg, type) {
    el.statusMsg.textContent = msg || "";
    el.statusMsg.className = "status" + (type ? " " + type : "");
  }

  function clamp(v, min, max) { return Math.min(max, Math.max(min, v)); }

  function readFileAsArrayBuffer(file) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(new Uint8Array(r.result));
      r.onerror = () => reject(r.error);
      r.readAsArrayBuffer(file);
    });
  }

  function readImage(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error("图片读取失败"));
        img.src = reader.result;
      };
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });
  }

  // 把印章图片统一绘制到 canvas 再导出 PNG，保证透明通道并支持任意图片格式
  function imageToPngBytes(img) {
    return new Promise((resolve, reject) => {
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth || img.width;
      canvas.height = img.naturalHeight || img.height;
      const ctx = canvas.getContext("2d");
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
      canvas.toBlob((blob) => {
        if (!blob) { reject(new Error("印章转换失败")); return; }
        blob.arrayBuffer().then((buf) => resolve(new Uint8Array(buf))).catch(reject);
      }, "image/png");
    });
  }

  function getRange() {
    if (!state.numPages) return { start: 1, end: 0, count: 0 };
    if (state.params.allPages) return { start: 1, end: state.numPages, count: state.numPages };
    const start = clamp(state.params.startPage, 1, state.numPages);
    const end = clamp(state.params.endPage, 1, state.numPages);
    const s = Math.min(start, end);
    const e = Math.max(start, end);
    return { start: s, end: e, count: e - s + 1 };
  }

  // ---------------- 文件读取 ----------------
  function bindDropzone(zone, input, onFile) {
    zone.addEventListener("click", () => input.click());
    zone.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); input.click(); }
    });
    input.addEventListener("change", () => {
      if (input.files && input.files[0]) onFile(input.files[0]);
    });
    ["dragenter", "dragover"].forEach((evt) =>
      zone.addEventListener(evt, (e) => { e.preventDefault(); zone.classList.add("dragover"); })
    );
    ["dragleave", "dragend"].forEach((evt) =>
      zone.addEventListener(evt, () => zone.classList.remove("dragover"))
    );
    zone.addEventListener("drop", (e) => {
      e.preventDefault();
      zone.classList.remove("dragover");
      const f = e.dataTransfer.files && e.dataTransfer.files[0];
      if (f) onFile(f);
    });
  }

  async function handlePdf(file) {
    if (!file) return;
    if (!/pdf$/i.test(file.name) && file.type !== "application/pdf") {
      setStatus("请选择 PDF 文件", "error");
      return;
    }
    setStatus("正在读取 PDF…");
    try {
      const bytes = await readFileAsArrayBuffer(file);
      const doc = await pdfjsLib.getDocument({ data: bytes.slice(0) }).promise;
      state.pdfDoc = doc;
      state.pdfBytes = bytes;
      state.numPages = doc.numPages;
      state.currentPage = 1;

      el.pdfInfo.hidden = false;
      el.pdfInfo.textContent = file.name + " · " + doc.numPages + " 页";
      el.pdfInfo.title = file.name;

      el.allPages.checked = true;
      state.params.allPages = true;
      el.startPage.value = 1;
      el.endPage.value = doc.numPages;
      state.params.startPage = 1;
      state.params.endPage = doc.numPages;
      el.startPage.max = doc.numPages;
      el.endPage.max = doc.numPages;
      updateRangeHint();

      el.emptyState.hidden = true;
      el.stage.hidden = false;
      el.pageLabel.textContent = "1 / " + doc.numPages;
      el.prevPage.disabled = true;
      el.nextPage.disabled = doc.numPages <= 1;

      await renderPage(1);
      updateGenerateState();

      try {
        const firstPage = await doc.getPage(1);
        if (firstPage.rotate % 360 !== 0) {
          setStatus("检测到页面带有旋转，盖章位置或方向可能偏移，建议先统一页面方向。", "error");
        } else {
          setStatus("PDF 已加载，共 " + doc.numPages + " 页", "ok");
        }
      } catch (e) {
        setStatus("PDF 已加载，共 " + doc.numPages + " 页", "ok");
      }
    } catch (err) {
      console.error(err);
      setStatus("PDF 读取失败：" + (err && err.message ? err.message : "未知错误") + "。若为加密 PDF 请先解除密码。", "error");
    }
  }

  async function handleSeal(file) {
    if (!file) return;
    if (!/^image\//.test(file.type)) {
      setStatus("请选择图片文件", "error");
      return;
    }
    setStatus("正在读取印章…");
    try {
      const img = await readImage(file);
      state.sealImg = img;
      state.sealAspect = (img.naturalHeight || img.height) / (img.naturalWidth || img.width);
      state.sealPngBytes = await imageToPngBytes(img);
      state.sealLoaded = true;

      el.sealThumb.hidden = false;
      el.sealThumbPlaceholder.hidden = true;
      el.sealPreviewImg.src = img.src;
      el.sealInfo.hidden = false;
      el.sealInfo.textContent = file.name;
      el.sealInfo.title = file.name;

      updateOverlay();
      updateGenerateState();
      setStatus("印章已加载", "ok");
    } catch (err) {
      console.error(err);
      setStatus("印章读取失败：" + (err && err.message ? err.message : "未知错误"), "error");
    }
  }

  bindDropzone(el.pdfDrop, el.pdfInput, handlePdf);
  bindDropzone(el.sealDrop, el.sealInput, handleSeal);

  // ---------------- 预览渲染 ----------------
  async function renderPage(pageNum) {
    if (!state.pdfDoc) return;
    pageNum = clamp(pageNum, 1, state.numPages);
    state.currentPage = pageNum;

    if (el.stageLoading) el.stageLoading.hidden = false;

    try {
      const page = await state.pdfDoc.getPage(pageNum);
      const vp1 = page.getViewport({ scale: 1 });
      state.pageW = vp1.width;
      state.pageH = vp1.height;

      const wrapW = el.previewWrap.clientWidth - 44; // 左右 padding 22px
      const maxW = Math.max(240, Math.min(wrapW, 900));
      const scale = maxW / vp1.width;              // CSS px / pt
      state.scaleCss = scale;
      state.pxPerMm = scale * PT_PER_MM;

      const dpr = window.devicePixelRatio || 1;
      const vp = page.getViewport({ scale: scale * dpr });
      const canvas = el.canvas;
      const ctx = canvas.getContext("2d");
      canvas.width = Math.round(vp.width);
      canvas.height = Math.round(vp.height);
      canvas.style.width = (vp1.width * scale) + "px";
      canvas.style.height = (vp1.height * scale) + "px";

      if (state.renderTask) {
        try { state.renderTask.cancel(); } catch (e) { /* ignore */ }
      }
      const task = page.render({ canvasContext: ctx, viewport: vp });
      state.renderTask = task;
      await task.promise;
      state.renderTask = null;

      el.stage.style.width = (vp1.width * scale) + "px";
      el.stage.style.height = (vp1.height * scale) + "px";

      el.pageLabel.textContent = pageNum + " / " + state.numPages;
      el.prevPage.disabled = pageNum <= 1;
      el.nextPage.disabled = pageNum >= state.numPages;

      updateOverlay();
    } catch (err) {
      if (err && err.name === "RenderingCancelledException") return;
      console.error(err);
      setStatus("预览渲染失败：" + (err && err.message ? err.message : "未知错误"), "error");
    } finally {
      if (el.stageLoading) el.stageLoading.hidden = true;
    }
  }

  function updateOverlay() {
    const sealEl = el.sealEl;
    if (!state.sealLoaded || !state.pdfDoc || !state.pageW) {
      sealEl.hidden = true;
      return;
    }

    const cssW = state.pageW * state.scaleCss;
    const cssH = state.pageH * state.scaleCss;
    const pxPerMm = state.pxPerMm;
    const p = state.params;

    const fullW = p.sealWidthMm * pxPerMm;
    const fullH = fullW * state.sealAspect;
    const rot = p.rotation;

    if (state.mode === "stamp") {
      const imgEl = el.sealImgEl;
      imgEl.style.position = "static";
      imgEl.style.left = "";
      imgEl.style.top = "";
      imgEl.src = state.sealImg.src;
      imgEl.style.width = "100%";
      imgEl.style.height = "100%";

      sealEl.className = "seal-layer is-draggable";
      sealEl.hidden = false;
      sealEl.style.width = fullW + "px";
      sealEl.style.height = fullH + "px";
      sealEl.style.left = (p.posX * cssW) + "px";
      sealEl.style.top = (p.posY * cssH) + "px";
      sealEl.style.transform = "translate(-50%,-50%) rotate(" + (-rot) + "deg)";
      sealEl.style.opacity = p.opacity;
      sealEl.style.overflow = "visible";
      return;
    }

    // 骑缝章
    const range = getRange();
    const inRange = state.currentPage >= range.start && state.currentPage <= range.end && range.count > 0;
    if (!inRange) {
      sealEl.hidden = true;
      return;
    }
    const index = state.currentPage - range.start;
    const sliceW = fullW / range.count;

    // 位置
    let centerX;
    if (p.binding === "right") {
      const rightEdge = cssW + p.rideOffsetMm * pxPerMm;
      centerX = rightEdge - sliceW / 2;
    } else {
      const leftEdge = -p.rideOffsetMm * pxPerMm;
      centerX = leftEdge + sliceW / 2;
    }

    let centerY;
    const vOff = p.vertOffsetMm * pxPerMm;
    if (p.vert === "top") {
      centerY = vOff + fullH / 2;
    } else if (p.vert === "bottom") {
      centerY = cssH - vOff - fullH / 2;
    } else {
      centerY = cssH / 2 + vOff;
    }

    const imgEl = el.sealImgEl;
    imgEl.src = state.sealImg.src;
    imgEl.style.width = fullW + "px";
    imgEl.style.height = fullH + "px";
    imgEl.style.left = (-index * sliceW) + "px";
    imgEl.style.top = "0";
    imgEl.style.position = "absolute";

    sealEl.className = "seal-layer seal-slice";
    sealEl.hidden = false;
    sealEl.style.width = sliceW + "px";
    sealEl.style.height = fullH + "px";
    sealEl.style.left = centerX + "px";
    sealEl.style.top = centerY + "px";
    sealEl.style.transform = "translate(-50%,-50%) rotate(" + (-rot) + "deg)";
    sealEl.style.opacity = p.opacity;
    sealEl.style.overflow = "hidden";
  }

  // ---------------- 普通模式拖动 ----------------
  let drag = null;
  el.sealEl.addEventListener("pointerdown", (e) => {
    if (state.mode !== "stamp" || !state.sealLoaded) return;
    e.preventDefault();
    const stageRect = el.stage.getBoundingClientRect();
    drag = { stageRect };
    el.sealEl.setPointerCapture(e.pointerId);
  });
  el.sealEl.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const rect = el.stage.getBoundingClientRect();
    const x = clamp((e.clientX - rect.left) / rect.width, 0, 1);
    const y = clamp((e.clientY - rect.top) / rect.height, 0, 1);
    state.params.posX = x;
    state.params.posY = y;
    el.sealEl.style.left = (x * (state.pageW * state.scaleCss)) + "px";
    el.sealEl.style.top = (y * (state.pageH * state.scaleCss)) + "px";
    updatePosGridActive();
  });
  el.sealEl.addEventListener("pointerup", (e) => {
    drag = null;
    try { el.sealEl.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  });
  el.sealEl.addEventListener("pointercancel", () => { drag = null; });

  function updatePosGridActive() {
    el.posGrid.querySelectorAll("button").forEach((b) => {
      const bx = parseFloat(b.dataset.x);
      const by = parseFloat(b.dataset.y);
      const match = Math.abs(bx - state.params.posX) < 0.01 && Math.abs(by - state.params.posY) < 0.01;
      b.classList.toggle("is-active", match);
    });
  }

  // ---------------- 参数绑定 ----------------
  function syncRangeInputFill(input) {
    const min = parseFloat(input.min);
    const max = parseFloat(input.max);
    const val = parseFloat(input.value);
    const pct = ((val - min) / (max - min)) * 100;
    input.style.background =
      "linear-gradient(90deg, var(--brand) 0%, var(--brand) " + pct + "%, #e3e6f1 " + pct + "%, #e3e6f1 100%)";
  }

  el.sealWidth.addEventListener("input", () => {
    state.params.sealWidthMm = parseFloat(el.sealWidth.value);
    el.sealWidthVal.textContent = el.sealWidth.value + " mm";
    syncRangeInputFill(el.sealWidth);
    updateOverlay();
  });
  el.opacity.addEventListener("input", () => {
    state.params.opacity = parseFloat(el.opacity.value);
    el.opacityVal.textContent = Math.round(state.params.opacity * 100) + "%";
    syncRangeInputFill(el.opacity);
    updateOverlay();
  });
  el.rotation.addEventListener("input", () => {
    state.params.rotation = parseInt(el.rotation.value, 10);
    el.rotationVal.textContent = el.rotation.value + "°";
    syncRangeInputFill(el.rotation);
    updateOverlay();
  });
  el.vertOffset.addEventListener("input", () => {
    state.params.vertOffsetMm = parseFloat(el.vertOffset.value);
    el.vertOffsetVal.textContent = el.vertOffset.value + " mm";
    syncRangeInputFill(el.vertOffset);
    updateOverlay();
  });
  el.rideOffset.addEventListener("input", () => {
    state.params.rideOffsetMm = parseFloat(el.rideOffset.value);
    el.rideOffsetVal.textContent = el.rideOffset.value + " mm";
    syncRangeInputFill(el.rideOffset);
    updateOverlay();
  });

  // 模式切换
  el.modeTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const mode = tab.dataset.mode;
      state.mode = mode;
      el.modeTabs.forEach((t) => {
        const on = t === tab;
        t.classList.toggle("is-active", on);
        t.setAttribute("aria-selected", on ? "true" : "false");
      });
      el.ridingParams.hidden = mode !== "riding";
      el.stampParams.hidden = mode !== "stamp";
      el.modeChip.textContent = mode === "riding" ? "骑缝章预览" : "普通盖章预览";
      updateOverlay();
    });
  });

  // segmented controls
  document.querySelectorAll('.segmented[data-group="binding"] .seg').forEach((btn) => {
    btn.addEventListener("click", () => {
      state.params.binding = btn.dataset.bind;
      btn.parentElement.querySelectorAll(".seg").forEach((b) => b.classList.toggle("is-active", b === btn));
      updateOverlay();
    });
  });
  document.querySelectorAll('.segmented[data-group="vert"] .seg').forEach((btn) => {
    btn.addEventListener("click", () => {
      state.params.vert = btn.dataset.vert;
      btn.parentElement.querySelectorAll(".seg").forEach((b) => b.classList.toggle("is-active", b === btn));
      updateOverlay();
    });
  });

  // 位置预设
  el.posGrid.querySelectorAll("button").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.params.posX = parseFloat(btn.dataset.x);
      state.params.posY = parseFloat(btn.dataset.y);
      updatePosGridActive();
      updateOverlay();
    });
  });

  // 范围
  el.allPages.addEventListener("change", () => {
    state.params.allPages = el.allPages.checked;
    el.rangeWrap.hidden = el.allPages.checked;
    updateRangeHint();
    updateOverlay();
  });
  el.startPage.addEventListener("input", () => {
    state.params.startPage = parseInt(el.startPage.value, 10) || 1;
    updateRangeHint();
    updateOverlay();
  });
  el.endPage.addEventListener("input", () => {
    state.params.endPage = parseInt(el.endPage.value, 10) || 1;
    updateRangeHint();
    updateOverlay();
  });

  function updateRangeHint() {
    if (!state.numPages) { el.rangeHint.textContent = "共 0 页"; return; }
    const r = getRange();
    if (state.params.allPages) {
      el.rangeHint.textContent = "共 " + state.numPages + " 页，全部盖章";
    } else {
      el.rangeHint.textContent = "共 " + state.numPages + " 页，签章 " + r.start + "–" + r.end + " 页（" + r.count + " 页）";
    }
  }

  // ---------------- 翻页 ----------------
  el.prevPage.addEventListener("click", () => { if (state.currentPage > 1) renderPage(state.currentPage - 1); });
  el.nextPage.addEventListener("click", () => { if (state.currentPage < state.numPages) renderPage(state.currentPage + 1); });

  // 窗口尺寸变化时重绘
  let resizeTimer = null;
  window.addEventListener("resize", () => {
    if (!state.pdfDoc) return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => renderPage(state.currentPage), 180);
  });

  function updateGenerateState() {
    const ok = !!(state.pdfDoc && state.sealLoaded);
    el.generateBtn.disabled = !ok;
  }

  // ---------------- 生成 PDF ----------------
  function drawImageRotated(page, embedded, opt) {
    const rad = (opt.rotDeg * Math.PI) / 180;
    const cos = Math.cos(rad), sin = Math.sin(rad);
    const w = opt.w, h = opt.h;
    const x = opt.cx - (w / 2) * cos + (h / 2) * sin;
    const y = opt.cy - (w / 2) * sin - (h / 2) * cos;
    page.drawImage(embedded, {
      x: x,
      y: y,
      width: w,
      height: h,
      rotate: PDFLib.degrees(opt.rotDeg),
      opacity: opt.opacity
    });
  }

  function makeSlicePng(img, index, total) {
    return new Promise((resolve, reject) => {
      const imgW = img.naturalWidth || img.width;
      const imgH = img.naturalHeight || img.height;
      const sw = imgW / total;
      const sx = index * sw;
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.ceil(sw));
      canvas.height = imgH;
      const ctx = canvas.getContext("2d");
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, sx, 0, sw, imgH, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((blob) => {
        if (!blob) { reject(new Error("切片生成失败")); return; }
        blob.arrayBuffer().then((buf) => resolve(new Uint8Array(buf))).catch(reject);
      }, "image/png");
    });
  }

  async function generate() {
    if (!state.pdfDoc || !state.sealLoaded) return;
    el.generateBtn.disabled = true;
    setStatus("正在生成 PDF…");

    try {
      const srcDoc = await PDFLib.PDFDocument.load(state.pdfBytes.slice(0));
      const pages = srcDoc.getPages();
      const totalPages = pages.length;
      const p = state.params;
      const rot = p.rotation;
      const mm2pt = PT_PER_MM;

      const fullWpt = p.sealWidthMm * mm2pt;
      const fullHpt = fullWpt * state.sealAspect;

      const range = state.params.allPages
        ? { start: 1, end: totalPages, count: totalPages }
        : (function () {
            const s = clamp(p.startPage, 1, totalPages);
            const e = clamp(p.endPage, 1, totalPages);
            return { start: Math.min(s, e), end: Math.max(s, e), count: Math.abs(e - s) + 1 };
          })();

      if (state.mode === "stamp") {
        const embedded = await srcDoc.embedPng(state.sealPngBytes);
        for (let i = range.start; i <= range.end; i++) {
          const page = pages[i - 1];
          const { width: pw, height: ph } = page.getSize();
          const cx = p.posX * pw;
          const cy = (1 - p.posY) * ph;
          drawImageRotated(page, embedded, {
            cx: cx, cy: cy, w: fullWpt, h: fullHpt, rotDeg: rot, opacity: p.opacity
          });
        }
      } else {
        const slices = [];
        for (let k = 0; k < range.count; k++) {
          const bytes = await makeSlicePng(state.sealImg, k, range.count);
          slices.push(await srcDoc.embedPng(bytes));
        }
        const sliceWpt = fullWpt / range.count;

        for (let k = 0; k < range.count; k++) {
          const pageIndex = range.start + k;
          const page = pages[pageIndex - 1];
          const { width: pw, height: ph } = page.getSize();

          let cx;
          if (p.binding === "right") {
            const rightEdge = pw + p.rideOffsetMm * mm2pt;
            cx = rightEdge - sliceWpt / 2;
          } else {
            const leftEdge = -p.rideOffsetMm * mm2pt;
            cx = leftEdge + sliceWpt / 2;
          }

          let cy;
          const vOff = p.vertOffsetMm * mm2pt;
          if (p.vert === "top") {
            cy = ph - (vOff + fullHpt / 2);
          } else if (p.vert === "bottom") {
            cy = vOff + fullHpt / 2;
          } else {
            cy = ph / 2 - vOff;
          }

          drawImageRotated(page, slices[k], {
            cx: cx, cy: cy, w: sliceWpt, h: fullHpt, rotDeg: rot, opacity: p.opacity
          });
        }
      }

      const outBytes = await srcDoc.save();
      downloadBytes(outBytes, buildFileName());

      setStatus("已生成并下载，请检查骑缝是否连续。", "ok");
    } catch (err) {
      console.error(err);
      setStatus("生成失败：" + (err && err.message ? err.message : "未知错误"), "error");
    } finally {
      updateGenerateState();
    }
  }

  function buildFileName() {
    const suffix = state.mode === "stamp" ? "-盖章.pdf" : "-骑缝章.pdf";
    const name = el.pdfInfo.textContent || "document.pdf";
    const base = name.split(" · ")[0].replace(/\.pdf$/i, "");
    return (base || "document") + suffix;
  }

  function downloadBytes(bytes, filename) {
    const blob = new Blob([bytes], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  el.generateBtn.addEventListener("click", generate);

  // ---------------- 印章类型 → 默认宽度 ----------------
  // 普通章 / 骑缝章 40mm；法人章 / 私人章 20mm；仍可拖动宽度滑块微调
  document.querySelectorAll(".segmented[data-group='preset'] [data-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".segmented[data-group='preset'] [data-preset]")
        .forEach((b) => b.classList.toggle("is-active", b === btn));
      el.sealWidth.value = btn.dataset.mm;
      el.sealWidth.dispatchEvent(new Event("input", { bubbles: true }));
    });
  });

  // ---------------- 初始化 ----------------
  function init() {
    // pdf.js worker：优先复用主线程已加载的 worker 导出，避免受管环境下路径加载失败
    if (window.pdfjsLib) {
      if (window.pdfjsWorker && window.pdfjsWorker.WorkerMessageHandler) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = "";
      } else {
        pdfjsLib.GlobalWorkerOptions.workerSrc = "./vendor/pdf.worker.min.js";
      }
    }
    // 滑块初始填充
    [el.sealWidth, el.opacity, el.rotation, el.vertOffset, el.rideOffset].forEach(syncRangeInputFill);
    // 初始值展示
    el.sealWidthVal.textContent = el.sealWidth.value + " mm";
    el.opacityVal.textContent = Math.round(parseFloat(el.opacity.value) * 100) + "%";
    el.rotationVal.textContent = el.rotation.value + "°";
    el.vertOffsetVal.textContent = el.vertOffset.value + " mm";
    el.rideOffsetVal.textContent = el.rideOffset.value + " mm";
    updatePosGridActive();
    updateRangeHint();
    updateGenerateState();
  }

  init();
})();