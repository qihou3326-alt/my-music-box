// 我的音乐宝 · 纯前端个人音乐盒
// 内置曲目是原创演示旋律，由 Web Audio 直接合成演奏，不含任何版权歌曲；
// 用户自己添加的本地音频只在本次页面里播放，不会上传。
(function () {
  "use strict";

  var $ = function (id) { return document.getElementById(id); };
  var listEl = $("trackList"), searchInput = $("searchInput"), listTitle = $("listTitle");
  var emptyMsg = $("emptyMsg");

  // ---- 原创演示曲：[midi 音高, 长度（八分音符个数）] ----
  var DEMO = [
    { id: "demo-1", title: "云海晨光", artist: "原创演示 · 清晨", tag: "治愈 纯音乐 抖音热歌", hue: 20, bpm: 112, wave: "triangle",
      notes: [[72,1],[76,1],[79,2],[76,1],[74,1],[72,2],[74,1],[76,1],[79,1],[81,1],[79,2],[76,2],[74,1],[72,1],[74,2],[67,2]], added: "2026-11-29" },
    { id: "demo-2", title: "山间小径", artist: "原创演示 · 民谣", tag: "民谣 治愈 车载", hue: 150, bpm: 100, wave: "triangle",
      notes: [[67,1],[69,1],[71,1],[72,2],[71,1],[69,1],[67,2],[64,2],[67,1],[69,1],[71,1],[74,1],[71,2],[69,2],[67,2],[64,2]], added: "2026-11-29" },
    { id: "demo-3", title: "海边晚风", artist: "原创演示 · 夜晚", tag: "夜晚 纯音乐 治愈", hue: 200, bpm: 88, wave: "sine",
      notes: [[69,2],[72,1],[74,1],[76,2],[74,1],[72,1],[69,2],[67,2],[69,1],[71,1],[72,2],[71,1],[69,2],[67,4]], added: "2026-11-28" },
    { id: "demo-4", title: "森林雨后", artist: "原创演示 · 清新", tag: "纯音乐 治愈", hue: 120, bpm: 120, wave: "triangle",
      notes: [[76,1],[74,1],[72,1],[74,1],[76,2],[79,1],[76,1],[74,2],[72,1],[74,1],[76,1],[79,2],[81,1],[79,2],[76,4]], added: "2026-11-28" },
    { id: "demo-5", title: "雪夜星光", artist: "原创演示 · 夜晚", tag: "夜晚 纯音乐", hue: 260, bpm: 76, wave: "sine",
      notes: [[72,2],[79,2],[76,2],[74,2],[72,2],[71,2],[69,2],[67,4],[69,2],[72,2],[74,2],[76,4]], added: "2026-11-27" },
    { id: "demo-6", title: "城市霓虹", artist: "原创演示 · 车载", tag: "车载 抖音热歌 夜晚", hue: 330, bpm: 128, wave: "square",
      notes: [[64,1],[64,1],[67,1],[69,1],[71,2],[69,1],[67,1],[64,2],[62,1],[64,1],[67,1],[69,2],[71,1],[69,1],[67,2],[64,2]], added: "2026-11-27" }
  ];

  var HOT_SEARCH = ["抖音热歌", "治愈", "纯音乐", "车载", "夜晚", "民谣"];

  var tracks = DEMO.slice();
  var view = "recommend";
  var query = "";
  var batchMode = false;
  var selected = {};
  var favs = loadJSON("mmb_favs", {});
  var plays = loadJSON("mmb_plays", {});
  var mode = "顺序"; // 顺序 / 循环 / 随机

  // ---- 播放状态 ----
  var audio = new Audio();
  audio.preload = "metadata";
  var currentId = null;
  var isPlaying = false;
  var ctx = null, synthNodes = [], synthTimer = null;
  var synthOffset = 0, synthStartAt = 0; // synthOffset: 秒；synthStartAt: ctx.currentTime

  function loadJSON(key, fallback) {
    try { var v = JSON.parse(localStorage.getItem(key) || "null"); return v && typeof v === "object" ? v : fallback; }
    catch (e) { return fallback; }
  }
  function saveJSON(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} }
  function midiFreq(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function eighth(track) { return 60 / track.bpm / 2; }
  function trackDuration(t) {
    if (t.kind === "file") return t.duration || 0;
    var total = 0; t.notes.forEach(function (n) { total += n[1]; });
    return total * eighth(t);
  }
  function fmt(s) {
    if (!isFinite(s) || s <= 0) return "00:00";
    var m = Math.floor(s / 60), ss = Math.floor(s % 60);
    return (m < 10 ? "0" : "") + m + ":" + (ss < 10 ? "0" : "") + ss;
  }
  function byId(id) { for (var i = 0; i < tracks.length; i++) if (tracks[i].id === id) return tracks[i]; return null; }
  function coverStyle(t) { return "background: linear-gradient(135deg, hsl(" + t.hue + ",70%,55%), hsl(" + ((t.hue + 40) % 360) + ",70%,40%))"; }

  // ---- 合成演奏（演示曲） ----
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
    ensureCtx();
    stopSynth();
    var c = ensureCtx(), step = eighth(track), t0 = c.currentTime + 0.05;
    var master = c.createGain(); master.gain.value = 0.5; master.connect(c.destination);
    var cursor = 0;
    track.notes.forEach(function (n, idx) {
      var start = cursor * step, dur = n[1] * step, end = start + dur;
      cursor += n[1];
      if (end <= fromSec) return;
      var at = t0 + Math.max(0, start - fromSec);
      var osc = c.createOscillator(), g = c.createGain();
      osc.type = track.wave; osc.frequency.value = midiFreq(n[0]);
      var vol = track.wave === "square" ? 0.10 : 0.22;
      g.gain.setValueAtTime(0.0001, at);
      g.gain.linearRampToValueAtTime(vol, at + 0.03);
      g.gain.setValueAtTime(vol, at + Math.max(0.03, dur - 0.08));
      g.gain.linearRampToValueAtTime(0.0001, at + dur);
      osc.connect(g); g.connect(master);
      osc.start(at); osc.stop(at + dur + 0.05);
      synthNodes.push({ osc: osc, idx: idx });
      // 每 8 个八分音符加一个低音根音垫底
      if (idx % 4 === 0) {
        var b = c.createOscillator(), bg = c.createGain();
        b.type = "sine"; b.frequency.value = midiFreq(n[0] - 24);
        bg.gain.setValueAtTime(0.0001, at);
        bg.gain.linearRampToValueAtTime(0.07, at + 0.05);
        bg.gain.linearRampToValueAtTime(0.0001, at + Math.min(dur * 4, 1.6));
        b.connect(bg); bg.connect(master);
        b.start(at); b.stop(at + Math.min(dur * 4, 1.6) + 0.05);
        synthNodes.push({ osc: b, idx: idx });
      }
    });
    synthOffset = fromSec; synthStartAt = c.currentTime + 0.05;
    synthTimer = setInterval(tickProgress, 200);
  }
  function synthElapsed() {
    if (!ctx || !isPlaying) return synthOffset;
    return synthOffset + Math.max(0, ctx.currentTime - synthStartAt);
  }

  // ---- 播放控制 ----
  function setNow(t) {
    $("nowTitle").textContent = t ? t.title : "还没播放 · 点一首歌开始";
    $("nowArtist").textContent = t ? (t.artist + (t.kind === "file" ? " · 本地歌曲" : " · 点击可播放")) : "内置演示曲可直接播";
    $("nowCover").textContent = t ? t.title.slice(0, 1) : "♪";
    $("nowCover").style.cssText = t ? coverStyle(t) : "";
    updateFavBtn();
    $("durTime").textContent = t ? fmt(trackDuration(t)) : "00:00";
  }
  function updateFavBtn() {
    $("nowFav").textContent = currentId && favs[currentId] ? "♥" : "♡";
  }
  function playTrack(id, fromSec) {
    var t = byId(id); if (!t) return;
    stopAll();
    currentId = id;
    plays[id] = (plays[id] || 0) + 1; saveJSON("mmb_plays", plays);
    setNow(t);
    if (t.kind === "file") {
      audio.src = t.url;
      audio.currentTime = fromSec || 0;
      audio.play().catch(function () {});
    } else {
      scheduleSynth(t, fromSec || 0);
    }
    isPlaying = true;
    $("playBtn").textContent = "⏸";
    renderList(); renderBoards();
  }
  function stopAll() {
    stopSynth();
    try { audio.pause(); } catch (e) {}
    isPlaying = false;
  }
  function pauseTrack() {
    var t = byId(currentId);
    if (t && t.kind !== "file") synthOffset = synthElapsed();
    stopAll();
    $("playBtn").textContent = "▶";
    tickProgress();
  }
  function togglePlay() {
    if (!currentId) { var first = visibleTracks()[0]; if (first) playTrack(first.id, 0); return; }
    if (isPlaying) pauseTrack();
    else {
      var t = byId(currentId);
      if (t.kind === "file") { audio.play().catch(function () {}); isPlaying = true; }
      else scheduleSynth(t, synthOffset || 0);
      isPlaying = true; $("playBtn").textContent = "⏸";
    }
  }
  function nextTrack(auto) {
    var list = visibleTracks();
    if (!list.length) return;
    var i = list.findIndex(function (x) { return x.id === currentId; });
    var next;
    if (mode === "随机") next = list[Math.floor(Math.random() * list.length)];
    else if (mode === "循环" && auto) next = list[i < 0 ? 0 : i];
    else next = list[(i + 1) % list.length];
    playTrack(next.id, 0);
  }
  function prevTrack() {
    var list = visibleTracks();
    if (!list.length) return;
    var i = list.findIndex(function (x) { return x.id === currentId; });
    playTrack(list[(i - 1 + list.length) % list.length].id, 0);
  }
  audio.addEventListener("ended", function () { nextTrack(true); });
  audio.addEventListener("loadedmetadata", function () {
    var t = byId(currentId);
    if (t && t.kind === "file") { t.duration = audio.duration; $("durTime").textContent = fmt(audio.duration); }
  });
  audio.addEventListener("timeupdate", tickProgress);

  function tickProgress() {
    var t = byId(currentId); if (!t) { $("seek").value = 0; $("curTime").textContent = "00:00"; return; }
    var dur = trackDuration(t), cur;
    if (t.kind === "file") cur = audio.currentTime || 0;
    else { cur = synthElapsed(); if (isPlaying && cur >= dur) { nextTrack(true); return; } }
    $("curTime").textContent = fmt(cur);
    $("seek").value = dur > 0 ? (cur / dur * 100) : 0;
  }

  // ---- 列表渲染 ----
  function visibleTracks() {
    var q = query.trim();
    var base = tracks.slice();
    if (view === "fav") base = base.filter(function (t) { return favs[t.id]; });
    if (view === "rank") base.sort(function (a, b) { return (plays[b.id] || 0) - (plays[a.id] || 0); });
    if (view === "recent") base.sort(function (a, b) { return (b.added || "") < (a.added || "") ? -1 : 1; });
    if (q) base = base.filter(function (t) { return (t.title + " " + t.artist + " " + t.tag).indexOf(q) !== -1; });
    return base;
  }
  function renderList() {
    var list = visibleTracks();
    listTitle.textContent = { recommend: "推荐", rank: "排行榜", recent: "最近更新", fav: "我的收藏" }[view] || "推荐";
    emptyMsg.hidden = list.length > 0;
    listEl.innerHTML = "";
    list.forEach(function (t, i) {
      var li = document.createElement("li");
      li.className = "track" + (t.id === currentId ? " is-playing" : "");
      var rankHtml = view === "rank" ? '<span class="rank">' + (i + 1) + "</span>" : "";
      var checkHtml = batchMode ? '<input type="checkbox" class="check" ' + (selected[t.id] ? "checked" : "") + ' aria-label="选择" />' : "";
      li.innerHTML = checkHtml + rankHtml +
        '<div class="cover" style="' + coverStyle(t) + '">' + t.title.slice(0, 1) + "</div>" +
        '<div class="meta"><p class="t"></p><p class="a"></p></div>' +
        '<span class="plays">' + (plays[t.id] || 0) + " 次播放</span>" +
        '<button type="button" class="fav-btn' + (favs[t.id] ? " fav-on" : "") + '">' + (favs[t.id] ? "♥ 已收藏" : "♡ 收藏") + "</button>" +
        '<button type="button" class="play-btn">' + (t.id === currentId && isPlaying ? "⏸ 暂停" : "▶ 播放") + "</button>";
      li.querySelector(".t").textContent = t.title;
      li.querySelector(".a").textContent = t.artist + " · " + (t.added || "");
      li.querySelector(".play-btn").addEventListener("click", function () {
        if (t.id === currentId && isPlaying) pauseTrack(); else playTrack(t.id, 0);
      });
      li.querySelector(".fav-btn").addEventListener("click", function () {
        if (favs[t.id]) delete favs[t.id]; else favs[t.id] = true;
        saveJSON("mmb_favs", favs); updateFavBtn(); renderList(); renderBoards();
      });
      if (batchMode) {
        li.querySelector(".check").addEventListener("change", function (e) {
          if (e.target.checked) selected[t.id] = true; else delete selected[t.id];
          updateBatchBar();
        });
      }
      listEl.appendChild(li);
    });
  }
  function renderBoards() {
    var sb = $("searchBoard"); sb.innerHTML = "";
    HOT_SEARCH.forEach(function (w, i) {
      var li = document.createElement("li");
      li.innerHTML = "<b></b> <span></span>";
      li.querySelector("b").textContent = (i + 1) + " " + w;
      li.addEventListener("click", function () { searchInput.value = w; query = w; renderList(); });
      sb.appendChild(li);
    });
    var pb = $("playBoard"); pb.innerHTML = "";
    var ranked = tracks.slice().sort(function (a, b) { return (plays[b.id] || 0) - (plays[a.id] || 0); }).slice(0, 5);
    ranked.forEach(function (t, i) {
      var li = document.createElement("li");
      li.innerHTML = "<b></b>";
      li.querySelector("b").textContent = (i + 1) + " " + t.title + " - " + t.artist + "（" + (plays[t.id] || 0) + "次）";
      li.addEventListener("click", function () { playTrack(t.id, 0); });
      pb.appendChild(li);
    });
  }
  function updateBatchBar() {
    var n = Object.keys(selected).length;
    $("batchCount").textContent = "已选 " + n + " 首";
    $("batchBar").hidden = !batchMode;
  }

  // ---- 事件 ----
  document.querySelectorAll(".nav-btn").forEach(function (b) {
    b.addEventListener("click", function () {
      document.querySelectorAll(".nav-btn").forEach(function (x) { x.classList.remove("is-active"); });
      b.classList.add("is-active"); view = b.dataset.view; renderList();
    });
  });
  function doSearch() { query = searchInput.value; renderList(); }
  $("searchBtn").addEventListener("click", doSearch);
  searchInput.addEventListener("input", doSearch);
  document.querySelectorAll(".chip").forEach(function (c) {
    c.addEventListener("click", function () { searchInput.value = c.dataset.q; query = c.dataset.q; renderList(); });
  });
  $("playBtn").addEventListener("click", togglePlay);
  $("nextBtn").addEventListener("click", function () { nextTrack(false); });
  $("prevBtn").addEventListener("click", prevTrack);
  $("modeBtn").addEventListener("click", function () {
    mode = mode === "顺序" ? "循环" : mode === "循环" ? "随机" : "顺序";
    $("modeBtn").textContent = mode;
  });
  $("nowFav").addEventListener("click", function () {
    if (!currentId) return;
    if (favs[currentId]) delete favs[currentId]; else favs[currentId] = true;
    saveJSON("mmb_favs", favs); updateFavBtn(); renderList();
  });
  $("shuffleBtn").addEventListener("click", function () {
    var list = visibleTracks(); if (!list.length) return;
    playTrack(list[Math.floor(Math.random() * list.length)].id, 0);
  });
  $("seek").addEventListener("input", function () {
    var t = byId(currentId); if (!t) return;
    var dur = trackDuration(t); if (!dur) return;
    var sec = $("seek").value / 100 * dur;
    if (t.kind === "file") { audio.currentTime = sec; }
    else { if (isPlaying) scheduleSynth(t, sec); else synthOffset = sec; }
    tickProgress();
  });
  $("batchBtn").addEventListener("click", function () {
    batchMode = !batchMode; selected = {};
    $("batchBtn").textContent = batchMode ? "退出批量" : "批量管理";
    updateBatchBar(); renderList();
  });
  $("batchCancel").addEventListener("click", function () {
    batchMode = false; selected = {}; $("batchBtn").textContent = "批量管理"; updateBatchBar(); renderList();
  });
  $("batchFav").addEventListener("click", function () {
    Object.keys(selected).forEach(function (id) { favs[id] = true; });
    saveJSON("mmb_favs", favs); renderList(); renderBoards();
  });
  $("batchExport").addEventListener("click", function () {
    var ids = Object.keys(selected); if (!ids.length) return;
    var lines = ["#EXTM3U", "# 由我的音乐宝导出"];
    ids.forEach(function (id) { var t = byId(id); if (t) lines.push("#EXTINF:-1," + t.title + " - " + t.artist, t.title); });
    var blob = new Blob([lines.join("\n")], { type: "audio/x-mpegurl" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "我的歌单.m3u"; a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  });
  $("fileInput").addEventListener("change", function (e) {
    var files = Array.prototype.slice.call(e.target.files || []);
    var today = new Date().toISOString().slice(0, 10);
    files.forEach(function (f) {
      tracks.push({
        id: "file-" + Date.now() + "-" + Math.floor(Math.random() * 1e6),
        kind: "file", url: URL.createObjectURL(f),
        title: f.name.replace(/\.[^.]+$/, ""), artist: "本地歌曲",
        tag: "本地 " + f.name, hue: Math.floor(Math.random() * 360),
        added: today, duration: 0
      });
    });
    e.target.value = "";
    if (files.length) { view = "recent"; renderList(); renderBoards(); }
  });

  setNow(null);
  renderList();
  renderBoards();
})();
