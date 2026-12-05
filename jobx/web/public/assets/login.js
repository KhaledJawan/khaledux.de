const theme = (() => { try { return localStorage.getItem("theme"); } catch { return null; } })();
if (theme === "dark" || theme === "light") document.documentElement.dataset.theme = theme;

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("login");
  const err = document.getElementById("login-error");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    err.hidden = true;
    const btn = form.querySelector("button");
    btn.disabled = true;
    try {
      const r = await fetch("/jobs/api/login", {
        method: "POST", headers: { "Content-Type": "application/json", "X-JobX": "1" },
        body: JSON.stringify({ password: form.password.value }), credentials: "same-origin",
      });
      const d = await r.json().catch(() => ({}));
      if (r.ok) return location.replace("/jobs/");
      err.textContent = d.error || `Sign-in failed (${r.status}).`;
      err.hidden = false;
    } catch {
      err.textContent = "Network error. Try again.";
      err.hidden = false;
    } finally {
      btn.disabled = false;
    }
  });
});
