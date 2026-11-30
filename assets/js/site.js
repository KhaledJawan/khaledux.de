// khaledux.de — small progressive enhancements. No dependencies.
(function () {
  "use strict";
  var root = document.documentElement;
  root.classList.add("js");

  // Theme toggle (light / dark, persisted; default follows the OS)
  var toggle = document.querySelector(".theme-toggle");
  if (toggle) {
    toggle.addEventListener("click", function () {
      var current = root.getAttribute("data-theme") ||
        (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
      var next = current === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try { localStorage.setItem("theme", next); } catch (e) {}
    });
  }

  // Mobile navigation
  var navToggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  if (navToggle && nav) {
    var setNav = function (open) {
      nav.classList.toggle("is-open", open);
      navToggle.setAttribute("aria-expanded", String(open));
    };
    navToggle.addEventListener("click", function () { setNav(!nav.classList.contains("is-open")); });
    nav.addEventListener("click", function (e) { if (e.target.closest("a")) setNav(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") setNav(false); });
  }

  // Header border on scroll
  var header = document.querySelector(".site-header");
  if (header) {
    var onScroll = function () { header.classList.toggle("is-scrolled", window.scrollY > 8); };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  // Subtle reveal on scroll
  var items = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && items.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add("is-visible"); io.unobserve(entry.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add("is-visible"); });
  }

  // Project filters
  var chips = document.querySelectorAll(".filters .chip");
  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      var f = chip.getAttribute("data-filter");
      chips.forEach(function (c) { c.setAttribute("aria-pressed", String(c === chip)); });
      document.querySelectorAll("#project-list .project-card").forEach(function (card) {
        var groups = (card.getAttribute("data-groups") || "").split(" ");
        card.hidden = f !== "all" && groups.indexOf(f) < 0;
        if (!card.hidden) card.classList.add("is-visible");
      });
    });
  });

  // Contact form (Formspree, AJAX with graceful fallback to normal POST)
  var form = document.querySelector(".contact-form");
  if (form && window.fetch) {
    var msg = {};
    try { msg = JSON.parse(form.getAttribute("data-msg") || "{}"); } catch (e) {}
    var status = form.querySelector(".form-status");
    var button = form.querySelector('button[type="submit"]');
    var show = function (text, kind) {
      status.textContent = text;
      status.className = "form-status" + (kind ? " is-" + kind : "");
    };
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (form._gotcha && form._gotcha.value) return;
      var ok = form.name.value.trim() && /\S+@\S+\.\S+/.test(form.email.value) && form.message.value.trim() && form.consent.checked;
      if (!ok) { show(msg.fill, "error"); return; }
      button.disabled = true;
      var label = button.textContent;
      button.textContent = msg.sending;
      fetch(form.action, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } })
        .then(function (r) {
          if (!r.ok) throw new Error("HTTP " + r.status);
          form.reset();
          show(msg.ok, "ok");
        })
        .catch(function () { show(msg.error, "error"); })
        .finally(function () { button.disabled = false; button.textContent = label; });
    });
  }
})();
