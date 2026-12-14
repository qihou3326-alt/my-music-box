// 我的音乐宝 · 接入真实音乐源（Meting 公开接口）
// 主接口 163.hyc.moe（网易云/QQ音乐搜索、榜单、播放链接、歌词、封面），
// 备用接口 api.i-meto.com / api.injahow.cn。接口失败时回退到内置原创示例歌曲。
// 本站只在线试听接口返回的链接，不提供下载，不绕过付费/VIP。
(function () {
  "use strict";

  var $ = function (id) { return document.getElementById(id); };
  var listEl = $("trackList"), searchInput = $("searchInput"), listTitle = $("listTitle");
  var emptyMsg = $("emptyMsg"), loadingMsg = $("loadingMsg");

  var SOURCE_NAMES = { all: "全部", netease: "网易云", kuwo: "酷我", tencent: "QQ音乐" };
  var CHARTS = {
    recommend: { id: "3778678", title: "推荐 · 热歌榜" },
    rank: { id: "19723756", title: "排行榜 · 飙升榜" },
    recent: { id: "3779629", title: "最近更新 · 新歌榜" }
  };
  var HOT_SEARCH = ["周杰伦", "许嵩", "林俊杰", "邓紫棋", "陈奕迅", "薛之谦", "毛不易", "李荣浩"];

  // 榜单快照（2026-12-14 抓取，接口连不上时兜底，播放走网易云公开外链）
  var CHART_SNAPSHOT = {"recommend": [["2163210456", "两 难", "加木"], ["287398", "我不难过", "孙燕姿"], ["1973665667", "海屿你", "马也_Crabbit"], ["2741144144", "99", "TizzyT"], ["2041026502", "愿与愁", "林俊杰"], ["1842728629", "如果呢", "郑润泽"], ["2729390570", "伞", "江辰"], ["167691", "天龙八部之宿敌", "许嵩"], ["3462903358", "成全", "江辰"], ["1456890009", "罗生门（Follow）", "梨冻紧 / Wiz_H张子豪"], ["2600493765", "恋人", "李荣浩"], ["3382908505", "玻璃", "Gareth.T"], ["1303464858", "于是", "郑润泽"], ["1379918404", "time machine (feat. aren park)", "mj apanay / aren park"], ["1827600686", "还是会想你", "林达浪 / h3R3"], ["287063", "我怀念的", "孙燕姿"], ["1851652156", "忘不掉的你", "h3R3"], ["2755710644", "左转灯 (1000 Times +1)", "派伟俊 / mac ova seas"], ["3448039922", "茉茉", "Nzwin 黄跃成"], ["3333988321", "一半一半", "Top Barry / INDEcompany"], ["215382", "雨过后的风景", "Dizzy Dizzo (蔡诗芸)"], ["1334270252", "谢谢一辈子", "成龙"], ["1918576268", "红", "罗言"], ["3399839173", "甲乙丙丁 (你我怎么两清)", "李佳薇"], ["2652647276", "我好想你 (苏打绿版)", "苏打绿"], ["273114", "失眠", "Suki刘舒妤"], ["2097443876", "碎碎念", "队长"], ["2018733994", "遐想", "郑润泽"], ["108493", "我还想她", "林俊杰"], ["3342319503", "明知故犯", "Max李玄"]], "rank": [["3468308985", "过渡期", "Top Barry / 小宇-宋念宇"], ["3472155643", "Jessica Alba", "CashTrippy / WizTheMC"], ["2021379728", "乐园", "沧桑Cang333 / 虎皮蛋 / 曲甲"], ["2729390570", "伞", "江辰"], ["2074440239", "主 动", "加木"], ["3458521329", "Ash Emir（G House）", "G Anderson"], ["3468913157", "把烦恼带走", "ZT"], ["3470785156", "反派", "江辰"], ["108493", "我还想她", "林俊杰"], ["3467514981", "Forget", "FinalSay"], ["3431507589", "Faded Echo", "Warm Bear"], ["3468839725", "我说想见你", "Fozik佛子克"], ["3460136668", "二十几", "L13"], ["209400", "小步舞曲", "陈绮贞"], ["34743154", "Undress Rehearsal", "Timeflies"], ["169185", "认真的雪", "薛之谦"], ["2658049201", "ME JALO", "Fuerza Regida / Grupo Frontera"], ["3472060612", "哭了 (live)", "刘耀文 / 孙盛希"], ["3469842631", "幻恋", "极品贵女彐"], ["3468800776", "Feeling", "BUTON"], ["2161991028", "江南雪", "礼越"], ["3471220767", "这是折磨 (Live)", "周深"], ["2041026502", "愿与愁", "林俊杰"], ["3471793355", "2027", "凯瑟喵"], ["254037", "爱久见人心", "梁静茹"], ["1500379460", "潜伏期", "孙盛希"], ["3470428157", "落单恋人", "冰城之子Moyu"], ["3454354101", "LUX LOOP", "TOXICE"], ["1908081426", "心，逃，亡", "Capper / TozziyTheHellBoy"], ["3332405583", "想和你结婚圣诞夜里", "KWOK"]], "recent": [["3462903358", "成全", "江辰"], ["3469027121", "我不难过", "李荣浩"], ["3460493895", "冬天又来临", "罗言"], ["3468308985", "过渡期", "Top Barry / 小宇-宋念宇"], ["3469221917", "10000小时", "TizzyT"], ["3463348970", "25°C", "万妮达Vinida Weng"], ["3461001565", "慌啥子嘛", "赵本山"], ["3465201773", "心动一半", "Gareth.T"], ["3472148206", "差点忘记", "卡力老虎 / Vansdaddy"], ["3463691189", "Pale Moonlight", "宋骏宇 / S1ent"], ["3470785156", "反派", "江辰"], ["3469842631", "幻恋", "极品贵女彐"], ["3469151660", "好不容易 (live)", "毛不易 / 曾沛慈"], ["3464770835", "白日梦醒", "周太初"], ["3463698206", "走你", "肖白_"], ["3468913157", "把烦恼带走", "ZT"], ["3463213367", "污点证人 (Live)", "薛之谦"], ["3461036786", "1000 winters", "小北LinY"], ["3471602054", "My Only Vice (feat. The Weeknd)", "Justice / The Weeknd / Grand Theft Auto VI"], ["3461965046", "情绪河流", "金石"], ["3458373098", "无中生有 Ex Nihilo", "HOYO-MiX / 當山みれい"], ["3464793285", "Alegria (Deep House)", "Black"], ["3462115230", "Light the night（点亮夜晚）", "小恐龙"], ["3467756677", "Love is Blind (Feat. Jung Kook of BTS)", "Code Kunst / Jung Kook"], ["3472155643", "Jessica Alba", "CashTrippy / WizTheMC"], ["3461007770", "回到你身边 (不插电)", "h3R3"], ["3460996188", "day after day", "Venoflame"], ["3462645337", "落幕曲", "银河小鱼"], ["3462918937", "这个冬天慢点冷吧", "Zzh / 李毅恩Lye"], ["3471220767", "这是折磨 (Live)", "周深"]]};

  // ---- 原创示例曲（离线回退） ----
  var DEMO = [
    { id: "demo-1", kind: "demo", title: "云海晨光", artist: "原创示例 · 清晨", hue: 20, bpm: 112, wave: "triangle",
      notes: [[72,1],[76,1],[79,2],[76,1],[74,1],[72,2],[74,1],[76,1],[79,1],[81,1],[79,2],[76,2],[74,1],[72,1],[74,2],[67,2]] },
    { id: "demo-2", kind: "demo", title: "山间小径", artist: "原创示例 · 民谣", hue: 150, bpm: 100, wave: "triangle",
      notes: [[67,1],[69,1],[71,1],[72,2],[71,1],[69,1],[67,2],[64,2],[67,1],[69,1],[71,1],[74,1],[71,2],[69,2],[67,2],[64,2]] },
    { id: "demo-3", kind: "demo", title: "海边晚风", artist: "原创示例 · 夜晚", hue: 200, bpm: 88, wave: "sine",
      notes: [[69,2],[72,1],[74,1],[76,2],[74,1],[72,1],[69,2],[67,2],[69,1],[71,1],[72,2],[71,1],[69,2],[67,4]] },
    { id: "demo-4", kind: "demo", title: "森林雨后", artist: "原创示例 · 清新", hue: 120, bpm: 120, wave: "triangle",
      notes: [[76,1],[74,1],[72,1],[74,1],[76,2],[79,1],[76,1],[74,2],[72,1],[74,1],[76,1],[79,2],[81,1],[79,2],[76,4]] },
    { id: "demo-5", kind: "demo", title: "雪夜星光", artist: "原创示例 · 夜晚", hue: 260, bpm: 76, wave: "sine",
      notes: [[72,2],[79,2],[76,2],[74,2],[72,2],[71,2],[69,2],[67,4],[69,2],[72,2],[74,2],[76,4]] },
    { id: "demo-6", kind: "demo", title: "城市霓虹", artist: "原创示例 · 车载", hue: 330, bpm: 128, wave: "square",
      notes: [[64,1],[64,1],[67,1],[69,1],[71,2],[69,1],[67,1],[64,2],[62,1],[64,1],[67,1],[69,2],[71,1],[69,1],[67,2],[64,2]] }
  ];

  var registry = {};            // id -> track（所有见过的歌）
  DEMO.forEach(function (t) { registry[t.id] = t; });
  var view = "recommend";       // recommend/rank/recent/fav/search/demo
  var source = "all";
  var currentList = [];         // 当前列表（播放队列）
  var batchMode = false, selected = {};
  var favs = loadJSON("mmb_favs_v2", null);
  if (!favs) { // 迁移旧版收藏（只有 id 的演示曲）
    favs = {};
    var old = loadJSON("mmb_favs", {});
    Object.keys(old).forEach(function (id) { if (registry[id]) favs[id] = snapshot(registry[id]); });
    saveJSON("mmb_favs_v2", favs);
  }
  Object.keys(favs).forEach(function (id) { if (!registry[id]) registry[id] = favs[id]; });
  var plays = loadJSON("mmb_plays", {});
  var mode = "顺序";
  var reqSeq = 0;

  var audio = new Audio();
  audio.preload = "auto";
  var currentId = null, isPlaying = false;
  var ctx = null, synthNodes = [], synthTimer = null, synthOffset = 0, synthStartAt = 0;
  var lyricLines = [], lyricTimer = null;

  function loadJSON(k, fb) { try { var v = JSON.parse(localStorage.getItem(k) || "null"); return v && typeof v === "object" ? v : fb; } catch (e) { return fb; } }
  function saveJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function snapshot(t) {
    return { id: t.id, kind: t.kind, title: t.title, artist: t.artist, album: t.album || "",
             source: t.source || "", songId: t.songId || "", url: t.url || "", pic: t.pic || "", lrc: t.lrc || "", altUrl: t.altUrl || "", vip: !!t.vip,
             alt: t.alt ? snapshot(t.alt) : null, hue: t.hue || 210 };
  }
  function fmt(s) { if (!isFinite(s) || s <= 0) return "00:00"; var m = Math.floor(s / 60), ss = Math.floor(s % 60); return (m < 10 ? "0" : "") + m + ":" + (ss < 10 ? "0" : "") + ss; }
  function toast(msg) {
    var el = $("toast"); el.textContent = msg; el.hidden = false;
    clearTimeout(el._t); el._t = setTimeout(function () { el.hidden = true; }, 3200);
  }
  function https(u) { return (u || "").replace(/^http:\/\//, "https://"); }

  // ---- 接口（多传输竞速，适配国内网络） ----
  // 网易云：meting.sdcom.top / 163.hyc.moe / api.i-meto.com / api.qijieya.cn 四个 CORS 接口竞速；
  // 酷我：search.kuwo.cn 官方 JSONP（国内域名，无需 CORS），播放走 antiserver.kuwo.cn 302 直链；
  // 网易云播放失败时回退 music.163.com 公开外链 outer/url。
  var TIMEOUT = 6000;
  function fetchJSON(url) {
    var ctrl = ("AbortController" in window) ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, TIMEOUT) : null;
    return fetch(url, { headers: { "Accept": "application/json" }, signal: ctrl ? ctrl.signal : undefined }).then(function (r) {
      if (timer) clearTimeout(timer);
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    }).catch(function (e) { if (timer) clearTimeout(timer); throw e; });
  }
  var jsonpSeq = 0;
  function jsonp(url, charset) {
    return new Promise(function (resolve, reject) {
      var cb = "__mmb_cb" + (++jsonpSeq) + "_" + Date.now();
      var script = document.createElement("script");
      var done = false;
      var timer = setTimeout(function () { finish(new Error("timeout")); }, TIMEOUT);
      function finish(err, data) {
        if (done) return; done = true; clearTimeout(timer);
        try { delete window[cb]; } catch (e) { window[cb] = undefined; }
        if (script.parentNode) script.parentNode.removeChild(script);
        if (err) reject(err); else resolve(data);
      }
      window[cb] = function (data) { finish(null, data); };
      script.onerror = function () { finish(new Error("script error")); };
      if (charset) script.charset = charset;
      script.src = url + (url.indexOf("?") >= 0 ? "&" : "?") + "callback=" + cb;
      document.head.appendChild(script);
    });
  }
  // 竞速：第一个返回非空数组的胜出；全部返回空 => 空结果；全部失败 => 网络错误
  function raceLists(promises) {
    return new Promise(function (resolve, reject) {
      var pending = promises.length, sawEmpty = false;
      if (!pending) { reject(new Error("network")); return; }
      promises.forEach(function (p) {
        p.then(function (list) {
          if (list && list.length) { resolve(list); return; }
          sawEmpty = true;
          if (--pending === 0) resolve([]);
        }).catch(function () {
          if (--pending === 0) { if (sawEmpty) resolve([]); else reject(new Error("network")); }
        });
      });
    });
  }
  function normalize(item, src) {
    var title = item.name || item.title || "";
    var artist = item.artist || item.author || "";
    var url = https(item.url || "");
    var m = /[?&]id=([^&]+)/.exec(url);
    var songId = m ? decodeURIComponent(m[1]) : (title + "-" + artist);
    var t = {
      id: src + ":" + songId, kind: "online", source: src, songId: songId,
      title: title, artist: artist, album: item.album || "",
      url: url, pic: https(item.pic || ""), lrc: https(item.lrc || ""),
      altUrl: src === "netease" && /^\d+$/.test(songId) ? "https://music.163.com/song/media/outer/url?id=" + songId + ".mp3" : "",
      vip: !!(item.fee > 0 || item.pay || item.vip || item.privilege),
      hue: Math.abs(hashCode(title + artist)) % 360
    };
    registry[t.id] = t;
    return t;
  }
  function hashCode(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h << 5) - h + s.charCodeAt(i); return h; }
  function metingList(url, src, limit) {
    return fetchJSON(url).then(function (j) {
      if (!Array.isArray(j)) throw new Error("bad");
      return j.filter(function (it) { return it && (it.title || it.name); })
              .slice(0, limit || 50).map(function (it) { return normalize(it, src); });
    });
  }
  function kuwoSearch(keyword, charset) {
    var url = "https://search.kuwo.cn/r.s?all=" + encodeURIComponent(keyword) +
      "&ft=music&itemset=web_2013&client=kt&pn=0&rn=30&rformat=json&encoding=utf8";
    return jsonp(url, charset).then(function (j) {
      var list = (j && j.abslist) || [];
      return list.map(function (it) {
        var rid = it.MUSICRID || "";
        var title = (it.SONGNAME || it.NAME || "").replace(/&nbsp;/g, " ");
        var artist = (it.ARTIST || "").replace(/&nbsp;/g, " ");
        var t = {
          id: "kuwo:" + rid, kind: "online", source: "kuwo", songId: rid,
          title: title, artist: artist, album: it.ALBUM || "",
          url: "https://antiserver.kuwo.cn/anti.s?useless=/resource/&format=mp3&rid=" + rid + "&response=res&type=convert_url",
          pic: it.web_albumpic_short ? "https://img1.kuwo.cn/star/albumcover/" + it.web_albumpic_short : "",
          lrc: "", altUrl: "", vip: it.COPYRIGHT === "1" || it.pay === "1",
          hue: Math.abs(hashCode(title + artist)) % 360
        };
        registry[t.id] = t;
        return t;
      }).filter(function (t) { return t.title && t.songId; });
    });
  }
  function apiSearch(keyword, src) {
    var kw = encodeURIComponent(keyword);
    if (src === "kuwo") {
      // 官方 JSONP 双 charset 竞速（部分手机浏览器对脚本编码敏感）；
      // Meting 酷我接口实测均不可用（sdcom 返回 undefined / 163 不支持 / injahow unknown type / qijieya 空），不纳入。
      return raceLists([
        kuwoSearch(keyword),
        kuwoSearch(keyword, "gb2312")
      ]);
    }
    return raceLists([
      metingList("https://meting.sdcom.top/api?server=netease&type=search&id=" + kw, "netease"),
      metingList("https://163.hyc.moe/?server=netease&type=search&id=0&keyword=" + kw, "netease"),
      metingList("https://api.i-meto.com/meting/api?server=netease&type=search&id=" + kw, "netease"),
      metingList("https://api.qijieya.cn/meting/?server=netease&type=search&id=" + kw, "netease")
    ]);
  }
  function normKey(title, artist) {
    var norm = function (x) {
      return String(x || "").toLowerCase()
        .replace(/\(live\)|\[live\]|现场版|伴奏|dj版/g, "")
        .replace(/[\s·・,，.。!！?？'"“”‘’()（）\[\]【】\-—_~～:：;；/\\|]/g, "");
    };
    var firstArtist = String(artist || "").split(/[/、,&+]/)[0];
    return norm(title) + "|" + norm(firstArtist);
  }
  function dedupeMerge(lists) {
    var map = {}, out = [];
    lists.forEach(function (list) {
      (list || []).forEach(function (t) {
        var k = normKey(t.title, t.artist);
        if (!map[k]) { map[k] = t; out.push(t); }
        else if (map[k].source !== t.source && !map[k].alt) { map[k].alt = t; registry[t.id] = t; }
      });
    });
    return out;
  }
  // 合并搜索：双源同时查，一源失败另一源照常显示；两源都失败才报错
  function apiSearchMerged(keyword) {
    var jobs = ["netease", "kuwo"].map(function (src) {
      return apiSearch(keyword, src).then(
        function (list) { return { src: src, list: list, ok: true }; },
        function () { return { src: src, list: [], ok: false }; });
    });
    return Promise.all(jobs).then(function (res) {
      var anyOk = res.some(function (r) { return r.ok; });
      var merged = dedupeMerge(res.map(function (r) { return r.list; }));
      if (!anyOk) throw new Error("network");
      return merged;
    });
  }
  function snapshotList(view) {
    return (CHART_SNAPSHOT[view] || []).map(function (row) {
      var t = {
        id: "netease:" + row[0], kind: "online", source: "netease", songId: row[0],
        title: row[1], artist: row[2], album: "",
        url: "https://music.163.com/song/media/outer/url?id=" + row[0] + ".mp3",
        pic: "", lrc: "", altUrl: "",
        hue: Math.abs(hashCode(row[1] + row[2])) % 360
      };
      registry[t.id] = t;
      return t;
    });
  }
  function apiChart(view) {
    var id = CHARTS[view].id;
    return raceLists([
      metingList("https://meting.sdcom.top/api?server=netease&type=playlist&id=" + id, "netease", 60),
      metingList("https://api.injahow.cn/meting/?server=netease&type=playlist&id=" + id, "netease", 60),
      metingList("https://163.hyc.moe/?server=netease&type=playlist&id=" + id, "netease", 60)
    ]);
  }

  // ---- 列表加载 ----
  function setLoading(on) { loadingMsg.hidden = !on; if (on) emptyMsg.hidden = true; }
  function showError(msg) { var e = $("errorMsg"); $("errorText").textContent = msg; e.hidden = false; }
  function hideError() { $("errorMsg").hidden = true; }
  function showList(title, list) {
    listTitle.textContent = title;
    currentList = list;
    setLoading(false);
    renderList(); renderBoards();
  }
  function loadView(v) {
    view = v;
    document.querySelectorAll(".nav-btn").forEach(function (x) { x.classList.toggle("is-active", x.dataset.view === v); });
    if (v === "fav") { showList("我的收藏", Object.keys(favs).map(function (id) { return registry[id] || favs[id]; })); return; }
    if (v === "demo") { showList("示例歌曲 · 原创演示", DEMO.slice()); return; }
    var chart = CHARTS[v]; if (!chart) return;
    var seq = ++reqSeq;
    listTitle.textContent = chart.title; setLoading(true); listEl.innerHTML = "";
    hideError();
    apiChart(v).then(function (list) {
      if (seq !== reqSeq) return;
      if (!list.length) throw new Error("empty");
      showList(chart.title, list);
    }).catch(function () {
      if (seq !== reqSeq) return;
      toast("榜单接口连不上，先看 12月14日 的榜单快照");
      showList(chart.title + "（12月14日快照）", snapshotList(v));
    });
  }
  function doSearch() {
    var q = searchInput.value.trim();
    if (!q) { toast("先输入歌名或歌手"); return; }
    view = "search";
    document.querySelectorAll(".nav-btn").forEach(function (x) { x.classList.remove("is-active"); });
    var seq = ++reqSeq;
    listTitle.textContent = "搜索「" + q + "」· " + SOURCE_NAMES[source];
    setLoading(true); listEl.innerHTML = "";
    hideError();
    var job = source === "all" ? apiSearchMerged(q) : apiSearch(q, source);
    job.then(function (list) {
      if (seq !== reqSeq) return;
      showList("搜索「" + q + "」· " + SOURCE_NAMES[source] + "（" + list.length + " 首）", list);
    }).catch(function () {
      if (seq !== reqSeq) return;
      setLoading(false); currentList = []; renderList();
      showError("音乐源连不上（网络问题），不是没搜到歌。检查网络后点重试。");
    });
  }

  // ---- 示例曲合成演奏 ----
  function midiFreq(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function eighth(t) { return 60 / t.bpm / 2; }
  function demoDuration(t) { var s = 0; t.notes.forEach(function (n) { s += n[1]; }); return s * eighth(t); }
  function ensureCtx() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }
  function stopSynth() {
    synthNodes.forEach(function (n) { try { n.osc.stop(); } catch (e) {} try { n.osc.disconnect(); } catch (e) {} });
    synthNodes = [];
    if (synthTimer) { clearInterval(synthTimer); synthTimer = null; }
  }
  function scheduleSynth(track, fromSec) {
    var c = ensureCtx(); stopSynth();
    var step = eighth(track), t0 = c.currentTime + 0.05, cursor = 0;
    var master = c.createGain(); master.gain.value = 0.5; master.connect(c.destination);
    track.notes.forEach(function (n, idx) {
      var start = cursor * step, dur = n[1] * step, end = start + dur; cursor += n[1];
      if (end <= fromSec) return;
      var at = t0 + Math.max(0, start - fromSec);
      var osc = c.createOscillator(), g = c.createGain();
      osc.type = track.wave; osc.frequency.value = midiFreq(n[0]);
      var vol = track.wave === "square" ? 0.10 : 0.22;
      g.gain.setValueAtTime(0.0001, at);
      g.gain.linearRampToValueAtTime(vol, at + 0.03);
      g.gain.setValueAtTime(vol, at + Math.max(0.03, dur - 0.08));
      g.gain.linearRampToValueAtTime(0.0001, at + dur);
      osc.connect(g); g.connect(master); osc.start(at); osc.stop(at + dur + 0.05);
      synthNodes.push({ osc: osc });
      if (idx % 4 === 0) {
        var b = c.createOscillator(), bg = c.createGain();
        b.type = "sine"; b.frequency.value = midiFreq(n[0] - 24);
        bg.gain.setValueAtTime(0.0001, at);
        bg.gain.linearRampToValueAtTime(0.07, at + 0.05);
        bg.gain.linearRampToValueAtTime(0.0001, at + Math.min(dur * 4, 1.6));
        b.connect(bg); bg.connect(master); b.start(at); b.stop(at + Math.min(dur * 4, 1.6) + 0.05);
        synthNodes.push({ osc: b });
      }
    });
    synthOffset = fromSec; synthStartAt = c.currentTime + 0.05;
    synthTimer = setInterval(tickProgress, 200);
  }
  function synthElapsed() { return (!ctx || !isPlaying) ? synthOffset : synthOffset + Math.max(0, ctx.currentTime - synthStartAt); }

  // ---- 播放 ----
  function coverHTML(t, cls) {
    if (t.pic) return '<div class="' + cls + ' has-pic"><img src="' + t.pic + '" alt="" loading="lazy" onerror="this.parentNode.classList.remove(\'has-pic\');this.remove()" /></div>';
    return '<div class="' + cls + '" style="background:linear-gradient(135deg,hsl(' + (t.hue || 210) + ',70%,55%),hsl(' + (((t.hue || 210) + 40) % 360) + ',70%,40%))">' + escapeHtml((t.title || "♪").slice(0, 1)) + "</div>";
  }
  function escapeHtml(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function setNow(t) {
    $("nowTitle").textContent = t ? t.title : "还没播放 · 点一首歌开始";
    $("nowArtist").textContent = t ? (t.artist + (t.source ? " · " + SOURCE_NAMES[t.source] : t.kind === "file" ? " · 本地歌曲" : " · 示例歌曲")) : "搜一首歌，或点推荐里的歌曲";
    var cov = $("nowCover");
    if (t && t.pic) { cov.className = "cover has-pic"; cov.innerHTML = '<img src="' + t.pic + '" alt="" onerror="this.remove()" />'; cov.style.cssText = ""; }
    else { cov.className = "cover"; cov.textContent = t ? t.title.slice(0, 1) : "♪"; cov.style.cssText = t ? "background:linear-gradient(135deg,hsl(" + (t.hue || 210) + ",70%,55%),hsl(" + (((t.hue || 210) + 40) % 360) + ",70%,40%))" : ""; }
    updateFavBtn();
  }
  function updateFavBtn() { $("nowFav").textContent = currentId && favs[currentId] ? "♥" : "♡"; }
  function stopAll() { stopSynth(); try { audio.pause(); } catch (e) {} isPlaying = false; }
  var playAttempt = 0, currentOpts = {};
  function playTrack(id, fromSec, opts) {
    opts = opts || {}; currentOpts = opts;
    var t = registry[id]; if (!t) return;
    stopAll();
    currentId = id;
    plays[id] = (plays[id] || 0) + 1; saveJSON("mmb_plays", plays);
    setNow(t);
    loadLyrics(t);
    if (t.kind === "demo") {
      scheduleSynth(t, fromSec || 0);
      $("durTime").textContent = fmt(demoDuration(t));
      isPlaying = true; $("playBtn").textContent = "⏸";
    } else {
      var attempt = ++playAttempt;
      audio.src = t.url;
      audio.volume = $("volume").value / 100;
      var p = audio.play();
      if (p) p.catch(function (err) {
        if (attempt !== playAttempt || currentId !== id) return;
        if (err && err.name === "NotAllowedError") { isPlaying = false; $("playBtn").textContent = "▶"; toast("点播放按钮开始播放"); return; }
        handlePlayFailure(t, opts);
      });
      isPlaying = true; $("playBtn").textContent = "⏸";
    }
    renderList(); renderBoards();
  }
  function pauseTrack() {
    var t = registry[currentId];
    if (t && t.kind === "demo") synthOffset = synthElapsed();
    stopAll(); $("playBtn").textContent = "▶"; tickProgress();
  }
  function togglePlay() {
    if (!currentId) { if (currentList[0]) playTrack(currentList[0].id, 0); return; }
    if (isPlaying) { pauseTrack(); return; }
    var t = registry[currentId];
    if (t.kind === "demo") scheduleSynth(t, synthOffset || 0);
    else { var p = audio.play(); if (p) p.catch(function () { toast("该歌曲暂无可播放音源"); }); }
    isPlaying = true; $("playBtn").textContent = "⏸";
  }
  function stepTrack(dir, auto) {
    var list = currentList.length ? currentList : DEMO;
    if (!list.length) return;
    var i = list.findIndex(function (x) { return x.id === currentId; });
    var next;
    if (mode === "随机" && dir > 0) next = list[Math.floor(Math.random() * list.length)];
    else if (mode === "循环" && auto) next = list[i < 0 ? 0 : i];
    else next = list[(i + dir + list.length) % list.length];
    playTrack(next.id, 0);
  }
  audio.addEventListener("ended", function () { stepTrack(1, true); });
  var failureGuard = {};
  function handlePlayFailure(t, opts) {
    opts = opts || {};
    var guardKey = t.id + "|" + (opts.triedAltUrl ? 1 : 0) + "|" + (opts.triedAlt ? 1 : 0) + "|" + (opts.triedCross ? 1 : 0);
    if (failureGuard[guardKey]) return;
    failureGuard[guardKey] = true;
    // 1) 同源备用直链（网易云 outer/url）
    if (!opts.triedAltUrl && t.altUrl && audio.src !== t.altUrl) {
      var attempt = ++playAttempt;
      audio.src = t.altUrl;
      var p = audio.play();
      if (p) p.catch(function () { if (attempt === playAttempt && currentId === t.id) handlePlayFailure(t, { triedAltUrl: true, triedAlt: opts.triedAlt, triedCross: opts.triedCross }); });
      return;
    }
    // 2) 合并搜索时已配对的另一源同名版本
    if (!opts.triedAlt && t.alt && registry[t.alt.id]) {
      toast("原版需会员，已切换" + SOURCE_NAMES[t.alt.source] + "免费版");
      playTrack(t.alt.id, 0, { triedAlt: true, triedCross: opts.triedCross });
      return;
    }
    // 3) 跨源现搜同名同歌手免费版
    if (!opts.triedCross && (t.source === "netease" || t.source === "kuwo")) {
      var other = t.source === "netease" ? "kuwo" : "netease";
      toast("原版需会员，正在找" + SOURCE_NAMES[other] + "免费版…");
      apiSearch(t.title + " " + String(t.artist || "").split(/[/、,&+]/)[0], other).then(function (list) {
        if (currentId !== t.id) return;
        var k = normKey(t.title, t.artist);
        var match = list.filter(function (x) { return normKey(x.title, x.artist) === k; })[0] || list[0];
        if (match) {
          toast("原版需会员，已切换" + SOURCE_NAMES[other] + "免费版");
          playTrack(match.id, 0, { triedAlt: true, triedCross: true });
        } else { playDeadEnd(t); }
      }).catch(function () { if (currentId === t.id) playDeadEnd(t); });
      return;
    }
    playDeadEnd(t);
  }
  function playDeadEnd(t) {
    isPlaying = false; $("playBtn").textContent = "▶";
    toast("《" + t.title + "》暂无免费音源（可能需 VIP），点下一首试试");
  }
  audio.addEventListener("error", function () {
    var t = currentId && registry[currentId];
    if (!t || t.kind !== "online" || !audio.src) return;
    var o = { triedAlt: currentOpts.triedAlt, triedCross: currentOpts.triedCross,
              triedAltUrl: currentOpts.triedAltUrl || !!(t.altUrl && audio.src === t.altUrl) };
    handlePlayFailure(t, o);
  });
  audio.addEventListener("loadedmetadata", function () { $("durTime").textContent = fmt(audio.duration); });
  audio.addEventListener("timeupdate", tickProgress);
  function tickProgress() {
    var t = registry[currentId];
    if (!t) { $("seek").value = 0; $("curTime").textContent = "00:00"; return; }
    var dur, cur;
    if (t.kind === "demo") { dur = demoDuration(t); cur = synthElapsed(); if (isPlaying && cur >= dur) { stepTrack(1, true); return; } }
    else { dur = audio.duration || 0; cur = audio.currentTime || 0; }
    $("curTime").textContent = fmt(cur);
    if (dur) $("durTime").textContent = fmt(dur);
    $("seek").value = dur > 0 ? cur / dur * 100 : 0;
    highlightLyric(cur);
  }

  // ---- 歌词 ----
  function loadLyrics(t) {
    lyricLines = [];
    var box = $("lyricBox"); box.innerHTML = "";
    if (!t.lrc) { if (!$("lyricCard").hidden) box.innerHTML = '<p class="lyric-empty">这首歌没有歌词</p>'; return; }
    fetch(t.lrc).then(function (r) { return r.text(); }).then(function (text) {
      if (currentId !== t.id) return;
      lyricLines = parseLrc(text);
      box.innerHTML = lyricLines.length
        ? lyricLines.map(function (l, i) { return '<p data-i="' + i + '">' + escapeHtml(l.text) + "</p>"; }).join("")
        : '<p class="lyric-empty">这首歌没有歌词</p>';
    }).catch(function () { box.innerHTML = '<p class="lyric-empty">歌词加载失败</p>'; });
  }
  function parseLrc(text) {
    var out = [];
    String(text).split(/\r?\n/).forEach(function (line) {
      var m = /\[(\d+):(\d+(?:\.\d+)?)\](.*)/.exec(line);
      if (m && m[3].trim()) out.push({ time: (+m[1]) * 60 + (+m[2]), text: m[3].trim() });
    });
    return out.sort(function (a, b) { return a.time - b.time; });
  }
  function highlightLyric(cur) {
    if (!lyricLines.length || $("lyricCard").hidden) return;
    var idx = -1;
    for (var i = 0; i < lyricLines.length; i++) { if (lyricLines[i].time <= cur) idx = i; else break; }
    var ps = $("lyricBox").querySelectorAll("p");
    ps.forEach(function (p, i) { p.classList.toggle("on", i === idx); });
    if (idx >= 0 && ps[idx]) ps[idx].scrollIntoView({ block: "center", behavior: "smooth" });
  }

  // ---- 渲染 ----
  function renderList() {
    var list = currentList;
    emptyMsg.hidden = list.length > 0 || !loadingMsg.hidden;
    listEl.innerHTML = "";
    list.forEach(function (t, i) {
      var li = document.createElement("li");
      li.className = "track" + (t.id === currentId ? " is-playing" : "");
      var badge = t.source ? '<span class="badge">' + SOURCE_NAMES[t.source] + (t.alt ? "+" + SOURCE_NAMES[t.alt.source] : "") + "</span>" + (t.vip ? '<span class="badge vip">VIP</span>' : "") : t.kind === "demo" ? '<span class="badge demo">示例</span>' : "";
      li.innerHTML =
        (batchMode ? '<input type="checkbox" class="check" ' + (selected[t.id] ? "checked" : "") + ' aria-label="选择" />' : "") +
        ((view === "rank" || view === "recommend" || view === "recent") ? '<span class="rank">' + (i + 1) + "</span>" : "") +
        coverHTML(t, "cover") +
        '<div class="meta"><p class="t"></p><p class="a"></p></div>' + badge +
        '<button type="button" class="fav-btn' + (favs[t.id] ? " fav-on" : "") + '">' + (favs[t.id] ? "♥" : "♡") + "</button>" +
        '<button type="button" class="play-btn">' + (t.id === currentId && isPlaying ? "⏸" : "▶") + "</button>";
      li.querySelector(".t").textContent = t.title;
      li.querySelector(".a").textContent = t.artist + (t.album ? " · " + t.album : "");
      li.querySelector(".play-btn").addEventListener("click", function () {
        if (t.id === currentId && isPlaying) pauseTrack(); else playTrack(t.id, 0);
      });
      li.querySelector(".meta").addEventListener("click", function () { playTrack(t.id, 0); });
      li.querySelector(".fav-btn").addEventListener("click", function () { toggleFav(t); });
      if (batchMode) li.querySelector(".check").addEventListener("change", function (e) {
        if (e.target.checked) selected[t.id] = true; else delete selected[t.id];
        updateBatchBar();
      });
      listEl.appendChild(li);
    });
  }
  function toggleFav(t) {
    if (favs[t.id]) delete favs[t.id]; else favs[t.id] = snapshot(t);
    saveJSON("mmb_favs_v2", favs); updateFavBtn();
    if (view === "fav") loadView("fav"); else renderList();
  }
  function renderBoards() {
    var sb = $("searchBoard"); sb.innerHTML = "";
    HOT_SEARCH.forEach(function (w, i) {
      var li = document.createElement("li");
      li.innerHTML = "<b></b>"; li.querySelector("b").textContent = (i + 1) + " " + w;
      li.addEventListener("click", function () { searchInput.value = w; doSearch(); });
      sb.appendChild(li);
    });
    var pb = $("playBoard"); pb.innerHTML = "";
    var ranked = Object.keys(plays).filter(function (id) { return registry[id]; })
      .sort(function (a, b) { return plays[b] - plays[a]; }).slice(0, 6);
    if (!ranked.length) { pb.innerHTML = '<li class="board-empty">还没听过歌，点一首开始</li>'; return; }
    ranked.forEach(function (id, i) {
      var t = registry[id], li = document.createElement("li");
      li.innerHTML = "<b></b>";
      li.querySelector("b").textContent = (i + 1) + " " + t.title + " - " + t.artist + "（" + plays[id] + "次）";
      li.addEventListener("click", function () { playTrack(id, 0); });
      pb.appendChild(li);
    });
  }
  function updateBatchBar() {
    $("batchCount").textContent = "已选 " + Object.keys(selected).length + " 首";
    $("batchBar").hidden = !batchMode;
  }

  // ---- 事件 ----
  document.querySelectorAll(".nav-btn").forEach(function (b) {
    b.addEventListener("click", function () { loadView(b.dataset.view); });
  });
  document.querySelectorAll(".src-btn[data-source]").forEach(function (b) {
    b.addEventListener("click", function () {
      source = b.dataset.source;
      document.querySelectorAll(".src-btn[data-source]").forEach(function (x) { x.classList.toggle("is-active", x === b); });
      if (searchInput.value.trim()) doSearch();
      else toast(source === "all" ? "已切换到全部来源（网易云+酷我合并搜）" : "已切换到" + SOURCE_NAMES[source] + "，搜一首试试");
    });
  });
  $("demoBtn").addEventListener("click", function () { loadView("demo"); });
  $("searchBtn").addEventListener("click", doSearch);
  $("retryBtn").addEventListener("click", function () { if (view === "search") doSearch(); else loadView(view); });
  searchInput.addEventListener("keydown", function (e) { if (e.key === "Enter") doSearch(); });
  var debounce = null;
  searchInput.addEventListener("input", function () {
    clearTimeout(debounce);
    if (searchInput.value.trim().length >= 2) debounce = setTimeout(doSearch, 800);
  });
  document.querySelectorAll(".chip").forEach(function (c) {
    c.addEventListener("click", function () { searchInput.value = c.dataset.q; doSearch(); });
  });
  $("playBtn").addEventListener("click", togglePlay);
  $("nextBtn").addEventListener("click", function () { stepTrack(1, false); });
  $("prevBtn").addEventListener("click", function () { stepTrack(-1, false); });
  $("modeBtn").addEventListener("click", function () {
    mode = mode === "顺序" ? "循环" : mode === "循环" ? "随机" : "顺序";
    $("modeBtn").textContent = mode;
  });
  $("lyricBtn").addEventListener("click", function () {
    var card = $("lyricCard");
    card.hidden = !card.hidden;
    if (!card.hidden) {
      var t = registry[currentId];
      if (t && !lyricLines.length) loadLyrics(t);
      if (!t) $("lyricBox").innerHTML = '<p class="lyric-empty">先播一首歌，这里显示歌词</p>';
      card.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  });
  $("nowFav").addEventListener("click", function () { if (currentId && registry[currentId]) toggleFav(registry[currentId]); });
  $("shuffleBtn").addEventListener("click", function () {
    if (!currentList.length) return;
    playTrack(currentList[Math.floor(Math.random() * currentList.length)].id, 0);
  });
  $("seek").addEventListener("input", function () {
    var t = registry[currentId]; if (!t) return;
    if (t.kind === "demo") {
      var sec = $("seek").value / 100 * demoDuration(t);
      if (isPlaying) scheduleSynth(t, sec); else synthOffset = sec;
    } else if (audio.duration) audio.currentTime = $("seek").value / 100 * audio.duration;
    tickProgress();
  });
  $("volume").addEventListener("input", function () { audio.volume = $("volume").value / 100; });
  $("batchBtn").addEventListener("click", function () {
    batchMode = !batchMode; selected = {};
    $("batchBtn").textContent = batchMode ? "退出批量" : "批量管理";
    updateBatchBar(); renderList();
  });
  $("batchCancel").addEventListener("click", function () {
    batchMode = false; selected = {}; $("batchBtn").textContent = "批量管理"; updateBatchBar(); renderList();
  });
  $("batchFav").addEventListener("click", function () {
    Object.keys(selected).forEach(function (id) { if (registry[id]) favs[id] = snapshot(registry[id]); });
    saveJSON("mmb_favs_v2", favs); renderList(); toast("已收藏选中歌曲");
  });
  $("batchExport").addEventListener("click", function () {
    var ids = Object.keys(selected); if (!ids.length) { toast("先勾选歌曲"); return; }
    var lines = ["#EXTM3U", "# 由我的音乐宝导出"];
    ids.forEach(function (id) { var t = registry[id]; if (t) lines.push("#EXTINF:-1," + t.title + " - " + t.artist, t.title); });
    var blob = new Blob([lines.join("\n")], { type: "audio/x-mpegurl" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "我的歌单.m3u"; a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  });
  $("fileInput").addEventListener("change", function (e) {
    var files = Array.prototype.slice.call(e.target.files || []);
    var added = files.map(function (f) {
      var t = { id: "file-" + Date.now() + "-" + Math.floor(Math.random() * 1e6), kind: "file",
        url: URL.createObjectURL(f), title: f.name.replace(/\.[^.]+$/, ""), artist: "本地歌曲",
        hue: Math.floor(Math.random() * 360) };
      registry[t.id] = t; return t;
    });
    e.target.value = "";
    if (added.length) { view = "search"; showList("本地歌曲（本次打开有效）", added); }
  });

  setNow(null);
  renderBoards();
  loadView("recommend");
})();
