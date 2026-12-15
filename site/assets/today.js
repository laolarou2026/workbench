(function () {
  "use strict";
  var bar = document.getElementById("todayBar");
  if (!bar) return;

  var WEEK = ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"];
  var GONGLI = {
    "01-01": "元旦", "03-08": "妇女节", "05-01": "劳动节", "06-01": "儿童节",
    "09-10": "教师节", "10-01": "国庆节", "12-24": "平安夜", "12-25": "圣诞节"
  };
  var WMAP = {
    0: "晴", 1: "少云", 2: "多云", 3: "阴", 45: "雾", 48: "雾凇",
    51: "毛毛雨", 53: "毛毛雨", 55: "毛毛雨", 61: "小雨", 63: "中雨", 65: "大雨",
    66: "冻雨", 67: "冻雨", 71: "小雪", 73: "中雪", 75: "大雪", 77: "雪粒",
    80: "阵雨", 81: "阵雨", 82: "强阵雨", 85: "阵雪", 86: "强阵雪",
    95: "雷阵雨", 96: "雷暴冰雹", 99: "雷暴冰雹"
  };

  bar.innerHTML =
    '<div class="tb-left">' +
    '<span class="tb-date" id="tbDate"></span>' +
    '<span class="tb-sub" id="tbLunar"></span>' +
    '<span class="tb-tag" id="tbFest" hidden></span>' +
    '</div>' +
    '<div class="tb-right">' +
    '<span class="tb-weather" id="tbWeather">天气加载中…</span>' +
    '<select class="tb-city" id="tbCity" title="选择天气城市"></select>' +
    '</div>';

  var dateEl = document.getElementById("tbDate");
  var lunarEl = document.getElementById("tbLunar");
  var festEl = document.getElementById("tbFest");
  var weatherEl = document.getElementById("tbWeather");
  var citySel = document.getElementById("tbCity");

  var now = new Date();
  var y = now.getFullYear(), m = now.getMonth() + 1, d = now.getDate();
  var pad = function (n) { return n < 10 ? "0" + n : "" + n; };
  var dateStr = y + "-" + pad(m) + "-" + pad(d);

  dateEl.textContent = y + "年" + m + "月" + d + "日 " + WEEK[now.getDay()];

  // 农历 / 节气 / 传统节日（本地 lunar.js）
  var lunarFest = "", jieQi = "";
  try {
    if (typeof Solar !== "undefined") {
      var lunar = Solar.fromDate(now).getLunar();
      lunarEl.textContent = "农历" + lunar.getMonthInChinese() + "月" + lunar.getDayInChinese();
      try { var f = lunar.getFestivals(); if (f && f.length) lunarFest = f[0]; } catch (e) { /* ignore */ }
      try { jieQi = lunar.getJieQi() || ""; } catch (e) { /* ignore */ }
      if (!lunarFest) {
        try { var f2 = lunar.getOtherFestivals && lunar.getOtherFestivals(); if (f2 && f2.length) lunarFest = f2[0]; } catch (e) { /* ignore */ }
      }
    } else {
      lunarEl.textContent = "农历（未加载）";
    }
  } catch (e) {
    lunarEl.textContent = "农历 —";
  }

  var holidayMap = null;
  function showFest(text) {
    if (!text) { festEl.hidden = true; return; }
    festEl.hidden = false;
    festEl.textContent = text;
  }
  function refreshFest() {
    if (holidayMap && holidayMap[dateStr]) {
      var h = holidayMap[dateStr];
      showFest(h.isOffDay ? (h.name + "（放假）") : (h.name + "（调休上班）"));
      return;
    }
    if (lunarFest) { showFest(lunarFest); return; }
    if (GONGLI[pad(m) + "-" + pad(d)]) { showFest(GONGLI[pad(m) + "-" + pad(d)]); return; }
    if (jieQi) { showFest("节气：" + jieQi); return; }
    showFest("");
  }
  refreshFest();

  // 法定节假日：holiday-cn（主）→ jsdelivr fastly（备）→ timor.tech（兜底）
  function loadHoliday() {
    var urls = [
      "https://cdn.jsdelivr.net/gh/NateScarlet/holiday-cn@master/" + y + ".json",
      "https://fastly.jsdelivr.net/gh/NateScarlet/holiday-cn@master/" + y + ".json"
    ];
    function useHolidayCns(json) {
      var map = {};
      (json.days || []).forEach(function (x) { map[x.date] = { name: x.name, isOffDay: x.isOffDay }; });
      holidayMap = map; refreshFest();
    }
    function tryNext(i) {
      if (i >= urls.length) { return fetchTimor(); }
      fetch(urls[i], { cache: "no-store" })
        .then(function (r) { if (!r.ok) throw new Error("bad"); return r.json(); })
        .then(useHolidayCns)
        .catch(function () { tryNext(i + 1); });
    }
    tryNext(0);
  }
  function fetchTimor() {
    fetch("https://timor.tech/api/holiday/year/" + y, { cache: "no-store" })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j || !j.holiday) return;
        var map = {};
        Object.keys(j.holiday).forEach(function (k) {
          var h = j.holiday[k];
          map[y + "-" + k] = { name: h.name, isOffDay: h.holiday === true };
        });
        holidayMap = map; refreshFest();
      })
      .catch(function () { /* 回退到本地传统/公历节日 */ });
  }
  loadHoliday();

  // 天气（Open-Meteo；定位优先，失败手动选城市）
  var CITIES = [
    { name: "北京", lat: 39.9042, lon: 116.4074 }, { name: "上海", lat: 31.2304, lon: 121.4737 },
    { name: "广州", lat: 23.1291, lon: 113.2644 }, { name: "深圳", lat: 22.5431, lon: 114.0579 },
    { name: "成都", lat: 30.5728, lon: 104.0668 }, { name: "杭州", lat: 30.2741, lon: 120.1551 },
    { name: "武汉", lat: 30.5928, lon: 114.3055 }, { name: "西安", lat: 34.3416, lon: 108.9398 },
    { name: "南京", lat: 32.0603, lon: 118.7969 }, { name: "重庆", lat: 29.5630, lon: 106.5516 },
    { name: "天津", lat: 39.3434, lon: 117.3616 }, { name: "苏州", lat: 31.2989, lon: 120.5853 },
    { name: "郑州", lat: 34.7466, lon: 113.6254 }, { name: "长沙", lat: 28.2282, lon: 112.9388 },
    { name: "青岛", lat: 36.0671, lon: 120.3826 }, { name: "厦门", lat: 24.4798, lon: 118.0894 }
  ];
  var CITY_KEY = "wb_weather_city";

  CITIES.forEach(function (c, i) {
    var o = document.createElement("option");
    o.value = String(i); o.textContent = c.name;
    citySel.appendChild(o);
  });
  var savedIdx = parseInt(localStorage.getItem(CITY_KEY), 10);
  if (isNaN(savedIdx) || savedIdx < 0 || savedIdx >= CITIES.length) savedIdx = 0;
  citySel.value = String(savedIdx);

  function wtext(code) { return WMAP[code] || "天气"; }
  function loadWeather(lat, lon, name) {
    weatherEl.textContent = name + " 加载中…";
    fetch("https://api.open-meteo.com/v1/forecast?latitude=" + lat + "&longitude=" + lon +
      "&current=temperature_2m,weather_code&timezone=auto&forecast_days=1", { cache: "no-store" })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        var c = j && j.current;
        if (!c) throw new Error("bad");
        weatherEl.textContent = name + " " + wtext(c.weather_code) + " " + Math.round(c.temperature_2m) + "℃";
      })
      .catch(function () { weatherEl.textContent = name + " 天气获取失败"; });
  }
  function useCity(idx) { var c = CITIES[idx] || CITIES[0]; loadWeather(c.lat, c.lon, c.name); }

  citySel.addEventListener("change", function () {
    var idx = parseInt(citySel.value, 10) || 0;
    localStorage.setItem(CITY_KEY, String(idx));
    useCity(idx);
  });

  var canGeo = (typeof navigator !== "undefined" && navigator.geolocation) &&
    (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1");
  if (canGeo) {
    navigator.geolocation.getCurrentPosition(
      function (pos) {
        loadWeather(pos.coords.latitude.toFixed(4), pos.coords.longitude.toFixed(4), "当前位置");
      },
      function () { useCity(parseInt(citySel.value, 10) || 0); },
      { timeout: 6000, maximumAge: 600000 }
    );
  } else {
    useCity(parseInt(citySel.value, 10) || 0);
  }
})();