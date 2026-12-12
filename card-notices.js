/* AB PLAY — Card Notices (user site)
 * Admin "Card Notices" panel saves notices to Supabase: settings/cardNotices/{noticeId}
 * { cardId ("all" = every card), title, message, position, style, linkUrl, linkLabel,
 *   dismissible, enabled, expiresAt (ms, 0 = never), updatedAt }
 * This file shows them on the card's details page at the position the admin picked.
 * Text is inserted with textContent only (no HTML from the database is ever executed).
 */
(function () {
  "use strict";

  // position key -> [CSS selector, "before" | "after" | "append"]
  var POSITIONS = {
    top:           [".details-shell", "before"],
    afterTitle:    [".details-status", "after"],
    afterActions:  [".details-actions", "after"],
    afterInfo:     [".details-list", "after"],
    afterStory:    [".details-story", "after"],
    beforeVote:    ["#abCommunityVote", "before"],
    abovePlayer:   [".watch-screen", "before"],
    belowPlayer:   [".watch-screen", "after"],
    aboveEpisodes: [".episode-head", "before"],
    belowEpisodes: ["#watchEpisodeGrid", "after"],
    aboveDownloads:["#userDownloadHub", "before"],
    bottom:        [".details-page", "append"]
  };

  var STYLES = {
    info:    { c: "#38bdf8", i: "ℹ️", t: "IMPORTANT NOTE" },
    warning: { c: "#fbbf24", i: "⚠️", t: "IMPORTANT NOTE" },
    danger:  { c: "#f43f5e", i: "🚨", t: "ALERT" },
    success: { c: "#22c55e", i: "✅", t: "GOOD NEWS" }
  };

  var notices = {};
  var DISMISS_KEY = "ab_card_notice_dismissed";

  function css() {
    if (document.getElementById("abCardNoticeCss")) return;
    var s = document.createElement("style");
    s.id = "abCardNoticeCss";
    s.textContent =
      ".ab-cn{--cn:#fbbf24;position:relative;display:flex;gap:11px;align-items:flex-start;margin:14px 0;padding:13px 15px 13px 14px;" +
      "border:1px solid color-mix(in srgb,var(--cn) 40%,transparent);border-left:4px solid var(--cn);border-radius:10px;" +
      "background:linear-gradient(110deg,color-mix(in srgb,var(--cn) 14%,#0b1220),#10182a);color:#e9edf5;font-size:13.5px;line-height:1.6;" +
      "animation:abCnIn .35s ease both;box-sizing:border-box;width:100%}" +
      ".ab-cn-icon{font-size:19px;line-height:1.3;flex:none}" +
      ".ab-cn-body{min-width:0;flex:1}" +
      ".ab-cn-title{display:block;color:var(--cn);font-size:12px;font-weight:900;letter-spacing:.08em;text-transform:uppercase;margin-bottom:3px}" +
      ".ab-cn-sub{display:block;font-weight:800;margin-bottom:2px;color:#fff}" +
      ".ab-cn-msg{white-space:pre-wrap;overflow-wrap:anywhere}" +
      ".ab-cn-link{display:inline-block;margin-top:9px;padding:7px 14px;border-radius:8px;background:var(--cn);color:#101010;font-weight:800;font-size:12.5px;text-decoration:none}" +
      ".ab-cn-x{position:absolute;top:6px;right:8px;border:0;background:transparent;color:inherit;opacity:.6;font-size:18px;line-height:1;cursor:pointer;padding:2px 6px}" +
      ".ab-cn-x:hover{opacity:1}" +
      "[data-theme=light] .ab-cn{background:linear-gradient(110deg,color-mix(in srgb,var(--cn) 16%,#fff),#fff);color:#1b2433}" +
      "[data-theme=light] .ab-cn-sub{color:#0f1724}" +
      "@keyframes abCnIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}" +
      "@media (prefers-reduced-motion:reduce){.ab-cn{animation:none}}";
    document.head.appendChild(s);
  }

  function currentCardId() {
    var m = location.pathname.match(/^(?:\/details|\/home\/details?|\/home\/detail)\/([^/]+)(?:\/([^/]+))?/i);
    if (!m) return "";
    try { return decodeURIComponent(m[2] || m[1]); } catch (e) { return m[2] || m[1]; }
  }

  function dismissed() {
    try { return JSON.parse(localStorage.getItem(DISMISS_KEY) || "{}") || {}; } catch (e) { return {}; }
  }
  function dismiss(key, stamp) {
    var d = dismissed(); d[key] = stamp || 1;
    try { localStorage.setItem(DISMISS_KEY, JSON.stringify(d)); } catch (e) {}
  }

  function safeLink(u) {
    u = String(u || "").trim();
    if (/^https?:\/\//i.test(u)) return u;
    if (/^\/(?!\/)/.test(u)) return u;
    return "";
  }

  function buildNotice(key, n) {
    var st = STYLES[n.style] || STYLES.warning;
    var color = /^#[0-9a-f]{6}$/i.test(n.color || "") ? n.color : st.c;
    var el = document.createElement("div");
    el.className = "ab-cn";
    el.setAttribute("data-ab-card-notice", key);
    el.setAttribute("role", "note");
    el.style.setProperty("--cn", color);

    var ic = document.createElement("span");
    ic.className = "ab-cn-icon"; ic.textContent = n.icon ? String(n.icon).slice(0, 4) : st.i;
    var body = document.createElement("div");
    body.className = "ab-cn-body";

    var label = document.createElement("span");
    label.className = "ab-cn-title"; label.textContent = st.t;
    body.appendChild(label);

    if (n.title) {
      var sub = document.createElement("span");
      sub.className = "ab-cn-sub"; sub.textContent = String(n.title).slice(0, 120);
      body.appendChild(sub);
    }
    if (n.message) {
      var msg = document.createElement("div");
      msg.className = "ab-cn-msg"; msg.textContent = String(n.message).slice(0, 1200);
      body.appendChild(msg);
    }
    var href = safeLink(n.linkUrl);
    if (href) {
      var a = document.createElement("a");
      a.className = "ab-cn-link";
      a.href = href;
      a.textContent = String(n.linkLabel || "Open").slice(0, 40);
      if (/^https?:/i.test(href)) { a.target = "_blank"; a.rel = "noopener noreferrer"; }
      body.appendChild(a);
    }
    el.appendChild(ic); el.appendChild(body);

    if (n.dismissible) {
      var x = document.createElement("button");
      x.type = "button"; x.className = "ab-cn-x"; x.setAttribute("aria-label", "Close notice"); x.textContent = "×";
      x.addEventListener("click", function () { dismiss(key, n.updatedAt); el.remove(); });
      el.appendChild(x);
    }
    return el;
  }

  function place(el, pos) {
    var def = POSITIONS[pos] || POSITIONS.afterActions;
    if (pos === "belowPlayer" && document.getElementById("abServerBar")) def = ["#abServerBar", "after"];
    var anchor = document.querySelector(".details-page " + def[0]) || document.querySelector(def[0]);
    var page = document.querySelector(".details-page");
    if (!anchor) { if (page) page.appendChild(el); return; }
    if (def[1] === "before") anchor.parentNode.insertBefore(el, anchor);
    else if (def[1] === "after") anchor.parentNode.insertBefore(el, anchor.nextSibling);
    else anchor.appendChild(el);
  }

  var rafId = 0;
  function schedule() {
    if (rafId) return;
    rafId = requestAnimationFrame(function () { rafId = 0; mount(); });
  }

  function mount() {
    document.querySelectorAll("[data-ab-card-notice]").forEach(function (n) { n.remove(); });
    var page = document.querySelector(".details-page");
    // wait for the real page (the loading skeleton has no watch area yet)
    if (!page || !document.getElementById("detailsWatchArea")) return;
    var id = currentCardId();
    if (!id) return;
    var gone = dismissed(), now = Date.now();
    Object.keys(notices).forEach(function (key) {
      var n = notices[key];
      if (!n || n.enabled === false) return;
      if (!(String(n.message || "").trim() || String(n.title || "").trim())) return;
      if (n.cardId !== "all" && String(n.cardId) !== id) return;
      if (Number(n.startsAt) > now) return;
      if (Number(n.expiresAt) > 0 && Number(n.expiresAt) < now) return;
      if (n.dismissible && gone[key] && Number(gone[key]) >= Number(n.updatedAt || 0)) return;
      place(buildNotice(key, n), n.position);
    });
  }

  function start() {
    css();
    var host = document.getElementById("pageContent");
    if (host && window.MutationObserver) {
      new MutationObserver(schedule).observe(host, { childList: true });
    }
    window.addEventListener("popstate", schedule);
    if (window.db && window.db.ref) {
      window.db.ref("settings/cardNotices").on("value", function (snap) {
        var v = snap.val();
        notices = v && typeof v === "object" ? v : {};
        schedule();
      }, function (e) { console.warn("Card notices load failed:", e); });
    }
    schedule();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
