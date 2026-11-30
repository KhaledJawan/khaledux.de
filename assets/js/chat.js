// khaledux.de — AI assistant widget.
// Talks to the Cloudflare Worker in /worker. The knowledge base is generated from
// src/content (see assets/js/chat-knowledge.js). The browser also sends it so the
// assistant works with the currently deployed worker; the new worker ignores
// client-supplied system prompts and uses its own copy.
(function () {
  "use strict";
  var ENDPOINT = "https://khaledux-ai.khaled-moheby.workers.dev";
  var TIMEOUT_MS = 25000;
  var MAX_HISTORY = 12;
  var MAX_INPUT = 800;

  var mount = document.getElementById("chat-root");
  if (!mount) return;
  var lang = mount.getAttribute("data-lang") === "en" ? "en" : "de";
  var T = {};
  try { T = JSON.parse(mount.getAttribute("data-i18n") || "{}"); } catch (e) {}

  var history = []; // {role: "user"|"assistant", content}
  var busy = false;

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === "text") node.textContent = attrs[k];
      else if (k === "html") node.innerHTML = attrs[k];
      else node.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function (c) { node.appendChild(c); });
    return node;
  }

  var launch = el("button", { type: "button", class: "chat-launch", "aria-expanded": "false", "aria-controls": "chat-panel",
    html: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v9a1.5 1.5 0 0 1-1.5 1.5H9l-5 4V5.5Z"/></svg><span></span>' });
  launch.querySelector("span").textContent = T.open;

  var log = el("div", { class: "chat-log", role: "log", "aria-live": "polite" });
  var input = el("input", { type: "text", maxlength: String(MAX_INPUT), autocomplete: "off", placeholder: T.placeholder, "aria-label": T.placeholder });
  var send = el("button", { type: "submit", class: "btn btn--primary btn--sm", text: T.send });
  var form = el("form", { class: "chat-form" }, [input, send]);
  var closeBtn = el("button", { type: "button", class: "icon-btn", "aria-label": "Close", text: "×" });
  var suggest = el("div", { class: "chat-suggest" });
  (T.suggestions || []).forEach(function (q) {
    var b = el("button", { type: "button", text: q });
    b.addEventListener("click", function () { ask(q); });
    suggest.appendChild(b);
  });
  var headText = el("div", {}, [el("h2", { id: "chat-title", text: T.title }), el("p", { text: T.subtitle })]);
  var panel = el("div", { class: "chat-panel", id: "chat-panel", role: "dialog", "aria-modal": "false", "aria-labelledby": "chat-title" }, [
    el("div", { class: "chat-head" }, [headText, closeBtn]),
    log, suggest, el("p", { class: "chat-note", text: T.disclaimer }), form,
  ]);
  mount.appendChild(launch);
  mount.appendChild(panel);

  // Render text safely; turn URLs and the email into links.
  function render(node, text) {
    node.textContent = "";
    var re = /(https?:\/\/[^\s)]+[^\s).,;!?]|hey@khaledux\.de|\/(?:en\/projects|projekte)\/[a-z0-9-]+\/)/g;
    var last = 0, m;
    while ((m = re.exec(text))) {
      node.appendChild(document.createTextNode(text.slice(last, m.index)));
      var href = m[0].indexOf("@") > 0 ? "mailto:" + m[0] : m[0];
      var a = el("a", { href: href, text: m[0] });
      if (/^https?:/.test(href) && href.indexOf("khaledux.de") === -1) { a.target = "_blank"; a.rel = "noopener"; }
      node.appendChild(a);
      last = m.index + m[0].length;
    }
    node.appendChild(document.createTextNode(text.slice(last)));
  }
  function add(role, text) {
    var node = el("div", { class: "chat-msg chat-msg--" + (role === "user" ? "user" : "bot") });
    render(node, text);
    log.appendChild(node);
    log.scrollTop = log.scrollHeight;
    return node;
  }

  var greeted = false;
  function open() {
    panel.classList.add("is-open");
    launch.setAttribute("aria-expanded", "true");
    if (!greeted) { add("assistant", T.welcome); greeted = true; }
    input.focus();
  }
  function close() {
    panel.classList.remove("is-open");
    launch.setAttribute("aria-expanded", "false");
    launch.focus();
  }
  launch.addEventListener("click", open);
  closeBtn.addEventListener("click", close);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && panel.classList.contains("is-open")) close(); });
  document.querySelectorAll("[data-open-chat]").forEach(function (b) { b.addEventListener("click", function (e) { e.preventDefault(); open(); }); });

  function systemPrompt() {
    var k = window.KHALED_KNOWLEDGE || "";
    return k + "\n\nWebsite language: " + (lang === "de" ? "German" : "English") + ". Current page: " + location.pathname;
  }

  function request() {
    var controller = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (controller) controller.abort(); }, TIMEOUT_MS);
    var recent = history.slice(-MAX_HISTORY);
    return fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lang: lang, page: location.pathname, messages: [{ role: "system", content: systemPrompt() }].concat(recent) }),
      signal: controller ? controller.signal : undefined,
    }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    }).then(function (data) {
      return (data && typeof data.reply === "string" && data.reply.trim()) || "";
    }).finally(function () { clearTimeout(timer); });
  }

  function ask(text) {
    text = String(text || "").trim().slice(0, MAX_INPUT);
    if (!text || busy) return;
    if (!panel.classList.contains("is-open")) open();
    suggest.hidden = true;
    busy = true; send.disabled = true;
    add("user", text);
    history.push({ role: "user", content: text });
    var pending = add("assistant", T.typing);
    pending.classList.add("chat-msg--typing");
    request().then(function (reply) {
      if (!reply) throw new Error("empty");
      pending.classList.remove("chat-msg--typing");
      render(pending, reply);
      history.push({ role: "assistant", content: reply });
    }).catch(function () {
      pending.classList.remove("chat-msg--typing");
      render(pending, T.error);
      history.pop(); // let the visitor retry the same question
    }).finally(function () {
      busy = false; send.disabled = false; input.focus();
      log.scrollTop = log.scrollHeight;
    });
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var v = input.value;
    input.value = "";
    ask(v);
  });
})();
