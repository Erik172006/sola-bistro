/* Shared helpers for the admin pages */
window.SolaAdmin = (() => {
  const CFG = window.SOLA_CONFIG || {};
  const configured = !!(CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY);
  const sb = configured && window.supabase
    ? window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } })
    : null;

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  let toastTimer;
  function toast(text, isErr = false) {
    document.querySelectorAll(".toast").forEach((t) => t.remove());
    const t = document.createElement("div");
    t.className = "toast" + (isErr ? " err" : ""); t.textContent = text; t.setAttribute("role", "status");
    document.body.appendChild(t);
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.remove(), isErr ? 6000 : 2800);
  }

  function nice(err) {
    const m = (err && (err.message || err.error_description || err.msg)) || String(err || "Something went wrong");
    if (/Invalid login credentials/i.test(m)) return "Wrong email or password.";
    if (/Email not confirmed/i.test(m)) return "Please confirm your email first (check your inbox), then log in.";
    if (/User already registered/i.test(m)) return "This email already has an account — use “I already have an account” below.";
    if (/Password should be/i.test(m)) return "Password must be at least 6 characters.";
    const pd = m.match(/permission denied for (?:table|schema|sequence|function) (\w+)/i);
    if (pd) return `The database blocks access to “${pd[1]}”. Run supabase/fix-permissions.sql once in the Supabase SQL Editor, then reload.`;
    if (/row-level security|permission denied/i.test(m)) return "You don't have permission to do that.";
    if (/rate limit/i.test(m)) return "Too many attempts. Please wait a minute and try again.";
    return m;
  }

  function notConfiguredHTML() {
    return `<div class="auth"><div class="auth-card">
      <div class="auth-brand"><div class="mark">Sola</div><div class="sub">Admin panel</div></div>
      <h1>Connect your database first</h1>
      <p class="hint">The admin panel needs your free Supabase project.</p>
      <ol class="setup-steps">
        <li>Create a free project at <a href="https://supabase.com" target="_blank" rel="noopener">supabase.com</a>.</li>
        <li>In <b>SQL Editor</b>, run the file <code>supabase/setup.sql</code>.</li>
        <li>Copy the <b>Project URL</b> and <b>anon public key</b> into <code>assets/js/config.js</code>.</li>
        <li>Commit to GitHub, wait a minute, and reload this page.</li>
      </ol>
      <p class="hint" style="margin-top:14px">Full steps are in the README file.</p>
      <a class="btn block" href="../">← Back to website</a>
    </div></div>`;
  }

  /* Resize an image in the browser before upload (saves storage + loads faster) */
  function resizeImage(file, max = 1800, quality = 0.84) {
    return new Promise((resolve) => {
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return resolve(file);
      const img = new Image(); const url = URL.createObjectURL(file);
      img.onload = () => {
        const s = Math.min(1, max / Math.max(img.width, img.height));
        if (s === 1 && file.size < 900000) { URL.revokeObjectURL(url); return resolve(file); }
        const c = document.createElement("canvas"); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        c.toBlob((b) => { URL.revokeObjectURL(url); resolve(b ? new File([b], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" }) : file); }, "image/jpeg", quality);
      };
      img.onerror = () => { URL.revokeObjectURL(url); resolve(file); };
      img.src = url;
    });
  }

  async function uploadImage(file, folder = "uploads") {
    if (file.size > 15 * 1024 * 1024) throw new Error("Image is too big (max 15 MB).");
    const f = await resizeImage(file);
    const safe = f.name.toLowerCase().replace(/[^a-z0-9.]+/g, "-").slice(-60);
    const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${safe}`;
    const { error } = await sb.storage.from("media").upload(path, f, { cacheControl: "31536000", upsert: false, contentType: f.type });
    if (error) throw error;
    return sb.storage.from("media").getPublicUrl(path).data.publicUrl;
  }

  const pageUrl = (file) => new URL(file, location.href).href;

  return { sb, configured, $, $$, esc, toast, nice, notConfiguredHTML, uploadImage, pageUrl };
})();
