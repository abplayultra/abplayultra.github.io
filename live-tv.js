/* ABPLAYULTRA — Live TV (/live-tv)
 * Admin "Live TV Manager" saves to Supabase: settings/liveTv/{id}
 * { name, title, url, image, schedule, order, enabled, updatedAt }
 */
(function () {
  "use strict";
  var channels = [], loaded = false, failed = false, current = null, root = null, hls = null, playing = "";

  var CSS = ".abtv{max-width:1180px;margin:0 auto;padding:12px 12px 90px;color:var(--text,inherit)}.abtv-box,.abtv-card{color:#fff}" +
    ".abtv-head{display:flex;align-items:center;gap:12px;margin-bottom:10px}.abtv-head h1{font-size:20px;margin:0}" +
    ".abtv button{font:inherit;cursor:pointer;border:1px solid #39414d;background:#171b22;color:#fff;border-radius:9px}" +
    ".abtv-back{padding:8px 12px}" +
    ".abtv-box{position:relative;background:#000;border-radius:12px;overflow:hidden;display:flex;flex-direction:column}" +
    ".abtv-screen{position:relative;aspect-ratio:16/9;width:100%;background:#000}" +
    ".abtv-screen iframe,.abtv-screen video{position:absolute;inset:0;width:100%;height:100%;border:0;background:#000}" +
    ".abtv-msg{position:absolute;inset:0;display:grid;place-items:center;text-align:center;padding:20px;color:#c8cdd3;font-size:14px}" +
    ".abtv-logo{position:absolute;top:10px;right:12px;z-index:2;pointer-events:none;display:flex;align-items:baseline;gap:3px;background:#000a;border-radius:7px;padding:5px 9px;font-weight:900;font-size:17px;line-height:1}" +
    ".abtv-logo i{font-style:normal;color:#19b5ff}.abtv-logo b{font-size:9px;letter-spacing:2px;color:#fff}" +
    ".abtv-now{display:flex;align-items:center;gap:8px;padding:10px 12px;font-weight:800;font-size:14px;background:#10141b;min-width:0}" +
    ".abtv-live{background:#e11d48;border-radius:4px;padding:2px 6px;font-size:10px;flex:none}" +
    ".abtv-now span:last-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}" +
    ".abtv-bar{display:flex;gap:8px;padding:10px;background:#10141b;align-items:center}" +
    ".abtv-list{display:flex;gap:8px;overflow-x:auto;flex:1;min-width:0;padding-bottom:2px}" +
    ".abtv .abtv-ch,.abtv .abtv-act{flex:none;display:flex;align-items:center;gap:8px;padding:9px 13px;font-size:13px;white-space:nowrap}" +
    ".abtv-ch em{font-style:normal;font-size:11px;background:#ffffff1f;border-radius:5px;padding:1px 6px}" +
    ".abtv .abtv-ch.active{background:#e11d48;border-color:#e11d48}" +
    ".abtv-sch{display:none;background:#10141b;border-top:1px solid #242a35;padding:12px;white-space:pre-line;font-size:13px;line-height:1.7}" +
    ".abtv-sch.open{display:block}" +
    ".abtv-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin-top:14px}" +
    ".abtv .abtv-card{padding:0;overflow:hidden;text-align:left}.abtv .abtv-card.active{border-color:#e11d48;outline:1px solid #e11d48}" +
    ".abtv-thumb{aspect-ratio:16/9;background:#0b0f15 center/cover no-repeat;display:grid;place-items:center;font-size:26px}" +
    ".abtv-card strong{display:block;padding:7px 9px 0;font-size:13px}.abtv-card small{display:block;padding:2px 9px 8px;color:#9aa4b2;font-size:11px}" +
    ".abtv-box:fullscreen,.abtv-box.pseudo{border-radius:0;justify-content:center}" +
    ".abtv-box:fullscreen .abtv-screen,.abtv-box.pseudo .abtv-screen{flex:1;aspect-ratio:auto;min-height:0}" +
    ".abtv-box:fullscreen .abtv-now,.abtv-box.pseudo .abtv-now{display:none}" +
    ".abtv-box.pseudo{position:fixed;inset:0;z-index:999999}" +
    "@media(max-width:640px){.abtv{padding:8px 8px 90px}.abtv-logo{font-size:12px;top:6px;right:6px}.abtv-logo b{font-size:7px}.abtv-act span{display:none}.abtv-grid{grid-template-columns:repeat(2,1fr)}}";

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function parse(raw) {
    try {
      var u = new URL(String(raw || "").trim());
      return /^https?:$/.test(u.protocol) ? u : null;
    } catch (e) { return null; }
  }
  // Turns whatever the admin pasted into something playable.
  function source(raw) {
    var u = parse(raw);
    if (!u) return null;
    var host = u.hostname.replace(/^(www|m)\./, ""), parts = u.pathname.split("/").filter(Boolean);
    if (host === "youtu.be" || host === "youtube.com" || host === "youtube-nocookie.com") {
      var id = "", base = "https://www.youtube.com/embed/", q = "autoplay=1&rel=0&playsinline=1&fs=0";
      if (host === "youtu.be") id = parts[0];
      else if (parts[0] === "watch") id = u.searchParams.get("v");
      else if (/^(embed|live|shorts)$/.test(parts[0])) id = parts[1];
      if (id === "live_stream") return { type: "frame", url: base + "live_stream?channel=" + encodeURIComponent(u.searchParams.get("channel") || "") + "&" + q };
      if (/^[\w-]{11}$/.test(id || "")) return { type: "frame", url: base + id + "?" + q, yt: id };
      if (parts[0] === "channel" && parts[1]) return { type: "frame", url: base + "live_stream?channel=" + encodeURIComponent(parts[1]) + "&" + q };
      var list = u.searchParams.get("list");
      if (list) return { type: "frame", url: base + "videoseries?list=" + encodeURIComponent(list) + "&" + q };
      return null;
    }
    if (/\.m3u8$/i.test(u.pathname)) return { type: "hls", url: u.href };
    if (/\.(mp4|webm)$/i.test(u.pathname)) return { type: "video", url: u.href };
    return { type: "frame", url: u.href };
  }

  function destroyMedia() {
    if (hls) { hls.destroy(); hls = null; }
    if (root) {
      var v = root.querySelector("video");
      if (v) { v.pause(); v.removeAttribute("src"); v.load(); }
    }
    playing = "";
  }
  function message(screen, text) {
    screen.insertBefore(el("div", "abtv-msg", text), screen.firstChild);
  }
  function loadHlsLib(done) {
    if (window.Hls) return done();
    var s = document.createElement("script");
    s.src = "https://cdn.jsdelivr.net/npm/hls.js@1";
    s.onload = done;
    s.onerror = done;
    document.head.appendChild(s);
  }
  function play(ch) {
    var screen = root.querySelector(".abtv-screen"), logo = screen.querySelector(".abtv-logo");
    var src = source(ch.url), key = ch.id + "|" + ch.url;
    if (key === playing) return;
    destroyMedia();
    screen.textContent = "";
    screen.appendChild(logo);
    playing = key;
    if (!src) return message(screen, "এই channel এর player URL ঠিক নেই।");
    if (src.type === "frame") {
      var f = el("iframe");
      f.allow = "autoplay; encrypted-media; picture-in-picture";
      f.referrerPolicy = "strict-origin-when-cross-origin";
      f.title = ch.name;
      f.src = src.url;
      screen.insertBefore(f, logo);
      return;
    }
    var v = el("video");
    v.controls = true;
    v.autoplay = true;
    v.playsInline = true;
    v.setAttribute("controlsList", "nofullscreen nodownload");
    screen.insertBefore(v, logo);
    var start = function () { var p = v.play(); if (p) p.catch(function () {}); };
    if (src.type === "video" || v.canPlayType("application/vnd.apple.mpegurl")) { v.src = src.url; return start(); }
    loadHlsLib(function () {
      if (playing !== key || !v.isConnected) return;
      if (!window.Hls || !window.Hls.isSupported()) return message(screen, "এই browser এ stream চালানো যাচ্ছে না।");
      hls = new window.Hls();
      hls.on(window.Hls.Events.ERROR, function (e, data) {
        if (data.fatal) { destroyMedia(); v.remove(); message(screen, "Stream এখন পাওয়া যাচ্ছে না। একটু পরে আবার চেষ্টা করুন।"); }
      });
      hls.loadSource(src.url);
      hls.attachMedia(v);
      start();
    });
  }

  function select(id) {
    var ch = channels.filter(function (c) { return c.id === id; })[0] || channels[0];
    current = ch ? ch.id : null;
    if (!ch) return;
    history.replaceState(history.state, "", "/live-tv?ch=" + encodeURIComponent(ch.id));
    root.querySelector(".abtv-title").textContent = ch.title ? ch.name + " — " + ch.title : ch.name;
    root.querySelector(".abtv-sch").textContent = ch.schedule || "এই channel এর কোনো schedule দেওয়া হয়নি।";
    Array.prototype.forEach.call(root.querySelectorAll("[data-ch]"), function (b) {
      var on = b.getAttribute("data-ch") === ch.id;
      b.classList.toggle("active", on);
      if (on && b.classList.contains("abtv-ch")) {
        var list = b.parentNode;
        list.scrollLeft = b.offsetLeft - list.offsetLeft - list.clientWidth / 2 + b.offsetWidth / 2;
      }
    });
    play(ch);
  }

  function draw() {
    if (!root || !root.isConnected) return;
    var list = root.querySelector(".abtv-list"), grid = root.querySelector(".abtv-grid");
    var box = root.querySelector(".abtv-box");
    list.textContent = "";
    grid.textContent = "";
    if (!channels.length) {
      destroyMedia();
      var screen = root.querySelector(".abtv-screen"), logo = screen.querySelector(".abtv-logo");
      screen.textContent = "";
      screen.appendChild(logo);
      message(screen, failed ? "Channel list load হয়নি। Page refresh করুন।" : loaded ? "এখনো কোনো Live TV channel যোগ করা হয়নি।" : "Channel load হচ্ছে…");
      box.querySelector(".abtv-title").textContent = "Live TV";
      return;
    }
    channels.forEach(function (c, i) {
      var b = el("button", "abtv-ch");
      b.type = "button";
      b.setAttribute("data-ch", c.id);
      b.appendChild(el("em", "", i + 1));
      b.appendChild(el("span", "", c.name));
      list.appendChild(b);

      var card = el("button", "abtv-card"), thumb = el("div", "abtv-thumb"), src = source(c.url);
      card.type = "button";
      card.setAttribute("data-ch", c.id);
      var image = parse(c.image) ? parse(c.image).href : src && src.yt ? "https://i.ytimg.com/vi/" + src.yt + "/hqdefault.jpg" : "";
      if (image) thumb.style.backgroundImage = 'url("' + image.replace(/"/g, "%22") + '")';
      else thumb.textContent = "📺";
      card.appendChild(thumb);
      card.appendChild(el("strong", "", c.name));
      card.appendChild(el("small", "", c.title || "Live"));
      grid.appendChild(card);
    });
    var wanted = current || new URLSearchParams(location.search).get("ch");
    select(wanted);
  }

  function fullscreen() {
    var box = root.querySelector(".abtv-box");
    if (box.classList.contains("pseudo")) return box.classList.remove("pseudo");
    if (document.fullscreenElement) return document.exitFullscreen();
    var pseudo = function () { box.classList.add("pseudo"); };
    if (!box.requestFullscreen) return pseudo(); // iPhone Safari
    box.requestFullscreen().then(function () {
      if (screen.orientation && screen.orientation.lock) screen.orientation.lock("landscape").catch(function () {});
    }, pseudo);
  }

  document.addEventListener("keydown", function (e) {
    if (!root || !root.isConnected || e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    var k = e.key.toLowerCase();
    if (k >= "1" && k <= "9" && channels[k - 1]) select(channels[k - 1].id);
    else if (k === "f") fullscreen();
    else if (k === "s") root.querySelector(".abtv-sch").classList.toggle("open");
    else if (k === "escape") root.querySelector(".abtv-box").classList.remove("pseudo");
  });

  window.abLiveTv = {
    show: function (content) {
      if (root && root.isConnected) return;
      document.title = "Live TV - ABPLAYULTRA";
      root = el("section", "abtv");
      root.innerHTML = '<div class="abtv-head"><button type="button" class="abtv-back">← Back</button><h1>📡 Live TV</h1></div>' +
        '<div class="abtv-box"><div class="abtv-screen"><div class="abtv-logo"><i>AB</i><b>PLAYULTRA</b></div></div>' +
        '<div class="abtv-now"><span class="abtv-live">● LIVE</span><span class="abtv-title"></span></div>' +
        '<div class="abtv-bar"><div class="abtv-list"></div>' +
        '<button type="button" class="abtv-act" data-act="schedule">📅 <span>Schedule</span></button>' +
        '<button type="button" class="abtv-act" data-act="full">⛶ <span>Fullscreen</span></button></div>' +
        '<div class="abtv-sch"></div></div><div class="abtv-grid"></div>';
      root.addEventListener("click", function (e) {
        var b = e.target.closest("button");
        if (!b) return;
        if (b.classList.contains("abtv-back")) { history.pushState({}, "", "/home"); window.dispatchEvent(new PopStateEvent("popstate")); }
        else if (b.getAttribute("data-act") === "full") fullscreen();
        else if (b.getAttribute("data-act") === "schedule") root.querySelector(".abtv-sch").classList.toggle("open");
        else if (b.getAttribute("data-ch")) {
          select(b.getAttribute("data-ch"));
          if (b.classList.contains("abtv-card")) root.querySelector(".abtv-box").scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
      });
      content.textContent = "";
      content.appendChild(root);
      playing = "";
      current = null;
      draw();
    },
    hide: function () {
      if (!root) return;
      destroyMedia();
      if (document.fullscreenElement) document.exitFullscreen();
      root.remove();
      root = null;
      document.title = "ABPLAYULTRA - Movies, Anime, TV Shows & Web Series";
    }
  };

  var style = el("style");
  style.textContent = CSS;
  document.head.appendChild(style);

  window.db.ref("settings/liveTv").on("value", function (snap) {
    var v = snap.val() || {};
    channels = Object.keys(v).map(function (id) { return Object.assign({ id: id }, v[id]); })
      .filter(function (c) { return c && c.enabled !== false && c.name && c.url; })
      .sort(function (a, b) { return (a.order || 0) - (b.order || 0) || String(a.name).localeCompare(String(b.name)); });
    loaded = true;
    failed = false;
    draw();
  }, function () { failed = true; draw(); });
})();
