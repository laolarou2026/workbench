(function () {
  'use strict';
  var KEY = 'wb_appearance_v1';
  var PRESET_ACCENTS = ['#2563eb', '#4f8cff', '#10b981', '#f59e0b', '#ef4444', '#a855f7', '#0ea5e9', '#64748b'];

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; }
  }
  function save(s) {
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {}
  }
  function apply(s) {
    var root = document.documentElement;
    var isDark = s.theme === 'dark';
    root.setAttribute('data-theme', isDark ? 'dark' : 'light');
    root.classList.toggle('dark', isDark);
    if (s.accent) root.style.setProperty('--wb-accent', s.accent);
    else root.style.removeProperty('--wb-accent');
    if (s.wallpaper) root.style.setProperty('--wb-wallpaper', 'url("' + s.wallpaper + '")');
    else root.style.removeProperty('--wb-wallpaper');
  }

  var state = load();
  var reflectFn = function () {};
  apply(state);

  window.addEventListener('storage', function (e) {
    if (e.key === KEY) { state = load(); apply(state); reflectFn(); }
  });

  function buildUI() {
    var wrap = document.createElement('div');
    wrap.className = 'wb-appearance';
    wrap.innerHTML =
      '<button class="wb-app-btn" type="button">外观</button>' +
      '<div class="wb-app-panel" hidden>' +
      '<div class="wb-app-title">外观设置</div>' +
      '<div class="wb-app-row"><span>主题</span>' +
      '<div class="wb-app-seg">' +
      '<button type="button" data-theme-set="light">浅色</button>' +
      '<button type="button" data-theme-set="dark">深色</button>' +
      '</div></div>' +
      '<div class="wb-app-row"><span>主题色</span><div class="wb-app-colors"></div></div>' +
      '<div class="wb-app-row wb-app-wall"><span>壁纸</span>' +
      '<div class="wb-app-wall-btns">' +
      '<label class="wb-app-upload">上传<input type="file" accept="image/*" hidden></label>' +
      '<button type="button" data-wall="clear">清除</button>' +
      '</div></div>' +
      '<div class="wb-app-tip" style="font-size:11.5px;opacity:.7;margin-top:8px;">壁纸仅作用于门户首页；设置保存在本浏览器。</div>' +
      '</div>';
    document.body.appendChild(wrap);

    var panel = wrap.querySelector('.wb-app-panel');
    wrap.querySelector('.wb-app-btn').addEventListener('click', function () { panel.hidden = !panel.hidden; });

    wrap.querySelectorAll('[data-theme-set]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.theme = b.getAttribute('data-theme-set');
        apply(state); save(state); reflectFn();
      });
    });

    var colors = wrap.querySelector('.wb-app-colors');
    PRESET_ACCENTS.forEach(function (c) {
      var dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'wb-app-dot';
      dot.style.background = c;
      dot.setAttribute('data-accent', c);
      dot.addEventListener('click', function () {
        state.accent = c; apply(state); save(state); reflectFn();
      });
      colors.appendChild(dot);
    });
    var pick = document.createElement('input');
    pick.type = 'color';
    pick.className = 'wb-app-pick';
    pick.title = '自定义颜色';
    if (state.accent) pick.value = state.accent;
    pick.addEventListener('input', function () {
      state.accent = pick.value; apply(state); save(state); reflectFn();
    });
    colors.appendChild(pick);

    var upload = wrap.querySelector('.wb-app-upload input');
    upload.addEventListener('change', function () {
      var f = upload.files[0];
      if (!f) return;
      var reader = new FileReader();
      reader.onload = function () {
        var img = new Image();
        img.onload = function () {
          var maxW = 1600;
          var scale = Math.min(1, maxW / img.width);
          var cv = document.createElement('canvas');
          cv.width = Math.round(img.width * scale);
          cv.height = Math.round(img.height * scale);
          cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
          state.wallpaper = cv.toDataURL('image/jpeg', 0.72);
          apply(state); save(state); reflectFn();
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(f);
    });
    wrap.querySelector('[data-wall="clear"]').addEventListener('click', function () {
      state.wallpaper = null; apply(state); save(state); reflectFn();
    });

    reflectFn = function () {
      var cur = state.theme || 'light';
      wrap.querySelectorAll('[data-theme-set]').forEach(function (b) {
        b.classList.toggle('on', b.getAttribute('data-theme-set') === cur);
      });
      wrap.querySelectorAll('[data-accent]').forEach(function (d) {
        d.classList.toggle('on', d.getAttribute('data-accent') === state.accent);
      });
    };
    reflectFn();
  }

  if (document.body) buildUI();
  else document.addEventListener('DOMContentLoaded', buildUI);
})();
