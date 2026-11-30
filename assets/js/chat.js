// khaledux.de — AI assistant widget ("portfolio ambassador").
// Streams answers from the Cloudflare Worker in /worker (protocol v2, SSE).
// The conversation is kept in the visitor's own browser (localStorage) for 7 days, so it survives
// closing the chat, new tabs and later visits. It is never stored on a server; "New conversation"
// clears it immediately.
(function () {
  "use strict";
  var ENDPOINT = "https://khaledux-ai.khaled-moheby.workers.dev";
  var TIMEOUT_MS = 45000;
  var MAX_HISTORY = 16;
  var MAX_INPUT = 1000;
  var STORE_KEY = "kh-chat-v2";
  var TTL_MS = 7 * 24 * 60 * 60 * 1000;

  var mount = document.getElementById("chat-root");
  if (!mount) return;
  var lang = mount.getAttribute("data-lang") === "en" ? "en" : "de";
  var T = {};
  try { T = JSON.parse(mount.getAttribute("data-i18n") || "{}"); } catch (e) {}
  var DATA = (window.KHALED_CHAT_DATA && window.KHALED_CHAT_DATA[lang]) || { projects: [] };

  // ---------------------------------------------------------------- state
  var state = load() || fresh();
  var busy = false;
  function fresh() { return { messages: [], memory: { persona: "unknown", projects: [], interests: [] }, cards: [] }; }
  function load() {
    try {
      var raw = localStorage.getItem(STORE_KEY) || sessionStorage.getItem(STORE_KEY);
      var s = JSON.parse(raw || "null");
      if (!s || !Array.isArray(s.messages)) return null;
      if (s.savedAt && Date.now() - s.savedAt > TTL_MS) { localStorage.removeItem(STORE_KEY); return null; }
      return s;
    } catch (e) { return null; }
  }
  function save() {
    try {
      state.savedAt = Date.now();
      if (state.messages.length) localStorage.setItem(STORE_KEY, JSON.stringify(state));
      else localStorage.removeItem(STORE_KEY);
      sessionStorage.removeItem(STORE_KEY);
    } catch (e) {}
  }

  // Lightweight, local inference of who is asking (never sent anywhere except as a hint).
  var PERSONAS = [
    ["recruiter", /\b(hire|hiring|recruit|candidate|position|role|team|interview|cv|resume|salary|bewerb|stelle|einstellen|lebenslauf|recruiter|personaler)\b/i],
    ["business", /\b(my (company|business|restaurant|hotel|salon|shop|startup)|our (company|business|customers)|client|quote|offer|budget|cost|price|kunde|mein(e|em)? (firma|unternehmen|restaurant|hotel|laden)|angebot|kosten|projekt für)\b/i],
    ["developer", /\b(stack|architecture|api|backend|frontend|database|postgres|supabase|rust|kotlin|react|next\.?js|fastapi|python|rag|mcp|embedding|schema|deploy|docker|code|repo|github|architektur)\b/i],
    ["collaborator", /\b(collaborat|partner|together|cooperat|zusammenarbeit|kooperation)\b/i],
  ];
  function updateMemory(text) {
    var m = state.memory;
    for (var i = 0; i < PERSONAS.length; i++) {
      if (PERSONAS[i][1].test(text)) { if (m.persona === "unknown" || PERSONAS[i][0] !== "developer") m.persona = PERSONAS[i][0]; break; }
    }
    if (m.persona === "unknown") m.persona = "visitor";
    var topics = text.toLowerCase().match(/\b(ai|agent\w*|rag|mcp|mobile|android|kotlin|design|ux|backend|frontend|security|startup|hotel\w*|restaurant\w*|booking|maps?|geodat\w*)\b/g) || [];
    topics.forEach(function (x) { if (m.interests.indexOf(x) < 0) m.interests.push(x); });
    m.interests = m.interests.slice(-8);
  }
  function projectsIn(text) {
    var t = " " + text.toLowerCase() + " ";
    return DATA.projects.filter(function (p) {
      return p.aliases.some(function (a) { return new RegExp("[^a-z0-9]" + a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "[^a-z0-9]").test(t); });
    });
  }

  // ---------------------------------------------------------------- DOM
  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === "text") node.textContent = attrs[k];
      else if (k === "html") node.innerHTML = attrs[k];
      else node.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function (c) { if (c) node.appendChild(c); });
    return node;
  }
  var ICON_CHAT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v9a1.5 1.5 0 0 1-1.5 1.5H9l-5 4V5.5Z"/></svg>';
  var ICON_RESET = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4"/></svg>';
  var ICON_SEND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M5 12h14m-6-6 6 6-6 6"/></svg>';

  var launch = el("button", { type: "button", class: "chat-launch", "aria-expanded": "false", "aria-controls": "chat-panel", html: ICON_CHAT + "<span></span>" });
  launch.querySelector("span").textContent = T.open;
  var log = el("div", { class: "chat-log", role: "log", "aria-live": "polite", "aria-relevant": "additions" });
  var input = el("textarea", { rows: "1", maxlength: String(MAX_INPUT), placeholder: T.placeholder, "aria-label": T.placeholder, dir: "auto" });
  var send = el("button", { type: "submit", class: "chat-send", "aria-label": T.send, html: ICON_SEND });
  var form = el("form", { class: "chat-form" }, [input, send]);
  var resetBtn = el("button", { type: "button", class: "icon-btn", "aria-label": T.reset, title: T.reset, html: ICON_RESET });
  var closeBtn = el("button", { type: "button", class: "icon-btn", "aria-label": T.close, title: T.close, text: "×" });
  var suggest = el("div", { class: "chat-suggest" });
  var head = el("div", { class: "chat-head" }, [
    el("span", { class: "chat-badge", "aria-hidden": "true", text: "AI" }),
    el("div", { class: "chat-head-text" }, [el("h2", { id: "chat-title", text: T.title }), el("p", { text: T.subtitle })]),
    resetBtn, closeBtn,
  ]);
  var panel = el("div", { class: "chat-panel", id: "chat-panel", role: "dialog", "aria-modal": "false", "aria-labelledby": "chat-title" }, [
    head, log, suggest, form, el("p", { class: "chat-note", text: T.disclaimer }),
  ]);
  mount.appendChild(launch);
  mount.appendChild(panel);

  // ---------------------------------------------------------------- markdown (safe subset)
  function esc(s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function safeHref(u) {
    if (/^https?:\/\//i.test(u) || /^\/(?!\/)/.test(u) || /^mailto:/i.test(u)) return u;
    if (/^[\w.+-]+@[\w-]+\.[\w.]+$/.test(u)) return "mailto:" + u;
    return null;
  }
  function link(href, label) {
    var h = safeHref(href);
    if (!h) return esc(label);
    var ext = /^https?:/i.test(h) && h.indexOf("khaledux.de") < 0;
    return '<a href="' + esc(h) + '"' + (ext ? ' target="_blank" rel="noopener"' : "") + ">" + label + "</a>";
  }
  function inline(s) {
    var out = esc(s);
    var stash = [];
    var keep = function (html) { stash.push(html); return "\u0000" + (stash.length - 1) + "\u0000"; };
    out = out.replace(/`([^`]+)`/g, function (_, c) { return keep("<code>" + c + "</code>"); });
    out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (_, l, h) { return keep(link(h.replace(/&amp;/g, "&"), l)); });
    out = out.replace(/(https?:\/\/[^\s<)]+[^\s<).,;:!?'"])/g, function (u) { return keep(link(u.replace(/&amp;/g, "&"), u)); });
    out = out.replace(/\b([\w.+-]+@[\w-]+\.[a-z]{2,})\b/gi, function (m) { return keep(link(m, m)); });
    out = out.replace(/(^|[\s(])(\/(?:en\/projects|projekte)\/[a-z0-9-]+\/)/g, function (_, p, u) { return p + keep(link(u, u)); });
    out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/(^|[^*\w])\*([^*\n]+)\*(?!\w)/g, "$1<em>$2</em>");
    return out.replace(/\u0000(\d+)\u0000/g, function (_, i) { return stash[+i]; });
  }
  function markdown(src) {
    var lines = src.replace(/\r/g, "").split("\n");
    var html = "", list = null, para = [];
    var flushPara = function () { if (para.length) { html += "<p>" + inline(para.join(" ")) + "</p>"; para = []; } };
    var closeList = function () { if (list) { html += "</" + list + ">"; list = null; } };
    lines.forEach(function (raw) {
      var line = raw.trim();
      var ul = line.match(/^[-*•]\s+(.*)$/), ol = line.match(/^\d+[.)]\s+(.*)$/), hd = line.match(/^#{1,6}\s+(.*)$/);
      if (!line) { flushPara(); closeList(); return; }
      if (ul || ol) {
        flushPara();
        var type = ul ? "ul" : "ol";
        if (list !== type) { closeList(); html += "<" + type + ">"; list = type; }
        html += "<li>" + inline((ul || ol)[1]) + "</li>";
        return;
      }
      closeList();
      if (hd) { flushPara(); html += "<p><strong>" + inline(hd[1]) + "</strong></p>"; return; }
      para.push(line);
    });
    flushPara(); closeList();
    return html;
  }

  // ---------------------------------------------------------------- rendering
  function bubble(role, text) {
    var node = el("div", { class: "chat-msg chat-msg--" + (role === "user" ? "user" : "bot"), dir: "auto" });
    if (role === "user") node.textContent = text; else node.innerHTML = markdown(text);
    log.appendChild(node);
    return node;
  }
  function scroll() { log.scrollTop = log.scrollHeight; }
  function cards(projects) {
    if (!projects.length) return;
    var wrap = el("div", { class: "chat-cards" });
    projects.forEach(function (p) {
      wrap.appendChild(el("a", { class: "chat-card", href: p.url }, [
        el("span", { class: "chat-card-main" }, [el("strong", { text: p.name }), el("span", { class: "chat-card-sub", text: p.tagline })]),
        el("span", { class: "status status--" + p.statusKey, text: p.status }),
      ]));
    });
    log.appendChild(wrap);
  }
  function showSuggestions(items, max) {
    suggest.textContent = "";
    (items || []).slice(0, max || 3).forEach(function (q) {
      var b = el("button", { type: "button", text: q, dir: "auto" });
      b.addEventListener("click", function () { ask(q); });
      suggest.appendChild(b);
    });
    suggest.hidden = !suggest.childNodes.length;
  }
  function renderAll() {
    log.textContent = "";
    bubble("assistant", T.welcome);
    state.messages.forEach(function (m, i) {
      var n = bubble(m.role, m.content);
      if (m.degraded) n.classList.add("chat-msg--degraded");
      var c = state.cards.filter(function (x) { return x.after === i; })[0];
      if (c) cards(DATA.projects.filter(function (p) { return c.slugs.indexOf(p.slug) >= 0; }));
    });
    showSuggestions(state.messages.length ? state.lastFollowups || [] : T.suggestions, 6);
    scroll();
  }

  // ---------------------------------------------------------------- mobile keyboard
  // On phones the panel is full screen. When the on-screen keyboard opens, size the panel to the
  // visible area (visualViewport) so the header, messages and input all stay in view.
  var vv = window.visualViewport;
  function fitToViewport() {
    if (!vv || !panel.classList.contains("is-open") || window.innerWidth > 520) {
      panel.style.height = ""; panel.style.top = ""; panel.style.bottom = "";
      panel.classList.remove("is-compact");
      return;
    }
    panel.style.top = vv.offsetTop + "px";
    panel.style.bottom = "auto";
    panel.style.height = vv.height + "px";
    var keyboardOpen = vv.height < 600 || vv.height < (window.screen && window.screen.height ? window.screen.height * 0.75 : 600);
    panel.classList.toggle("is-compact", keyboardOpen); // keyboard open: hide the disclaimer
    scroll();
  }
  if (vv) {
    vv.addEventListener("resize", fitToViewport);
    vv.addEventListener("scroll", fitToViewport);
  }
  window.addEventListener("resize", fitToViewport);
  window.addEventListener("orientationchange", function () { setTimeout(fitToViewport, 300); });
  input.addEventListener("focus", function () { setTimeout(fitToViewport, 50); setTimeout(fitToViewport, 350); });
  input.addEventListener("blur", function () { setTimeout(fitToViewport, 50); });

  // ---------------------------------------------------------------- open/close/reset
  var rendered = false;
  function open() {
    if (!rendered) { renderAll(); rendered = true; }
    panel.classList.add("is-open");
    launch.setAttribute("aria-expanded", "true");
    document.documentElement.classList.add("chat-open");
    fitToViewport();
    setTimeout(function () { input.focus(); scroll(); }, 30);
  }
  function close() {
    panel.classList.remove("is-open");
    launch.setAttribute("aria-expanded", "false");
    document.documentElement.classList.remove("chat-open");
    fitToViewport();
    launch.focus();
  }
  function reset() {
    if (busy) return;
    state = fresh();
    save();
    renderAll();
    input.focus();
  }
  launch.addEventListener("click", open);
  closeBtn.addEventListener("click", close);
  resetBtn.addEventListener("click", reset);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && panel.classList.contains("is-open")) close(); });
  document.querySelectorAll("[data-open-chat]").forEach(function (b) { b.addEventListener("click", function (e) { e.preventDefault(); open(); }); });

  // auto-grow textarea, Enter to send, Shift+Enter for newline
  input.addEventListener("input", function () { input.style.height = "auto"; input.style.height = Math.min(input.scrollHeight, 120) + "px"; });
  input.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit ? form.requestSubmit() : form.dispatchEvent(new Event("submit")); }
  });

  // ---------------------------------------------------------------- networking (SSE over fetch)
  function stream(onEvent) {
    var controller = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (controller) controller.abort(); }, TIMEOUT_MS);
    var payload = {
      v: 2, stream: true, lang: lang, page: location.pathname,
      messages: state.messages.slice(-MAX_HISTORY).map(function (m) { return { role: m.role, content: m.content }; }),
      memory: state.memory,
    };
    return fetch(ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload), signal: controller ? controller.signal : undefined })
      .then(function (r) {
        if (r.status === 429) throw new Error("rate");
        if (!r.ok || !r.body) throw new Error("HTTP " + r.status);
        var reader = r.body.getReader();
        var dec = new TextDecoder();
        var buf = "";
        function pump() {
          return reader.read().then(function (res) {
            if (res.done) return;
            buf += dec.decode(res.value, { stream: true });
            var i;
            while ((i = buf.indexOf("\n\n")) >= 0) {
              var chunk = buf.slice(0, i); buf = buf.slice(i + 2);
              chunk.split("\n").forEach(function (line) {
                if (line.indexOf("data: ") === 0) { try { onEvent(JSON.parse(line.slice(6))); } catch (e) {} }
              });
            }
            return pump();
          });
        }
        return pump();
      })
      .finally(function () { clearTimeout(timer); });
  }

  function ask(text) {
    text = String(text || "").trim().slice(0, MAX_INPUT);
    if (!text || busy) return;
    if (!panel.classList.contains("is-open")) open();
    busy = true; send.disabled = true; resetBtn.disabled = true;
    suggest.hidden = true;
    updateMemory(text);
    state.messages.push({ role: "user", content: text });
    bubble("user", text);
    var node = bubble("assistant", "");
    node.classList.add("chat-msg--typing");
    node.innerHTML = '<span class="chat-dots" aria-label="' + esc(T.typing) + '"><i></i><i></i><i></i></span>';
    scroll();

    var answer = "", followups = [], degraded = false, failed = false;
    var stick = true;
    log.onscroll = function () { stick = log.scrollHeight - log.scrollTop - log.clientHeight < 40; };
    stream(function (ev) {
      if (ev.t === "delta") {
        answer += ev.text;
        node.classList.remove("chat-msg--typing");
        node.innerHTML = markdown(answer);
        if (stick) scroll();
      } else if (ev.t === "followups") followups = ev.items || [];
      else if (ev.t === "done") {
        degraded = !!ev.degraded;
        if (ev.lang === "de" || ev.lang === "en" || ev.lang === "fa") state.memory.lang = ev.lang;
      }
      else if (ev.t === "error") failed = true;
    }).catch(function (e) {
      failed = true;
      if (e && e.message === "rate") answer = "";
      node.dataset.err = e && e.message === "rate" ? "rate" : "error";
    }).then(function () {
      node.classList.remove("chat-msg--typing");
      if (!answer.trim()) {
        node.classList.add("chat-msg--error");
        node.textContent = node.dataset.err === "rate" ? T.rate : T.error;
        state.messages.pop(); // let the visitor retry
        showSuggestions([text]);
      } else {
        if (degraded) { node.classList.add("chat-msg--degraded"); node.setAttribute("title", T.degraded); }
        state.messages.push({ role: "assistant", content: answer.trim(), degraded: degraded || undefined });
        // project cards for projects mentioned for the first time
        var mentioned = projectsIn(answer).filter(function (p) { return state.memory.projects.indexOf(p.slug) < 0; }).slice(0, 2);
        projectsIn(text + " " + answer).forEach(function (p) { if (state.memory.projects.indexOf(p.slug) < 0) state.memory.projects.push(p.slug); });
        // the project currently in focus: named in the question, or the only one in the answer
        var inQ = projectsIn(text), inA = projectsIn(answer);
        if (inQ.length === 1) state.memory.focus = inQ[0].slug;
        else if (inA.length === 1) state.memory.focus = inA[0].slug;
        else if (inA.length > 1) state.memory.focus = null;
        if (mentioned.length) {
          cards(mentioned);
          state.cards.push({ after: state.messages.length - 1, slugs: mentioned.map(function (p) { return p.slug; }) });
        }
        state.lastFollowups = followups;
        showSuggestions(followups);
        save();
      }
      busy = false; send.disabled = false; resetBtn.disabled = false;
      requestAnimationFrame(scroll);
      input.focus();
    });
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var v = input.value;
    input.value = "";
    input.style.height = "auto";
    ask(v);
  });

  // Re-open automatically after navigation if a conversation is in progress in this tab.
  try { if (state.messages.length && sessionStorage.getItem(STORE_KEY + "-open") === "1") open(); } catch (e) {}
  window.addEventListener("pagehide", function () {
    try { sessionStorage.setItem(STORE_KEY + "-open", panel.classList.contains("is-open") ? "1" : "0"); } catch (e) {}
  });
})();
