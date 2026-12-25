/* ABPLAYULTRA — Live TV (/live-tv)
 * Admin "Live TV Manager" saves to Supabase: settings/liveTv/{id}
 * { name, title, url, image, schedule, order, enabled, updatedAt }
 */
(function () {
  "use strict";
  var since = 0, shown = "", all = [], yt = null, media = null, coverTimer = 0, soundTimer = 0, volume = 100, muted = false, osdTimer = 0, channels = [], loaded = false, failed = false, current = null, root = null, hls = null, playing = "";

  var CSS = `
.abtv{--tv:#ff2d55;--tv2:#8b5cf6;--line:#ffffff17;max-width:1320px;margin:0 auto;padding:16px 16px 96px;color:var(--text,inherit)}
.abtv *{box-sizing:border-box}
.abtv button{font:inherit;cursor:pointer;color:#fff;border:1px solid var(--line);background:#ffffff0d;border-radius:12px;transition:background .18s,transform .18s,border-color .18s}
.abtv button:hover{background:#ffffff1f}.abtv button:active{transform:scale(.95)}
.abtv button:focus-visible,.abtv input:focus-visible{outline:2px solid #38bdf8;outline-offset:2px}
.abtv svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex:none}
.abtv-head{display:flex;align-items:center;gap:12px;margin-bottom:14px}
.abtv .abtv-back{width:42px;height:42px;display:grid;place-items:center;background:#161b26;border-radius:50%}
.abtv-head h1{margin:0;font-size:22px;font-weight:900;display:flex;align-items:center;gap:10px}
.abtv-dot{width:10px;height:10px;border-radius:50%;background:var(--tv);animation:abtvPulse 1.6s infinite}
.abtv-count{margin-left:auto;font-size:12px;font-weight:800;padding:7px 13px;border-radius:99px;background:#161b26;color:#cbd5e1}
.abtv-layout{display:grid;grid-template-columns:minmax(0,1fr) 320px;gap:16px;align-items:start}
.abtv-frame{padding:2px;border-radius:20px;background:linear-gradient(135deg,var(--tv),var(--tv2) 45%,#06b6d4);box-shadow:0 18px 55px -18px #8b5cf699}
.abtv-box{position:relative;display:flex;flex-direction:column;background:#0b0e15;border-radius:18px;overflow:hidden;color:#fff}
.abtv-screen{position:relative;aspect-ratio:16/9;width:100%;background:#000}
.abtv-screen iframe,.abtv-screen video{position:absolute;inset:0;width:100%;height:100%;border:0;background:#000}
.abtv-msg{position:absolute;inset:0;z-index:2;background:#000;display:grid;place-items:center;text-align:center;padding:20px;color:#c8cdd3;font-size:14px}
.abtv-spin{position:absolute;inset:0;background:#000;pointer-events:none;z-index:1;overflow:hidden}
.abtv-poster{position:absolute;inset:-24px;background:center/cover no-repeat;filter:blur(14px) brightness(.45)}
.abtv-mark{position:absolute;left:0;right:0;top:calc(50% - 72px);display:flex;justify-content:center;align-items:baseline;gap:4px;font-size:28px;font-weight:900;line-height:1}
.abtv-mark i{font-style:normal;color:#19b5ff}.abtv-mark b{font-size:13px;letter-spacing:3px;color:#fff}
.abtv-spin:after{content:"";position:absolute;left:50%;top:50%;width:46px;height:46px;margin:-23px;border-radius:50%;border:3px solid #ffffff26;border-top-color:var(--tv);animation:abtvSpin .8s linear infinite}
.abtv-shield{position:absolute;inset:0;z-index:1;-webkit-touch-callout:none;user-select:none}
.abtv-screen{container-type:size;overflow:hidden}
.abtv-crop{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:100%;height:100%;width:min(100cqw,177.78cqh);height:min(100cqh,56.25cqw);overflow:hidden}
.abtv-screen .abtv-crop iframe{top:-120px;height:calc(100% + 240px)}
.abtv .abtv-unmute{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);z-index:3;background:var(--tv);border:0;padding:11px 20px;font-weight:800;white-space:nowrap}
.abtv [hidden]{display:none!important}
.abtv-sound{display:flex;align-items:center;gap:8px;flex:none}
.abtv-vol{width:90px;accent-color:var(--tv);cursor:pointer}
.abtv-logo{position:absolute;top:12px;right:14px;z-index:2;pointer-events:none;display:flex;align-items:baseline;gap:3px;padding:6px 11px;border-radius:9px;background:#05070cb3;border:1px solid #ffffff1f;font-weight:900;font-size:18px;line-height:1}
.abtv-logo i{font-style:normal;color:#19b5ff}.abtv-logo b{font-size:9px;letter-spacing:2px}
.abtv-osd{position:absolute;left:14px;top:12px;z-index:2;pointer-events:none;display:flex;align-items:center;gap:11px;max-width:60%;padding:8px 15px 8px 8px;border-radius:13px;background:#05070ccc;border:1px solid #ffffff1f;opacity:0;transform:translateX(-12px);transition:opacity .3s,transform .3s}
.abtv-osd.show{opacity:1;transform:none}
.abtv-osd em{font-style:normal;font-weight:900;font-size:18px;min-width:38px;height:38px;display:grid;place-items:center;border-radius:9px;background:linear-gradient(135deg,var(--tv),var(--tv2))}
.abtv-osd span{font-weight:800;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.abtv-bar{display:flex;align-items:center;gap:8px;padding:11px;background:linear-gradient(180deg,#121724,#0b0e15)}
.abtv .abtv-ico{width:42px;height:42px;flex:none;display:grid;place-items:center}
.abtv .abtv-ico.on{background:var(--tv2);border-color:var(--tv2)}
.abtv-list{display:flex;gap:8px;overflow-x:auto;flex:1;min-width:0;scrollbar-width:none;scroll-behavior:smooth}
.abtv-list::-webkit-scrollbar{display:none}
.abtv .abtv-ch{flex:none;display:flex;align-items:center;gap:9px;height:42px;padding:0 15px 0 8px;font-size:13px;font-weight:700;white-space:nowrap}
.abtv-ch em{font-style:normal;font-size:11px;min-width:24px;padding:4px 6px;border-radius:7px;background:#ffffff1f}
.abtv .abtv-ch.active{background:linear-gradient(135deg,var(--tv),#c026d3);border-color:transparent;box-shadow:0 6px 18px -6px var(--tv)}
.abtv-info,.abtv-side,.abtv-sch{background:#10141f;border:1px solid var(--line);border-radius:16px;color:#fff}
.abtv-info{display:flex;align-items:center;gap:13px;margin-top:14px;padding:13px}
.abtv-thumb{position:relative;flex:none;width:92px;aspect-ratio:16/9;border-radius:10px;background:#1b2233 center/cover no-repeat;display:grid;place-items:center;font-size:22px}
.abtv-info>.abtv-thumb{width:112px}
.abtv-meta{flex:1;min-width:0}.abtv-meta strong,.abtv-meta small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.abtv-meta strong{font-size:16px;margin-top:6px}.abtv-meta small{font-size:12px;color:#94a3b8;margin-top:3px}
.abtv-live{display:inline-block;background:var(--tv);border-radius:5px;padding:3px 7px;font-size:10px;font-weight:900;letter-spacing:.8px}
.abtv-sch{display:none;margin-top:12px;padding:15px 17px;white-space:pre-line;font-size:13px;line-height:1.6}
.abtv-sch h3{margin:0 0 6px;font-size:15px}.abtv-day{font-size:11px;font-weight:900;color:#94a3b8;margin:12px 0 4px}
.abtv-prog{display:flex;align-items:center;gap:13px;padding:10px 12px;margin-top:6px;border-radius:12px;background:#ffffff08;border:1px solid transparent}
.abtv-prog time{flex:none;width:138px;font-size:12px;font-weight:800;color:#cbd5e1}
.abtv-prog .abtv-meta strong{margin:0;font-size:14px;white-space:normal}.abtv-prog .abtv-meta small{margin:0}
.abtv-prog.on{background:#ff2d551f;border-color:#ff2d5573}.abtv-prog.on small{color:var(--tv);font-weight:900}
.abtv-track{display:block;height:4px;margin-top:6px;border-radius:4px;background:#ffffff1f;overflow:hidden}.abtv-track i{display:block;height:100%;background:var(--tv)}
.abtv-sch.open{display:block}
.abtv-side{padding:10px;display:flex;flex-direction:column;gap:10px;max-height:calc(100vh - 160px);min-height:320px}
.abtv-search{width:100%;font:inherit;font-size:13px;color:#fff;background:#080b12;border:1px solid var(--line);border-radius:11px;padding:11px 13px}
.abtv-rows{position:relative;overflow-y:auto;display:flex;flex-direction:column;gap:6px;min-height:0;scrollbar-width:thin}
.abtv .abtv-row{flex:none;display:flex;align-items:center;gap:11px;padding:8px;text-align:left;background:transparent;border-color:transparent}
.abtv .abtv-row.active{background:linear-gradient(90deg,#ff2d5533,#8b5cf61f);border-color:#ff2d5580}
.abtv-row[hidden]{display:none!important}
.abtv-num{position:absolute;left:4px;top:4px;font-style:normal;font-size:10px;font-weight:900;padding:2px 5px;border-radius:5px;background:#000b}
.abtv-row .abtv-meta strong{font-size:13px;margin:0}
.abtv-eq{display:none;align-items:flex-end;gap:2px;height:15px;flex:none;margin-right:4px}
.abtv-eq i{width:3px;background:var(--tv);border-radius:2px;animation:abtvEq .9s ease-in-out infinite}
.abtv-eq i:nth-child(2){animation-delay:.25s}.abtv-eq i:nth-child(3){animation-delay:.5s}
.abtv-row.active .abtv-eq{display:flex}
.abtv-none{color:#94a3b8;font-size:13px;text-align:center;padding:20px}
@keyframes abtvPulse{0%{box-shadow:0 0 0 0 #ff2d5599}70%,100%{box-shadow:0 0 0 9px #ff2d5500}}
@keyframes abtvSpin{to{transform:rotate(360deg)}}
@keyframes abtvEq{0%,100%{height:4px}50%{height:15px}}
.abtv-box:fullscreen,.abtv-box.pseudo{border-radius:0;justify-content:center}
.abtv-box:fullscreen .abtv-screen,.abtv-box.pseudo .abtv-screen{flex:1;aspect-ratio:auto;min-height:0}
.abtv-box.pseudo{position:fixed;inset:0;z-index:999999}
.abtv-frame.pseudo-on{background:none;box-shadow:none}
@media(max-width:960px){.abtv-layout{grid-template-columns:minmax(0,1fr)}.abtv-side{max-height:none;min-height:0}.abtv-rows{overflow:visible}}
@media(max-width:640px){.abtv-prog{gap:9px;padding:9px}.abtv-prog time{width:78px;line-height:1.4}.abtv{padding:10px 8px 92px}.abtv-head h1{font-size:19px}.abtv-frame{border-radius:16px}.abtv-box{border-radius:14px}
.abtv-logo{font-size:12px;top:7px;right:7px;padding:4px 7px}.abtv-logo b{font-size:7px}.abtv-osd{left:7px;top:7px;padding:5px 10px 5px 5px}.abtv-osd em{min-width:28px;height:28px;font-size:13px}.abtv-osd span{font-size:12px}
.abtv-bar{flex-wrap:wrap;justify-content:center;gap:7px;padding:9px}.abtv-list{order:-1;flex:0 0 100%}.abtv .abtv-bar .abtv-ico{flex:1}.abtv-sound{order:2;flex:0 0 100%}.abtv .abtv-sound .abtv-ico{flex:0 0 52px}.abtv-vol{flex:1}.abtv-info>.abtv-thumb{width:82px}.abtv-meta strong{font-size:14px}}
@media(prefers-reduced-motion:reduce){.abtv-dot,.abtv-eq i{animation:none}.abtv-eq i{height:10px}}
`;
  var ICONS = {
    back: "M15 18l-6-6 6-6", prev: "M19 5 9 12l10 7zM5 5v14", next: "M5 5l10 7-10 7zM19 5v14",
    reload: "M21 12a9 9 0 1 1-2.6-6.4M21 3v6h-6", schedule: "M4 5h16v16H4zM4 10h16M8 3v4M16 3v4",
    sound: "M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12", muted: "M4 9v6h4l5 4V5L8 9zM16 9l6 6M22 9l-6 6",
    full: "M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5", share: "M12 15V3M7 8l5-5 5 5M5 13v8h14v-8"
  };
  function icon(name) { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + ICONS[name] + '"/></svg>'; }
  function btn(act, label, cls) {
    return '<button type="button" class="' + (cls || "abtv-ico") + '" data-act="' + act + '" aria-label="' + label + '" title="' + label + '">' + icon(act) + "</button>";
  }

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
      var id = "", base = "https://www.youtube.com/embed/", q = "autoplay=1&rel=0&playsinline=1&fs=0&controls=0&disablekb=1&iv_load_policy=3&enablejsapi=1&origin=" + encodeURIComponent(location.origin);
      if (host === "youtu.be") id = parts[0];
      else if (parts[0] === "watch") id = u.searchParams.get("v");
      else if (/^(embed|live|shorts)$/.test(parts[0])) id = parts[1];
      if (id === "live_stream") return { type: "youtube", live: true, url: base + "live_stream?channel=" + encodeURIComponent(u.searchParams.get("channel") || "") + "&" + q };
      if (/^[\w-]{11}$/.test(id || "")) return { type: "youtube", live: parts[0] === "live", url: base + id + "?" + q, yt: id };
      if (parts[0] === "channel" && parts[1]) return { type: "youtube", live: true, url: base + "live_stream?channel=" + encodeURIComponent(parts[1]) + "&" + q };
      var list = u.searchParams.get("list");
      if (list) return { type: "youtube", list: true, url: base + "videoseries?list=" + encodeURIComponent(list) + "&" + q };
      return null;
    }
    if (/\.m3u8$/i.test(u.pathname)) return { type: "hls", url: u.href };
    if (/\.(mp4|webm)$/i.test(u.pathname)) return { type: "video", url: u.href };
    if (host === "player.vimeo.com") { u.searchParams.set("autoplay", "1"); u.searchParams.set("controls", "0"); }
    return { type: "frame", url: u.href };
  }

  // Volume is the only thing a viewer can change.
  function applySound() {
    try {
      if (yt && yt.setVolume) { yt.setVolume(volume); if (muted) yt.mute(); else yt.unMute(); }
      if (media) { media.volume = volume / 100; media.muted = muted; }
    } catch (e) {}
  }
  function soundUi() {
    if (!root) return;
    var silent = muted || volume === 0, b = root.querySelector('[data-act="mute"]');
    b.innerHTML = icon(silent ? "muted" : "sound");
    root.querySelector(".abtv-vol").value = silent ? 0 : volume;
  }
  function setSound(v, m) {
    volume = Math.max(0, Math.min(100, v));
    muted = m;
    try { localStorage.setItem("abtv-volume", volume); } catch (e) {}
    root.querySelector(".abtv-unmute").hidden = true;
    applySound();
    soundUi();
  }
  // Browsers may refuse autoplay with sound: fall back to muted and offer one tap.
  function needTap() {
    if (!root) return;
    muted = true;
    applySound();
    soundUi();
    root.querySelector(".abtv-unmute").hidden = false;
  }
  // A recorded video behaves like a TV channel: everyone joins at the clock position.
  function clockPosition(duration) { return Math.max(0, Date.now() / 1000 - since) % duration; }

  function loadYouTubeApi(done) {
    if (window.YT && window.YT.Player) return done();
    var previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = function () { if (previous) previous(); done(); };
    if (document.getElementById("abtv-ytapi")) return;
    var s = document.createElement("script");
    s.id = "abtv-ytapi";
    s.src = "https://www.youtube.com/iframe_api";
    document.head.appendChild(s);
  }
  function startYouTube(frame, src, key, screen, joined) {
    var started = false;
    function begin(player) {
      if (started) return;
      started = true;
      var data = player.getVideoData ? player.getVideoData() : {};
      var duration = player.getDuration();
      if (!src.live && !src.list && !data.isLive && duration > 0) {
        if (!joined) player.seekTo(clockPosition(duration), true);
        try { localStorage.setItem("abtv-dur-" + src.yt, duration); } catch (e) {}
      }
      coverTimer = setTimeout(function () { stopSpin(screen); }, 400);
    }
    var safety = setTimeout(function () { if (playing === key) stopSpin(screen); }, 7000);
    loadYouTubeApi(function () {
      if (playing !== key || !frame.isConnected) return;
      var player = new window.YT.Player(frame, {
        events: {
          onReady: function () {
            if (playing !== key) return;
            yt = player;
            applySound();
            player.playVideo();
            if (player.getPlayerState && player.getPlayerState() === 1) begin(player);
            soundTimer = setTimeout(function () {
              if (playing === key && !started) { needTap(); player.playVideo(); }
            }, 2500);
          },
          onStateChange: function (e) {
            if (playing !== key) return;
            var S = window.YT.PlayerState;
            if (e.data === S.PLAYING) {
              begin(player);
            } else if (e.data === S.PAUSED) {
              player.playVideo();
            } else if (e.data === S.ENDED) {
              if (src.list) player.playVideoAt(0); else { player.seekTo(0, true); player.playVideo(); }
            }
          },
          onError: function () {
            if (playing === key) message(screen, "এই ভিডিও এখন চালানো যাচ্ছে না।");
          }
        }
      });
    });
  }

  function destroyMedia() {
    clearTimeout(coverTimer);
    clearTimeout(soundTimer);
    if (yt) { try { yt.destroy(); } catch (e) {} yt = null; }
    media = null;
    if (hls) { hls.destroy(); hls = null; }
    if (root) {
      var v = root.querySelector("video");
      if (v) { v.pause(); v.removeAttribute("src"); v.load(); }
    }
    playing = "";
  }
  function stopSpin(screen) {
    var n = screen.querySelector(".abtv-spin");
    if (n) n.remove();
  }
  function message(screen, text) {
    stopSpin(screen);
    var old = screen.querySelector(".abtv-msg");
    if (old) old.remove();
    screen.insertBefore(el("div", "abtv-msg", text), screen.querySelector(".abtv-logo"));
  }
  function loadHlsLib(done) {
    if (window.Hls) return done();
    var s = document.createElement("script");
    s.src = "https://cdn.jsdelivr.net/npm/hls.js@1";
    s.onload = done;
    s.onerror = done;
    document.head.appendChild(s);
  }
  function resetScreen() {
    var screen = root.querySelector(".abtv-screen");
    Array.prototype.slice.call(screen.children).forEach(function (n) { if (!/abtv-(logo|osd|unmute)/.test(n.className)) n.remove(); });
    return screen;
  }
  function play(ch) {
    var screen = root.querySelector(".abtv-screen"), logo = screen.querySelector(".abtv-logo");
    var src = source(ch.url), key = ch.id + "|" + ch.url + "|" + (ch.since || 0);
    if (key === playing) return;
    destroyMedia();
    resetScreen();
    playing = key;
    since = ch.since || 0;
    if (!src) return message(screen, "এই channel এর player URL ঠিক নেই।");
    var cover = el("div", "abtv-spin"), poster = el("div", "abtv-poster");
    if (imageOf(ch)) poster.style.backgroundImage = 'url("' + imageOf(ch).replace(/"/g, "%22") + '")';
    cover.appendChild(poster);
    var mark = el("div", "abtv-mark");
    mark.innerHTML = "<i>AB</i><b>PLAYULTRA</b>";
    cover.appendChild(mark);
    screen.insertBefore(cover, logo);
    var locked = src.type !== "frame";
    root.querySelector(".abtv-sound").hidden = !locked;
    root.querySelector(".abtv-unmute").hidden = true;
    if (locked) {
      var shield = el("div", "abtv-shield");
      shield.oncontextmenu = function (e) { e.preventDefault(); };
      shield.onclick = function () { if (muted) setSound(volume || 100, false); };
      screen.insertBefore(shield, logo);
    }
    if (src.type === "youtube") {
      var tapped = !!(navigator.userActivation && navigator.userActivation.hasBeenActive);
      var saved = 0;
      try { saved = Number(localStorage.getItem("abtv-dur-" + src.yt)) || 0; } catch (e) {}
      var joined = !src.live && saved > 0;
      var crop = el("div", "abtv-crop"), y = el("iframe");
      y.allow = "autoplay; encrypted-media";
      y.referrerPolicy = "strict-origin-when-cross-origin";
      y.title = ch.name;
      y.tabIndex = -1;
      y.src = src.url + (tapped ? "" : "&mute=1") + (joined ? "&start=" + Math.floor(clockPosition(saved)) : "");
      crop.appendChild(y);
      screen.insertBefore(crop, screen.firstChild);
      muted = !tapped;
      soundUi();
      root.querySelector(".abtv-unmute").hidden = tapped;
      return startYouTube(y, src, key, screen, joined);
    }
    if (src.type === "frame") {
      var f = el("iframe");
      f.allow = "autoplay; encrypted-media; picture-in-picture";
      f.referrerPolicy = "strict-origin-when-cross-origin";
      f.title = ch.name;
      f.onload = function () { stopSpin(screen); };
      f.src = src.url;
      screen.insertBefore(f, logo);
      return;
    }
    var v = el("video");
    v.autoplay = true;
    v.playsInline = true;
    v.loop = true;
    v.disablePictureInPicture = true;
    media = v;
    muted = false;
    applySound();
    soundUi();
    screen.insertBefore(v, screen.firstChild);
    v.onloadedmetadata = function () { if (isFinite(v.duration) && v.duration > 0) v.currentTime = clockPosition(v.duration); };
    v.onpause = function () { if (playing === key && v.isConnected && !v.ended) { var p = v.play(); if (p) p.catch(function () {}); } };
    v.onloadeddata = function () { stopSpin(screen); };
    function fail(reason) {
      if (playing !== key) return;
      destroyMedia();
      v.remove();
      message(screen, "ভিডিও চালু হচ্ছে না (" + reason + ")। Link টা ঠিক আছে কিনা দেখে Reload চাপুন।");
    }
    var start = function () {
      var p = v.play();
      if (p) p.catch(function (e) {
        if (!e || e.name !== "NotAllowedError") return;
        needTap();
        v.play().catch(function () {});
      });
    };
    var native = function () {
      v.onerror = function () { if (v.getAttribute("src")) fail("browser error " + (v.error ? v.error.code : "")); };
      v.src = src.url;
      start();
    };
    // Give up with a visible message if no picture has arrived.
    soundTimer = setTimeout(function () { if (playing === key && v.readyState < 2) fail("সময় শেষ"); }, 20000);
    if (src.type === "video") return native();
    // hls.js is used wherever it works; the built-in HLS player is only the fallback (iPhone).
    loadHlsLib(function () {
      if (playing !== key || !v.isConnected) return;
      if (!window.Hls || !window.Hls.isSupported()) {
        if (v.canPlayType("application/vnd.apple.mpegurl")) return native();
        return fail("এই browser support করে না");
      }
      var tries = 0;
      hls = new window.Hls();
      hls.on(window.Hls.Events.ERROR, function (e, data) {
        if (!data.fatal) return;
        if (tries++ < 2 && data.type === window.Hls.ErrorTypes.MEDIA_ERROR) return hls.recoverMediaError();
        var code = data.response && data.response.code;
        fail(code ? "server " + code : data.details);
      });
      hls.on(window.Hls.Events.MANIFEST_PARSED, start);
      hls.loadSource(src.url);
      hls.attachMedia(v);
    });
  }

  function imageOf(c) {
    var src = source(c.url);
    return parse(c.image) ? parse(c.image).href : src && src.yt ? "https://i.ytimg.com/vi/" + src.yt + "/hqdefault.jpg" : "";
  }
  function paint(node, c) {
    var image = imageOf(c);
    node.style.backgroundImage = image ? 'url("' + image.replace(/"/g, "%22") + '")' : "";
    node.textContent = image ? "" : "📺";
  }
  // Scrolls only the channel strip / side list, never the whole page.
  function reveal(node) {
    var box = node.parentNode;
    box.scrollLeft = node.offsetLeft - box.offsetLeft - box.clientWidth / 2 + node.offsetWidth / 2;
    if (box.scrollHeight > box.clientHeight) box.scrollTop = node.offsetTop - box.clientHeight / 2 + node.offsetHeight / 2;
  }
  function programsOf(c) {
    var p = c.programs || [];
    return (Array.isArray(p) ? p : Object.keys(p).map(function (k) { return p[k]; }))
      .filter(function (x) { return x && x.title && x.start && x.end; })
      .sort(function (a, b) { return a.start - b.start; });
  }
  function clockText(ms) { return new Date(ms).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }); }
  function dayText(ms) {
    var d = new Date(ms).toDateString();
    if (d === new Date().toDateString()) return "আজ";
    if (d === new Date(Date.now() + 86400000).toDateString()) return "আগামীকাল";
    return new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  }
  function waitText(ms) {
    var m = Math.max(1, Math.ceil((ms - Date.now()) / 60000));
    if (m < 60) return m + " মিনিট পর";
    if (m < 1440) return Math.floor(m / 60) + " ঘণ্টা" + (m % 60 ? " " + (m % 60) + " মিনিট" : "") + " পর";
    return Math.floor(m / 1440) + " দিন পর";
  }
  function showSchedule() {
    if (!root || !root.isConnected) return;
    var box = root.querySelector(".abtv-sch"), ch = channels.filter(function (c) { return c.id === current; })[0];
    if (!ch) return;
    var now = Date.now(), list = programsOf(ch).filter(function (p) { return p.end > now; });
    var rows = list.map(function (p) {
      var on = p.start <= now;
      return { day: dayText(p.start), time: clockText(p.start) + " – " + clockText(p.end), title: p.title, note: on ? "● এখন চলছে" : waitText(p.start), on: on, width: on ? Math.round((now - p.start) / (p.end - p.start) * 100) : 0 };
    });
    var stamp = ch.id + JSON.stringify(rows) + (ch.schedule || "");
    if (stamp === shown && box.firstChild) return;
    shown = stamp;
    box.textContent = "";
    box.appendChild(el("h3", "", "📅 " + ch.name + " — Schedule"));
    if (!rows.length) return box.appendChild(el("div", "abtv-none", ch.schedule || "এখন কোনো schedule নেই।"));
    var day = "";
    rows.forEach(function (r) {
      if (r.day !== day) box.appendChild(el("div", "abtv-day", day = r.day));
      var item = el("div", "abtv-prog" + (r.on ? " on" : "")), text = el("div", "abtv-meta");
      item.appendChild(el("time", "", r.time));
      text.appendChild(el("strong", "", r.title));
      text.appendChild(el("small", "", r.note));
      if (r.on) {
        var bar = el("span", "abtv-track"), fill = el("i");
        fill.style.width = r.width + "%";
        bar.appendChild(fill);
        text.appendChild(bar);
      }
      item.appendChild(text);
      box.appendChild(item);
    });
  }
  function select(id) {
    var ch = channels.filter(function (c) { return c.id === id; })[0] || channels[0];
    if (!ch) return;
    var changed = current !== ch.id, number = channels.indexOf(ch) + 1;
    current = ch.id;
    history.replaceState(history.state, "", "/live-tv?ch=" + encodeURIComponent(ch.id));
    var info = root.querySelector(".abtv-info");
    info.querySelector("strong").textContent = ch.name;
    info.querySelector("small").textContent = ch.title || "Live streaming";
    paint(info.querySelector(".abtv-thumb"), ch);
    if (changed) {
      var open = programsOf(ch).some(function (p) { return p.end > Date.now(); });
      root.querySelector(".abtv-sch").classList.toggle("open", open);
      root.querySelector('[data-act="schedule"]').classList.toggle("on", open);
    }
    shown = "";
    showSchedule();
    Array.prototype.forEach.call(root.querySelectorAll("[data-ch]"), function (b) {
      var on = b.getAttribute("data-ch") === ch.id;
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", on);
      if (on) reveal(b);
    });
    if (changed) {
      var osd = root.querySelector(".abtv-osd");
      osd.querySelector("em").textContent = number;
      osd.querySelector("span").textContent = ch.name;
      osd.classList.add("show");
      clearTimeout(osdTimer);
      osdTimer = setTimeout(function () { osd.classList.remove("show"); }, 2600);
    }
    play(ch);
  }
  function step(d) {
    if (!channels.length) return;
    var i = channels.map(function (c) { return c.id; }).indexOf(current);
    select(channels[(i + d + channels.length) % channels.length].id);
  }
  function filter() {
    var q = root.querySelector(".abtv-search").value.trim().toLowerCase(), shown = 0;
    Array.prototype.forEach.call(root.querySelectorAll(".abtv-row"), function (r) {
      r.hidden = r.textContent.toLowerCase().indexOf(q) < 0;
      if (!r.hidden) shown++;
    });
    root.querySelector(".abtv-none").hidden = shown > 0 || !channels.length;
  }

  function draw() {
    if (!root || !root.isConnected) return;
    var list = root.querySelector(".abtv-list"), rows = root.querySelector(".abtv-rows");
    list.textContent = "";
    rows.textContent = "";
    root.querySelector(".abtv-count").textContent = channels.length + " channels";
    if (!channels.length) {
      destroyMedia();
      message(resetScreen(), failed ? "Channel list load হয়নি। Page refresh করুন।" : loaded ? "এখনো কোনো Live TV channel যোগ করা হয়নি।" : "Channel load হচ্ছে…");
      root.querySelector(".abtv-info strong").textContent = "Live TV";
      filter();
      return;
    }
    channels.forEach(function (c, i) {
      var b = el("button", "abtv-ch");
      b.type = "button";
      b.setAttribute("data-ch", c.id);
      b.appendChild(el("em", "", i + 1));
      b.appendChild(el("span", "", c.name));
      list.appendChild(b);

      var row = el("button", "abtv-row"), thumb = el("span", "abtv-thumb"), meta = el("span", "abtv-meta"), eq = el("span", "abtv-eq");
      row.type = "button";
      row.setAttribute("data-ch", c.id);
      paint(thumb, c);
      thumb.appendChild(el("em", "abtv-num", i + 1));
      meta.appendChild(el("strong", "", c.name));
      meta.appendChild(el("small", "", c.title || "Live"));
      eq.innerHTML = "<i></i><i></i><i></i>";
      row.appendChild(thumb);
      row.appendChild(meta);
      row.appendChild(eq);
      rows.appendChild(row);
    });
    filter();
    select(current || new URLSearchParams(location.search).get("ch"));
  }

  function share() {
    var data = { title: document.title, url: location.href };
    var b = root.querySelector('[data-act="share"]');
    if (navigator.share) return navigator.share(data).catch(function () {});
    if (navigator.clipboard) navigator.clipboard.writeText(data.url).then(function () {
      b.classList.add("on");
      b.title = "Link copy হয়েছে";
      setTimeout(function () { b.classList.remove("on"); }, 1500);
    });
  }
  function toggleSchedule() {
    var on = root.querySelector(".abtv-sch").classList.toggle("open");
    root.querySelector('[data-act="schedule"]').classList.toggle("on", on);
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
    else if (k === "s") toggleSchedule();
    else if (k === "m") root.querySelector('[data-act="mute"]').click();
    else if (k === "arrowup" || k === "arrowdown") { e.preventDefault(); var nv = volume + (k === "arrowup" ? 10 : -10); setSound(nv, nv <= 0); }
    else if (k === "arrowright" && e.target.tagName !== "VIDEO") step(1);
    else if (k === "arrowleft" && e.target.tagName !== "VIDEO") step(-1);
    else if (k === "escape") root.querySelector(".abtv-box").classList.remove("pseudo");
  });

  try { var saved = localStorage.getItem("abtv-volume"); if (saved !== null && saved !== "") volume = Number(saved) || 100; } catch (e) {}

  window.abLiveTv = {
    show: function (content) {
      if (root && root.isConnected) return;
      document.title = "Live TV - ABPLAYULTRA";
      root = el("section", "abtv");
      root.innerHTML = '<div class="abtv-head">' + btn("back", "Back", "abtv-back") + '<h1><span class="abtv-dot"></span>Live TV</h1><span class="abtv-count"></span></div>' +
        '<div class="abtv-layout"><div>' +
        '<div class="abtv-frame"><div class="abtv-box"><div class="abtv-screen"><div class="abtv-osd"><em></em><span></span></div><button type="button" class="abtv-unmute" data-act="unmute" hidden>🔊 সাউন্ড চালু করুন</button><div class="abtv-logo"><i>AB</i><b>PLAYULTRA</b></div></div>' +
        '<div class="abtv-bar">' + btn("prev", "Previous channel") + '<div class="abtv-list"></div>' + btn("next", "Next channel") +
        '<div class="abtv-sound">' + btn("mute", "Mute") + '<input type="range" class="abtv-vol" min="0" max="100" value="100" aria-label="Volume"></div>' + btn("reload", "Reload") + btn("schedule", "Schedule") + btn("full", "Fullscreen") + '</div></div></div>' +
        '<div class="abtv-info"><div class="abtv-thumb"></div><div class="abtv-meta"><span class="abtv-live">● LIVE</span><strong></strong><small></small></div>' + btn("share", "Share") + '</div>' +
        '<div class="abtv-sch"></div></div>' +
        '<aside class="abtv-side"><input type="search" class="abtv-search" placeholder="🔎 Channel খুঁজুন…" aria-label="Search channels"><div class="abtv-rows"></div><div class="abtv-none" hidden>কোনো channel পাওয়া যায়নি।</div></aside></div>';
      loadYouTubeApi(function () {});
      root.querySelector(".abtv-search").addEventListener("input", filter);
      root.querySelector(".abtv-vol").addEventListener("input", function (e) { setSound(Number(e.target.value), Number(e.target.value) === 0); });
      root.addEventListener("click", function (e) {
        var b = e.target.closest("button");
        if (!b) return;
        var act = b.getAttribute("data-act");
        if (act === "back") { history.pushState({}, "", "/home"); window.dispatchEvent(new PopStateEvent("popstate")); }
        else if (act === "full") fullscreen();
        else if (act === "schedule") toggleSchedule();
        else if (act === "prev") step(-1);
        else if (act === "next") step(1);
        else if (act === "reload") { destroyMedia(); select(current); }
        else if (act === "share") share();
        else if (act === "mute") { if (muted || volume === 0) setSound(volume || 100, false); else setSound(volume, true); }
        else if (act === "unmute") setSound(volume || 100, false);
        else if (b.getAttribute("data-ch")) {
          select(b.getAttribute("data-ch"));
          if (b.classList.contains("abtv-row") && window.innerWidth <= 960) root.querySelector(".abtv-frame").scrollIntoView({ behavior: "smooth", block: "nearest" });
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

  // A channel leaves the site the moment its end time passes.
  // While a scheduled program is running it replaces the channel's usual video and title.
  function active() {
    var now = Date.now();
    return all.filter(function (c) { return !c.endAt || c.endAt > now; }).map(function (c) {
      var p = programsOf(c).filter(function (x) { return x.start <= now && now < x.end; }).pop();
      return p ? Object.assign({}, c, { url: p.url || c.url, title: p.title, since: p.start / 1000 }) : c;
    });
  }
  function ids(list) { return list.map(function (c) { return [c.id, c.url, c.title, c.since || 0].join("|"); }).join(); }
  setInterval(function () {
    var next = active();
    if (ids(next) === ids(channels)) { showSchedule(); return; }
    channels = next;
    draw();
  }, 5000);

  var live = false;
  function receive(v) {
    all = Object.keys(v).map(function (id) { return Object.assign({ id: id }, v[id]); })
      .filter(function (c) { return c && c.enabled !== false && c.name && c.url; })
      .sort(function (a, b) { return (a.order || 0) - (b.order || 0) || String(a.name).localeCompare(String(b.name)); });
    channels = active();
    loaded = true;
    failed = false;
    try { localStorage.setItem("abtv-channels", JSON.stringify(v)); } catch (e) {}
    draw();
  }
  try {
    var cached = JSON.parse(localStorage.getItem("abtv-channels") || "null");
    if (cached && Object.keys(cached).length) receive(cached);
  } catch (e) {}
  if (window.animeBoxSupabase) {
    // Only the channel list, instead of waiting for the whole site's data.
    Promise.resolve(window.animeBoxSupabase.from("animebox_state").select("tv:data->settings->liveTv").eq("id", 1).maybeSingle())
      .then(function (r) { if (!live && r && !r.error && r.data) receive(r.data.tv || {}); })
      .catch(function () {});
  }
  window.db.ref("settings/liveTv").on("value", function (snap) {
    live = true;
    receive(snap.val() || {});
  }, function () { failed = true; draw(); });
})();
