(function () {
  "use strict";
  var bar = document.getElementById("linksBar");
  if (!bar) return;
  var listEl = document.getElementById("linkList");
  var editBtn = document.getElementById("linkEdit");

  var DEFAULTS = [
    { name: "国家中小学智慧教育平台 · 电子教材", url: "https://basic.smartedu.cn/tchMaterial" },
    { name: "国家中小学智慧教育平台", url: "https://basic.smartedu.cn/" },
    { name: "国家高等教育智慧教育平台", url: "https://higher.smartedu.cn/" },
    { name: "中国大学 MOOC", url: "https://www.icourse163.org/" },
    { name: "学堂在线", url: "https://www.xuetangx.com/" },
    { name: "可汗学院（中文）", url: "https://zh.khanacademy.org/" },
    { name: "教育部官网", url: "https://www.moe.gov.cn/" }
  ];
  var KEY = "wb_links_v1";
  var list = [];
  var editing = false;

  function load() {
    var d = null;
    try { d = JSON.parse(localStorage.getItem(KEY)); } catch (e) { d = null; }
    if (!d || !Array.isArray(d)) d = DEFAULTS.map(function (x) { return { name: x.name, url: x.url }; });
    list = d;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) { /* ignore */ } }
  function normUrl(u) { u = (u || "").trim(); return /^https?:\/\//i.test(u) ? u : ("https://" + u); }

  function render() {
    listEl.innerHTML = "";
    if (!editing) {
      if (!list.length) {
        var em = document.createElement("span");
        em.className = "links-empty";
        em.textContent = "还没有链接，点右侧「编辑」添加。";
        listEl.appendChild(em);
      }
      list.forEach(function (l) {
        var a = document.createElement("a");
        a.className = "link-chip";
        a.href = normUrl(l.url);
        a.target = "_blank";
        a.rel = "noopener";
        a.textContent = l.name || l.url;
        a.title = l.url || "";
        listEl.appendChild(a);
      });
      return;
    }
    list.forEach(function (l, i) {
      var row = document.createElement("div"); row.className = "link-edit-row";
      var nameIn = document.createElement("input"); nameIn.className = "le-name"; nameIn.placeholder = "名称"; nameIn.value = l.name || "";
      var urlIn = document.createElement("input"); urlIn.className = "le-url"; urlIn.placeholder = "https://…"; urlIn.value = l.url || "";
      var del = document.createElement("button"); del.type = "button"; del.className = "le-del"; del.textContent = "删除";
      nameIn.addEventListener("input", function () { l.name = nameIn.value; });
      urlIn.addEventListener("input", function () { l.url = urlIn.value; });
      del.addEventListener("click", function () { list.splice(i, 1); render(); });
      row.appendChild(nameIn); row.appendChild(urlIn); row.appendChild(del);
      listEl.appendChild(row);
    });
    var add = document.createElement("button"); add.type = "button"; add.className = "le-add"; add.textContent = "＋ 添加一项";
    add.addEventListener("click", function () { list.push({ name: "", url: "" }); render(); });
    var saveB = document.createElement("button"); saveB.type = "button"; saveB.className = "le-save"; saveB.textContent = "保存";
    saveB.addEventListener("click", function () {
      list = list.filter(function (l) { return (l.name && l.name.trim()) || (l.url && l.url.trim()); });
      save(); editing = false; editBtn.textContent = "编辑"; render();
    });
    var cancelB = document.createElement("button"); cancelB.type = "button"; cancelB.className = "le-cancel"; cancelB.textContent = "取消";
    cancelB.addEventListener("click", function () { editing = false; editBtn.textContent = "编辑"; load(); render(); });
    var foot = document.createElement("div"); foot.className = "le-foot";
    foot.appendChild(add); foot.appendChild(saveB); foot.appendChild(cancelB);
    listEl.appendChild(foot);
  }

  editBtn.addEventListener("click", function () {
    editing = true;
    editBtn.textContent = "编辑中";
    render();
  });

  load();
  render();
})();