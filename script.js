(function () {
  "use strict";

  /* ================= the zine: leaves that turn ================= */
  var book = document.getElementById("book");
  var stage = document.getElementById("stage");
  var PAGES = Array.prototype.slice.call(book.querySelectorAll(".pg"));
  var NP = PAGES.length;
  var countEl = document.getElementById("count");
  var backBtn = document.getElementById("back");
  var fwdBtn = document.getElementById("fwd");

  var single = false, leaves = [], s = 0, zc = 0, unders = {};
  var musicStarted = false;

  function wantSingle() {
    var w = window.innerWidth, h = window.innerHeight;
    return w < 860 || w / h < 1.12;
  }

  function face(cls, page) {
    var f = document.createElement("div");
    f.className = "face " + cls;
    if (page) f.appendChild(page);
    var sh = document.createElement("div");
    sh.className = "shade";
    f.appendChild(sh);
    return f;
  }

  function build(keepPage) {
    single = wantSingle();
    book.classList.toggle("single", single);
    PAGES.forEach(function (p) { if (p.parentNode) p.parentNode.removeChild(p); });
    book.innerHTML = "";
    unders.l = document.createElement("div"); unders.l.className = "under l";
    unders.r = document.createElement("div"); unders.r.className = "under r";
    book.appendChild(unders.l); book.appendChild(unders.r);
    leaves = [];
    var nl = single ? NP : Math.ceil(NP / 2);
    for (var i = 0; i < nl; i++) {
      var leaf = document.createElement("div");
      leaf.className = "leaf";
      var fp = single ? PAGES[i] : PAGES[2 * i];
      var bp = single ? null : PAGES[2 * i + 1];
      leaf.appendChild(face("front", fp));
      leaf.appendChild(face("back", bp || null));
      leaf.addEventListener("transitionend", onEnd);
      book.appendChild(leaf);
      leaves.push(leaf);
    }
    book.classList.add("ready");
    s = stateFor(keepPage || 1);
    leaves.forEach(function (lf, i) { lf.style.transition = "none"; });
    layout();
    void book.offsetWidth;
    leaves.forEach(function (lf) { lf.style.transition = ""; });
    fit();
  }

  function stateFor(p) {
    p = Math.max(1, Math.min(NP, p));
    if (single) return p - 1;
    var li = Math.floor((p - 1) / 2);
    return (p - 1) % 2 === 0 ? li : li + 1;
  }
  function firstVisiblePage() {
    if (single) return s + 1;
    return s === 0 ? 1 : 2 * s;
  }

  function restZ(i) { return i < s ? i + 1 : leaves.length - i; }

  function layout() {
    var L = leaves.length;
    leaves.forEach(function (lf, i) {
      var fl = i < s;
      lf.classList.toggle("flipped", fl);
      if (!lf.classList.contains("turning")) lf.style.zIndex = restZ(i);
      if (single) {
        if (!fl) lf.classList.remove("gone");
        lf.style.visibility = (fl && !lf.classList.contains("turning")) ? "hidden" : "";
      }
      var front = lf.children[0], back = lf.children[1];
      var showFront = (i === s), showBack = (!single && i === s - 1);
      setInert(front, !showFront);
      setInert(back, !showBack);
    });
    unders.l.hidden = single || s === 0;
    unders.r.hidden = s >= L;
    fit();
    var n = firstVisiblePage();
    countEl.textContent = single || s === 0 || s === L ? "[ " + (s === L && !single ? NP : n) + " ]" : "[ " + n + " · " + (n + 1) + " ]";
    backBtn.disabled = s === 0;
    fwdBtn.disabled = s === L;
  }

  function setInert(el, on) {
    if (on) el.setAttribute("inert", ""); else el.removeAttribute("inert");
    el.setAttribute("aria-hidden", on ? "true" : "false");
  }

  function onEnd(e) {
    if (e.propertyName !== "transform" || e.target !== this) return;
    this.classList.remove("turning");
    var i = leaves.indexOf(this);
    this.style.zIndex = restZ(i);
    if (single && i < s) this.style.visibility = "hidden";
  }

  function turn(dir) {
    var L = leaves.length;
    var ns = Math.max(0, Math.min(L, s + dir));
    if (ns === s) return false;
    var idx = dir > 0 ? s : s - 1;
    var lf = leaves[idx];
    lf.style.visibility = "";
    lf.classList.add("turning");
    lf.style.zIndex = 100 + (++zc);
    void lf.offsetWidth;
    s = ns;
    layout();
    hideHint();
    return true;
  }

  function goTo(p) {
    var target = stateFor(p);
    var dir = target > s ? 1 : -1;
    var steps = Math.abs(target - s);
    var k = 0;
    (function go() {
      if (k++ >= steps) return;
      turn(dir);
      setTimeout(go, 150);
    })();
  }

  function fit() {
    var w = window.innerWidth, h = window.innerHeight;
    var bw = single ? 560 : 1120;
    var k = Math.min((w * (single ? 0.97 : 0.95)) / bw, (h - (single ? 52 : 64)) / 780);
    var dx = 0;
    if (!single) {
      if (s === 0) dx = -280;
      else if (s === leaves.length) dx = 280;
    }
    book.style.transform = "translateY(" + (single ? -14 : -16) + "px) scale(" + k.toFixed(4) + ") translateX(" + dx + "px)";
  }

  var hinted = false;
  function hideHint() {
    if (hinted) return;
    hinted = true;
    document.body.classList.add("turned");
  }

  /* input: click on a half, arrows, swipe */
  var lastSwipe = 0;
  stage.addEventListener("click", function (e) {
    if (Date.now() - lastSwipe < 400) return;
    var go = e.target.closest("[data-goto]");
    if (go) { e.preventDefault(); goTo(parseInt(go.getAttribute("data-goto"), 10)); return; }
    if (e.target.closest("a,button,iframe,[data-noflip]")) return;
    if (!e.target.closest(".leaf")) return;
    var r = book.getBoundingClientRect();
    var L = leaves.length;
    if (single) { turn(e.clientX > r.left + r.width * 0.3 ? 1 : -1); return; }
    if (s === 0) { turn(1); return; }
    if (s === L) { turn(-1); return; }
    turn(e.clientX > r.left + r.width / 2 ? 1 : -1);
  });
  document.addEventListener("keydown", function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); turn(1); }
    else if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); turn(-1); }
    else if (e.key === "Home") { goTo(1); }
    else if (e.key === "End") { goTo(NP); }
  });
  var tx = 0, ty = 0, tt = 0;
  stage.addEventListener("touchstart", function (e) {
    var t = e.changedTouches[0]; tx = t.clientX; ty = t.clientY; tt = Date.now();
  }, { passive: true });
  stage.addEventListener("touchend", function (e) {
    var t = e.changedTouches[0];
    var dx = t.clientX - tx, dy = t.clientY - ty;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3 && Date.now() - tt < 900) {
      lastSwipe = Date.now();
      turn(dx < 0 ? 1 : -1);
    }
  }, { passive: true });
  backBtn.addEventListener("click", function () { turn(-1); });
  fwdBtn.addEventListener("click", function () { turn(1); });

  var rz;
  window.addEventListener("resize", function () {
    clearTimeout(rz);
    rz = setTimeout(function () {
      if (wantSingle() !== single && !musicStarted) {
        var p = firstVisiblePage();
        destroyPlayers();
        build(p);
        startPlayers();
      } else fit();
    }, 150);
  });

  var startPage = 1;
  var m = /^#p(\d+)$/.exec(location.hash);
  if (m) startPage = parseInt(m[1], 10);
  build(startPage);


  /* ================= ballpoint loops around words ================= */
  function rnd(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
  function smooth(p) {
    var d = "M" + p[0][0].toFixed(2) + " " + p[0][1].toFixed(2);
    for (var i = 0; i < p.length - 1; i++) {
      var p0 = p[i - 1] || p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] || p2;
      d += "C" + (p1[0] + (p2[0] - p0[0]) / 6).toFixed(2) + " " + (p1[1] + (p2[1] - p0[1]) / 6).toFixed(2) + " " +
        (p2[0] - (p3[0] - p1[0]) / 6).toFixed(2) + " " + (p2[1] - (p3[1] - p1[1]) / 6).toFixed(2) + " " +
        p2[0].toFixed(2) + " " + p2[1].toFixed(2);
    }
    return d;
  }
  function loopPath(w, h, r) {
    var rx = w / 2 + 4 + r() * 2, ry = h / 2 + 1.5 + r() * 1.5;
    var a0 = (200 + r() * 40) * Math.PI / 180, sweep = Math.PI * 2 + 0.4 + r() * 0.3;
    var tilt = (r() * 3 - 1.5) * Math.PI / 180, ph1 = r() * 6.3, ph2 = r() * 6.3, n = 44, pts = [];
    for (var i = 0; i <= n; i++) {
      var t = i / n, a = a0 + sweep * t;
      var wob = 1.1 * Math.sin(3 * a + ph1) + 0.7 * Math.sin(5 * a + ph2), g = 3.5 * t;
      var x = (rx + wob + g) * Math.cos(a), y = (ry + wob * 0.4 + g * 0.2) * Math.sin(a);
      pts.push([x * Math.cos(tilt) - y * Math.sin(tilt), x * Math.sin(tilt) + y * Math.cos(tilt)]);
    }
    return { d: smooth(pts), rx: rx + 6, ry: ry + 5 + w * 0.02 };
  }
  function drawLoops() {
    var list = document.querySelectorAll(".circ");
    for (var k = 0; k < list.length; k++) {
      var el = list[k];
      if (el.querySelector(".loop")) continue;
      var w = el.offsetWidth, h = el.offsetHeight;
      if (!w || !h) continue;
      var L = loopPath(w, h * 0.66, rnd(1009 + k * 7919));
      var pad = 6, W = 2 * (L.rx + pad), H = 2 * (L.ry + pad);
      var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("class", "loop");
      svg.setAttribute("aria-hidden", "true");
      svg.setAttribute("width", W.toFixed(1)); svg.setAttribute("height", H.toFixed(1));
      svg.setAttribute("viewBox", (-W / 2).toFixed(2) + " " + (-H / 2).toFixed(2) + " " + W.toFixed(2) + " " + H.toFixed(2));
      svg.style.left = (w / 2 - W / 2).toFixed(1) + "px";
      svg.style.top = (h / 2 - H / 2 + h * 0.04).toFixed(1) + "px";
      var path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", L.d);
      svg.appendChild(path);
      el.appendChild(svg);
    }
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawLoops); else window.addEventListener("load", drawLoops);
  document.addEventListener("transitionend", drawLoops);

  /* ================= the playlist ================= */
  var TRACKS = window.PLAYLIST || [];
  var N = TRACKS.length;
  var isFile = location.protocol === "file:";
  if (isFile) document.body.classList.add("is-file");

  var els = {
    toggle: document.getElementById("toggle"),
    prev: document.getElementById("prev"),
    next: document.getElementById("next"),
    shuffle: document.getElementById("shuffle"),
    title: document.getElementById("nowTitle"),
    note: document.getElementById("note"),
    sp: document.getElementById("sp"),
    mini: document.getElementById("mini"),
    miniTitle: document.getElementById("miniTitle"),
    miniToggle: document.getElementById("miniToggle"),
    rows: Array.prototype.slice.call(document.querySelectorAll(".tr"))
  };

  var cur = 0, started = false, playing = false, shuffle = false;
  var order = [], pos = 0;
  var yt = null, ytReady = false, pendingYt = null, errorsInARow = 0, kickTimer = null;
  var spApi = null, spCtl = null, spWaiting = [], spStarted = false, spLast = 0, spDone = false, spTimer = null;

  /* each track can have more than one source: other YouTube uploads, then Spotify.
     if one does not play here, the next is tried before the track is skipped */
  var SRCS = TRACKS.map(function (tr) {
    var l = [];
    if (tr.yt) l.push({ yt: tr.yt });
    (tr.alts || []).forEach(function (id) { l.push({ yt: id }); });
    if (tr.sp) l.push({ sp: tr.sp });
    if (tr.spf) l.push({ sp: tr.spf });
    return l;
  });
  var srcAt = TRACKS.map(function () { return 0; });
  function src(i) { i = (i === undefined) ? cur : i; return SRCS[i][srcAt[i]]; }
  window.__src = function (i) { return { at: srcAt[i], src: src(i) }; };

  function identity() { var a = []; for (var i = 0; i < N; i++) a.push(i); return a; }
  order = identity();

  function note(msg) { els.note.textContent = msg || ""; }

  function render() {
    var tr = TRACKS[cur];
    els.title.textContent = (cur + 1 < 10 ? "0" : "") + (cur + 1) + ". " + tr.t;
    els.rows.forEach(function (row, i) {
      if (i === cur && started) row.setAttribute("aria-current", "true");
      else row.removeAttribute("aria-current");
    });
    document.body.classList.toggle("is-playing", playing);
    els.toggle.setAttribute("aria-label", playing ? "Pausar" : "Tocar");
    els.sp.hidden = !(src().sp && started);
    els.mini.hidden = !started;
    els.miniTitle.textContent = tr.t;
    els.miniToggle.textContent = playing ? "pausar" : "tocar";
  }

  /* YouTube */
  function createYT() {
    var vars = { playsinline: 1, rel: 0, iv_load_policy: 3, autoplay: 0 };
    if (/^https?:$/.test(location.protocol)) vars.origin = location.origin;
    yt = new YT.Player("yt", {
      width: "100%",
      height: "100%",
      videoId: src(0).yt || "",
      playerVars: vars,
      events: {
        onReady: function () {
          ytReady = true;
          if (pendingYt !== null) { var i = pendingYt; pendingYt = null; play(i); }
        },
        onStateChange: function (e) {
          if (src().sp) return;
          var S = YT.PlayerState;
          if (e.data === S.PLAYING) {
            clearTimeout(kickTimer);
            if (!started) { started = true; musicStarted = true; document.body.classList.add("is-started"); }
            playing = true; errorsInARow = 0; note(""); render();
          } else if (e.data === S.PAUSED) {
            playing = false; render();
          } else if (e.data === S.ENDED) {
            playing = false; step(1);
          }
        },
        onError: function () {
          clearTimeout(kickTimer);
          if (!started || src().sp) return;
          if (srcAt[cur] < SRCS[cur].length - 1) {
            srcAt[cur]++;
            var again = cur;
            setTimeout(function () { if (cur === again) play(again); }, 200);
            return;
          }
          els.rows[cur].classList.add("is-off");
          errorsInARow++;
          if (errorsInARow < N) setTimeout(function () { step(1); }, 300);
          else { playing = false; note("o YouTube não deixou nenhuma faixa tocar aqui"); render(); }
        }
      }
    });
  }
  window.onYouTubeIframeAPIReady = function () { createYT(); };

  function startPlayers() {
    if (isFile) return;
    if (window.YT && window.YT.Player) { createYT(); return; }
    if (!document.getElementById("yt-api")) {
      var sc = document.createElement("script");
      sc.id = "yt-api";
      sc.src = "https://www.youtube.com/iframe_api";
      sc.async = true;
      document.head.appendChild(sc);
    }
  }
  function destroyPlayers() {
    if (yt && yt.destroy) { try { yt.destroy(); } catch (err) {} }
    yt = null; ytReady = false;
  }

  /* Spotify, only for the one track that has no YouTube upload */
  window.onSpotifyIframeApiReady = function (api) {
    spApi = api;
    var q = spWaiting; spWaiting = [];
    q.forEach(function (fn) { fn(); });
  };
  function withSpotify(fn) {
    if (spApi) return fn();
    spWaiting.push(fn);
    if (!document.getElementById("sp-api")) {
      var sc = document.createElement("script");
      sc.id = "sp-api";
      sc.src = "https://open.spotify.com/embed/iframe-api/v1";
      sc.async = true;
      document.head.appendChild(sc);
    }
  }
  function onSpUpdate(e) {
    if (!src().sp || spDone) return;
    var d = e.data || {};
    var dur = d.duration || 0, p = d.position || 0;
    if (!d.isPaused && p > 0) {
      if (!spStarted) { spStarted = true; clearTimeout(spTimer); note(""); }
      playing = true; render();
    } else if (d.isPaused) {
      playing = false; render();
    }
    var ended = spStarted && dur > 0 && (p >= dur - 700 || (d.isPaused && spLast >= dur - 2500 && p < spLast));
    spLast = p;
    if (ended) { spDone = true; playing = false; step(1); }
  }
  function playSpotify(id) {
    spStarted = false; spDone = false; spLast = 0;
    clearTimeout(spTimer);
    withSpotify(function () {
      var uri = "spotify:track:" + id;
      if (!spCtl) {
        var holder = document.createElement("div");
        els.sp.appendChild(holder);
        spApi.createController(holder, { uri: uri, width: "100%", height: 152 }, function (ctl) {
          spCtl = ctl;
          ctl.addListener("playback_update", onSpUpdate);
          ctl.addListener("ready", function () { if (src().sp) ctl.play(); });
        });
      } else {
        spCtl.loadUri(uri);
        spCtl.play();
      }
    });
    spTimer = setTimeout(function () {
      if (src().sp && !spStarted) {
        note("essa faixa toca pelo Spotify: se não começar, aperta o play dele. se não tocar, a lista segue");
        spTimer = setTimeout(function () { if (src().sp && !spStarted) step(1); }, 20000);
      }
    }, 6000);
  }
  function pauseSpotify() {
    clearTimeout(spTimer);
    if (spCtl) { try { spCtl.pause(); } catch (err) {} }
  }

  function fileNotice() {
    if (window.console) console.info("zine aberto como arquivo: a playlist só toca pelo link publicado");
  }

  function play(i) {
    if (isFile) { fileNotice(); return; }
    cur = (i + N) % N;
    pos = order.indexOf(cur);
    started = true; musicStarted = true;
    document.body.classList.add("is-started");
    note("");
    var tr = src();
    render();
    if (tr.sp) {
      if (yt && ytReady) { try { yt.pauseVideo(); } catch (err) {} }
      playSpotify(tr.sp);
      return;
    }
    pauseSpotify();
    if (!ytReady) { pendingYt = cur; note("carregando o player…"); return; }
    yt.loadVideoById(tr.yt);
    clearTimeout(kickTimer);
    var want = cur;
    kickTimer = setTimeout(function () {
      if (cur === want && !playing && !src().sp) note("se não começou, toca no vídeo aqui do lado");
    }, 3500);
  }
  function step(dir) {
    pos = (pos + dir + N) % N;
    play(order[pos]);
  }
  function toggle() {
    if (isFile) { fileNotice(); return; }
    var tr = src();
    if (!started) { play(cur); return; }
    if (tr.sp) { if (spCtl) spCtl.togglePlay(); else playSpotify(tr.sp); return; }
    if (!ytReady) return;
    if (playing) yt.pauseVideo(); else yt.playVideo();
  }
  function setShuffle(on) {
    shuffle = on;
    els.shuffle.setAttribute("aria-pressed", on ? "true" : "false");
    if (on) {
      var rest = identity().filter(function (k) { return k !== cur; });
      for (var a = rest.length - 1; a > 0; a--) {
        var b = Math.floor(Math.random() * (a + 1));
        var t = rest[a]; rest[a] = rest[b]; rest[b] = t;
      }
      order = [cur].concat(rest);
    } else order = identity();
    pos = order.indexOf(cur);
  }

  els.toggle.addEventListener("click", toggle);
  els.miniToggle.addEventListener("click", toggle);
  els.prev.addEventListener("click", function () { if (isFile) return fileNotice(); step(-1); });
  els.next.addEventListener("click", function () { if (isFile) return fileNotice(); step(1); });
  els.shuffle.addEventListener("click", function () { setShuffle(!shuffle); });
  els.rows.forEach(function (row) {
    row.addEventListener("click", function () { play(parseInt(row.getAttribute("data-i"), 10)); });
  });

  render();
  startPlayers();

  /* for checking in a test browser */
  window.__zine = {
    state: function () { return { s: s, single: single, cur: cur, playing: playing, started: started, shuffle: shuffle, order: order.slice() }; },
    turn: turn, goTo: goTo
  };
})();
