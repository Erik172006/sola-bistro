/* Sola Bistro — Admin panel app */
(() => {
  const { sb, configured, $, $$, esc, toast, nice, notConfiguredHTML, uploadImage, pageUrl } = window.SolaAdmin;
  const root = $("#root");
  let me = null;           // staff row of the logged-in user
  let session = null;
  const isManager = () => me && (me.role === "owner" || me.role === "manager");
  const isOwner = () => me && me.role === "owner";
  const money = (p) => (p === null || p === undefined || p === "" ? "—" : "$" + (Number(p) % 1 ? Number(p).toFixed(2) : Number(p)));
  const todayISO = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  const fmtDate = (iso, opts = { weekday: "short", month: "short", day: "numeric" }) => iso ? new Date(iso + "T00:00").toLocaleDateString("en-US", opts) : "";

  const ICON = {
    home: '<path d="M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6h-6v6H4a1 1 0 01-1-1z"/>',
    cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h10"/>',
    slides: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M8 15l3-3 2 2 3-3 3 3"/>',
    star: '<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/>',
    img: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="M21 15l-5-5L5 21"/>',
    cog: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    team: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0113 0M16 4.5a3.5 3.5 0 010 7M18 14a6 6 0 013.5 6"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0116 0"/>',
  };
  const svg = (k) => `<svg viewBox="0 0 24 24">${ICON[k]}</svg>`;

  const PAGES = [
    { id: "dashboard", label: "Dashboard", icon: "home" },
    { id: "reservations", label: "Reservations", icon: "cal" },
    { grp: "Website content" },
    { id: "menu", label: "Menu", icon: "menu" },
    { id: "slides", label: "Home slides", icon: "slides" },
    { id: "events", label: "Events", icon: "star" },
    { id: "gallery", label: "Gallery", icon: "img" },
    { grp: "Restaurant", manager: true },
    { id: "settings", label: "Restaurant info", icon: "cog", manager: true },
    { id: "subscribers", label: "Mailing list", icon: "mail", manager: true },
    { id: "team", label: "Team & invites", icon: "team", manager: true },
    { grp: "You" },
    { id: "account", label: "My account", icon: "user" },
  ];

  /* ============================ AUTH SCREENS ============================ */
  function authShell(inner) {
    root.innerHTML = `<div class="auth"><div class="auth-card">
      <div class="auth-brand"><div class="mark">Sola</div><div class="sub">Bistro &amp; Wine Bar · Admin</div></div>${inner}</div></div>`;
  }

  async function renderLogin(message = "") {
    authShell(`
      <h1>Staff login</h1><p class="hint">Sign in to manage the website.</p>
      <form id="loginF">
        <label class="field"><span>Email</span><input name="email" type="email" required autocomplete="username" /></label>
        <label class="field"><span>Password</span><input name="password" type="password" required autocomplete="current-password" /></label>
        <button class="btn primary block" id="loginB">Log in</button>
        <p class="msg ${message ? "ok" : ""}" id="loginM">${esc(message)}</p>
      </form>
      <div class="auth-links"><a id="forgot">Forgot password?</a><a href="../">← Website</a></div>
      <div id="setupLink"></div>`);
    $("#loginF").onsubmit = async (e) => {
      e.preventDefault(); const f = e.target; const b = $("#loginB"); b.disabled = true; b.textContent = "Logging in…";
      const { error } = await sb.auth.signInWithPassword({ email: f.email.value.trim(), password: f.password.value });
      b.disabled = false; b.textContent = "Log in";
      if (error) { $("#loginM").className = "msg err"; $("#loginM").textContent = nice(error); return; }
      boot();
    };
    $("#forgot").onclick = renderForgot;
    const { data } = await sb.rpc("setup_needed");
    if (data === true) $("#setupLink").innerHTML = `<p class="msg ok" style="text-align:center">New installation? <a href="join.html?setup=1">Create the owner account →</a></p>`;
  }

  function renderForgot() {
    authShell(`
      <h1>Reset your password</h1><p class="hint">We'll email you a link to choose a new password.</p>
      <form id="fF"><label class="field"><span>Email</span><input name="email" type="email" required /></label>
      <button class="btn primary block" id="fB">Send reset link</button><p class="msg" id="fM"></p></form>
      <div class="auth-links"><a id="back">← Back to login</a></div>`);
    $("#back").onclick = () => renderLogin();
    $("#fF").onsubmit = async (e) => {
      e.preventDefault(); $("#fB").disabled = true;
      const { error } = await sb.auth.resetPasswordForEmail(e.target.email.value.trim(), { redirectTo: pageUrl("reset.html") });
      $("#fB").disabled = false;
      $("#fM").className = "msg " + (error ? "err" : "ok");
      $("#fM").textContent = error ? nice(error) : "If that email has an account, a reset link is on its way. Check your inbox (and spam).";
    };
  }

  function renderNoAccess() {
    authShell(`
      <h1>No access yet</h1>
      <p class="hint">You're signed in as <b>${esc(session.user.email)}</b>, but this account isn't on the Sola team.<br><br>Ask the owner or a manager to send you an <b>invite link</b>, then open it while signed in.</p>
      <div id="claim"></div>
      <button class="btn block" id="out">Log out</button>`);
    $("#out").onclick = logout;
    sb.rpc("setup_needed").then(({ data }) => {
      if (data === true) $("#claim").innerHTML = `<a class="btn primary block" href="join.html?setup=1" style="margin-bottom:10px">Finish first-time setup (become Owner)</a>`;
    });
  }

  async function logout() { await sb.auth.signOut(); me = null; session = null; location.hash = ""; renderLogin("You have been logged out."); }

  /* ============================ APP SHELL ============================ */
  function renderShell() {
    root.innerHTML = `
      <div class="mobile-bar"><span class="mark">Sola</span><button id="navT">Menu</button></div>
      <div class="app" id="app">
        <aside class="side">
          <div class="brand"><div class="mark">Sola</div><div class="sub">Admin panel</div></div>
          <nav id="nav">${PAGES.filter((p) => !p.manager || isManager()).map((p) => p.grp
            ? `<div class="grp">${p.grp}</div>`
            : `<a data-p="${p.id}" href="#/${p.id}">${svg(p.icon)}<span>${p.label}</span>${p.id === "reservations" ? '<span class="badge" id="newBadge" hidden></span>' : ""}</a>`).join("")}</nav>
          <div class="me">
            <b>${esc(me.full_name || me.email)}</b><span class="role ${me.role}">${me.role}</span>
            <div class="row"><a class="btn sm" href="../" target="_blank">View site ↗</a><button class="btn sm" id="logout">Log out</button></div>
          </div>
        </aside>
        <main class="main" id="view"></main>
      </div>`;
    $("#logout").onclick = logout;
    $("#navT").onclick = () => $("#app").classList.toggle("nav-open");
    $("#nav").addEventListener("click", () => $("#app").classList.remove("nav-open"));
    $("#app").addEventListener("click", (e) => { if (e.target.id === "app") $("#app").classList.remove("nav-open"); });
    refreshBadge();
  }

  async function refreshBadge() {
    const { count } = await sb.from("reservations").select("id", { count: "exact", head: true }).eq("status", "new");
    const b = $("#newBadge"); if (!b) return;
    b.hidden = !count; b.textContent = count || "";
  }

  function route() {
    if (!me) return;
    let id = (location.hash.match(/^#\/(\w+)/) || [])[1] || "dashboard";
    const page = PAGES.find((p) => p.id === id);
    if (!page || (page.manager && !isManager())) id = "dashboard";
    $$("#nav a").forEach((a) => a.classList.toggle("active", a.dataset.p === id));
    const v = $("#view"); v.innerHTML = '<div class="spinner"></div>';
    VIEWS[id](v).catch((err) => { console.error(err); v.innerHTML = `<div class="card"><b>Could not load this page.</b><p class="msg err">${esc(nice(err))}</p></div>`; });
    scrollTo(0, 0);
  }

  const top = (title, sub = "", acts = "") => `<div class="topbar"><div><h1>${title}</h1>${sub ? `<div class="sub">${sub}</div>` : ""}</div><div class="acts">${acts}</div></div>`;
  async function q(promise) { const { data, error } = await promise; if (error) throw error; return data; }

  /* ============================ MODAL FORM ============================ */
  function openForm({ title, fields, values = {}, saveLabel = "Save", onSave }) {
    const bg = document.createElement("div"); bg.className = "modal-bg";
    const input = (f) => {
      const v = values[f.k] ?? f.def ?? "";
      const req = f.required ? "required" : "";
      switch (f.type) {
        case "textarea": return `<label class="field"><span>${f.label}</span><textarea name="${f.k}" rows="${f.rows || 4}" ${req}>${esc(v)}</textarea>${f.hint ? `<small>${f.hint}</small>` : ""}</label>`;
        case "checkbox": return `<label class="check"><input type="checkbox" name="${f.k}" ${v === true || (v === "" && f.def !== false) ? "checked" : ""} /> ${f.label}</label>`;
        case "select": return `<label class="field"><span>${f.label}</span><select name="${f.k}" ${req}>${f.options.map((o) => `<option value="${esc(o.value)}" ${String(o.value) === String(v) ? "selected" : ""}>${esc(o.label)}</option>`).join("")}</select>${f.hint ? `<small>${f.hint}</small>` : ""}</label>`;
        case "image": return `<div class="field"><span>${f.label}</span><div class="img-field">
            <img class="img-prev" data-prev="${f.k}" src="${esc(v)}" alt="" onerror="this.removeAttribute('src')" />
            <div class="img-ctrl"><span class="btn upload-btn">⬆ Upload photo<input type="file" accept="image/*" data-up="${f.k}" /></span>
            <input name="${f.k}" value="${esc(v)}" placeholder="…or paste an image link (https://…)" /><small data-st="${f.k}">${f.hint || "JPG/PNG. Big photos are resized automatically."}</small></div></div></div>`;
        case "tags": return `<label class="field"><span>${f.label}</span><input name="${f.k}" value="${esc((v || []).join(", "))}" placeholder="${f.placeholder || ""}" />${f.hint ? `<small>${f.hint}</small>` : ""}</label>`;
        default: return `<label class="field"><span>${f.label}</span><input name="${f.k}" type="${f.type || "text"}" value="${esc(v)}" ${f.step ? `step="${f.step}"` : ""} placeholder="${esc(f.placeholder || "")}" ${req} />${f.hint ? `<small>${f.hint}</small>` : ""}</label>`;
      }
    };
    // pair "half" fields into rows
    let html = "", buf = [];
    fields.forEach((f) => { if (f.half) { buf.push(input(f)); if (buf.length === 2) { html += `<div class="grid2">${buf.join("")}</div>`; buf = []; } } else { if (buf.length) { html += `<div class="grid2">${buf.join("")}</div>`; buf = []; } html += input(f); } });
    if (buf.length) html += `<div class="grid2">${buf.join("")}</div>`;

    bg.innerHTML = `<form class="modal" novalidate><header><h2>${esc(title)}</h2><button type="button" class="x" aria-label="Close">×</button></header>
      <div class="body">${html}<p class="msg err" data-msg></p></div>
      <footer><button type="button" class="btn" data-cancel>Cancel</button><button class="btn primary" data-save>${saveLabel}</button></footer></form>`;
    document.body.appendChild(bg);
    const form = $("form", bg);
    const close = () => { bg.remove(); document.removeEventListener("keydown", onKey); };
    const onKey = (e) => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", onKey);
    $(".x", bg).onclick = close; $("[data-cancel]", bg).onclick = close;
    bg.addEventListener("mousedown", (e) => { if (e.target === bg) close(); });
    setTimeout(() => { const first = $("input:not([type=file]):not([type=checkbox]), textarea, select", form); first && first.focus(); }, 50);

    $$("[data-up]", bg).forEach((inp) => inp.onchange = async () => {
      const k = inp.dataset.up, file = inp.files[0]; if (!file) return;
      const st = $(`[data-st="${k}"]`, bg); st.textContent = "Uploading…"; $("[data-save]", bg).disabled = true;
      try { const url = await uploadImage(file, k === "image_url" ? "photos" : k); form[k].value = url; $(`[data-prev="${k}"]`, bg).src = url; st.textContent = "Uploaded ✓"; }
      catch (err) { st.textContent = nice(err); st.style.color = "var(--bad)"; }
      finally { $("[data-save]", bg).disabled = false; inp.value = ""; }
    });
    $$("input[name]", bg).forEach((i) => { const p = $(`[data-prev="${i.name}"]`, bg); if (p) i.addEventListener("change", () => (p.src = i.value)); });

    form.onsubmit = async (e) => {
      e.preventDefault();
      const out = {};
      for (const f of fields) {
        const el = form[f.k]; if (!el) continue;
        if (f.type === "checkbox") out[f.k] = el.checked;
        else if (f.type === "number") out[f.k] = el.value === "" ? null : Number(el.value);
        else if (f.type === "tags") out[f.k] = el.value.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
        else if (f.type === "date") out[f.k] = el.value || null;
        else if (f.type === "select" && f.numeric) out[f.k] = Number(el.value);
        else out[f.k] = el.value.trim();
        if (f.required && (out[f.k] === "" || out[f.k] === null)) { $("[data-msg]", bg).textContent = `Please fill in “${f.label}”.`; el.focus(); return; }
      }
      const b = $("[data-save]", bg); b.disabled = true; b.textContent = "Saving…";
      try { await onSave(out); close(); }
      catch (err) { console.error(err); $("[data-msg]", bg).textContent = nice(err); b.disabled = false; b.textContent = saveLabel; }
    };
  }

  function confirmBox(text, yes = "Delete") {
    return new Promise((res) => {
      const bg = document.createElement("div"); bg.className = "modal-bg";
      bg.innerHTML = `<div class="modal" style="width:min(420px,100%)"><div class="body"><p style="margin:0;font-weight:600">${esc(text)}</p></div>
        <footer><button class="btn" data-n>Cancel</button><button class="btn primary" data-y>${esc(yes)}</button></footer></div>`;
      document.body.appendChild(bg);
      const done = (v) => { bg.remove(); res(v); };
      $("[data-n]", bg).onclick = () => done(false); $("[data-y]", bg).onclick = () => done(true);
      bg.addEventListener("mousedown", (e) => { if (e.target === bg) done(false); });
      $("[data-y]", bg).focus();
    });
  }

  /* Move a row up/down by renumbering sort for the whole list */
  async function move(table, list, idx, dir) {
    const j = idx + dir; if (j < 0 || j >= list.length) return;
    const arr = list.slice(); [arr[idx], arr[j]] = [arr[j], arr[idx]];
    const changes = arr.map((r, i) => ({ id: r.id, sort: i + 1 })).filter((c, i) => arr[i].sort !== c.sort);
    await Promise.all(changes.map((c) => q(sb.from(table).update({ sort: c.sort }).eq("id", c.id))));
  }

  const rowActs = (i, n, extra = "") => `${extra}
    <button class="btn icon sm" data-act="up" data-i="${i}" title="Move up" ${i === 0 ? "disabled" : ""}>↑</button>
    <button class="btn icon sm" data-act="down" data-i="${i}" title="Move down" ${i === n - 1 ? "disabled" : ""}>↓</button>
    <button class="btn sm" data-act="edit" data-i="${i}">Edit</button>
    <button class="btn sm danger" data-act="del" data-i="${i}">Delete</button>`;

  /* ============================ VIEWS ============================ */
  const VIEWS = {};

  /* ---------- Dashboard ---------- */
  VIEWS.dashboard = async (v) => {
    const t = todayISO();
    const [newRes, upcoming, items, subs] = await Promise.all([
      sb.from("reservations").select("id", { count: "exact", head: true }).eq("status", "new"),
      q(sb.from("reservations").select("*").gte("res_date", t).in("status", ["new", "confirmed"]).order("res_date").order("res_time").limit(8)),
      sb.from("menu_items").select("id", { count: "exact", head: true }),
      isManager() ? sb.from("subscribers").select("id", { count: "exact", head: true }) : Promise.resolve({ count: null }),
    ]);
    const todayList = upcoming.filter((r) => r.res_date === t);
    const guestsToday = todayList.reduce((s, r) => s + r.guests, 0);
    const hello = new Date().getHours() < 12 ? "Good morning" : new Date().getHours() < 18 ? "Good afternoon" : "Good evening";
    v.innerHTML = top(`${hello}${me.full_name ? ", " + esc(me.full_name.split(" ")[0]) : ""}`, fmtDate(t, { weekday: "long", month: "long", day: "numeric" }),
      `<a class="btn" href="../" target="_blank">View website ↗</a>`) + `
      <div class="kpis">
        <div class="kpi"><div class="n">${newRes.count ?? 0}</div><div class="l">New reservation requests</div></div>
        <div class="kpi"><div class="n">${todayList.length}</div><div class="l">Bookings today · ${guestsToday} guests</div></div>
        <div class="kpi"><div class="n">${items.count ?? 0}</div><div class="l">Dishes on the menu</div></div>
        <div class="kpi"><div class="n">${subs.count ?? "—"}</div><div class="l">Mailing list subscribers</div></div>
      </div>
      <div class="card"><h2>Upcoming reservations</h2>${upcoming.length ? `<div class="list">${upcoming.map((r) => `
        <div class="row-item"><div class="res-when" style="min-width:74px"><b>${new Date(r.res_date + "T00:00").getDate()}</b><span>${fmtDate(r.res_date, { month: "short" })}</span></div>
        <div class="row-main"><div class="row-title">${esc(r.name)} <span class="pill ${r.status}">${r.status}</span></div><div class="row-sub">${esc(r.res_time)} · ${r.guests} guests · ${esc(r.phone)}</div></div></div>`).join("")}</div>
        <p style="margin:14px 0 0"><a href="#/reservations">Manage all reservations →</a></p>` : `<div class="empty">No upcoming reservations yet.</div>`}</div>
      <div class="card"><h2>Quick actions</h2><div class="toolbar" style="margin:0">
        <a class="btn" href="#/menu">+ Add a dish</a><a class="btn" href="#/events">+ Add an event</a><a class="btn" href="#/slides">Change home slides</a><a class="btn" href="#/gallery">Upload photos</a>
        ${isManager() ? `<a class="btn" href="#/team">Invite a team member</a>` : ""}</div></div>`;
  };

  /* ---------- Reservations ---------- */
  async function emailGuest(r) {
    if (!r.email) { toast("Confirmed. This guest left no email, so please call them.", false); return; }
    let error;
    try { ({ error } = await sb.functions.invoke("send-confirmation", { body: { id: r.id } })); } catch (e) { error = e; }
    if (!error) { toast(`Confirmed and email sent to ${r.email} ✓`); return; }
    let why = error.message || "unknown error";
    try { const j = await error.context.json(); if (j && j.error) why = j.error; } catch {}
    if (/Failed to send a request|Failed to fetch|NetworkError/i.test(why)) why = "the email function can't be reached. Check that send-confirmation is deployed in Supabase.";
    if (/not found|404/i.test(why) && !/Reservation/.test(why)) why = "the email function was not found. Deploy send-confirmation in Supabase (Edge Functions).";
    toast(`Confirmed, but the email was NOT sent: ${why}`, true);
  }
  let resFilter = "upcoming";
  VIEWS.reservations = async (v) => {
    const t = todayISO();
    let query = sb.from("reservations").select("*");
    if (resFilter === "upcoming") query = query.gte("res_date", t).in("status", ["new", "confirmed"]).order("res_date").order("res_time");
    else if (resFilter === "new") query = query.eq("status", "new").order("res_date");
    else if (resFilter === "past") query = query.lt("res_date", t).order("res_date", { ascending: false }).limit(200);
    else query = query.order("created_at", { ascending: false }).limit(300);
    const rows = await q(query);
    v.innerHTML = top("Reservations", "Requests sent from the website’s booking form.", `<button class="btn" id="rf">↻ Refresh</button>`) + `
      <div class="toolbar"><div class="seg" id="seg">${[["upcoming", "Upcoming"], ["new", "New"], ["past", "Past"], ["all", "All"]].map(([k, l]) => `<button data-f="${k}" class="${resFilter === k ? "on" : ""}">${l}</button>`).join("")}</div></div>
      <div class="list" id="rl">${rows.length ? rows.map((r, i) => `
        <div class="row-item res-card">
          <div class="res-when"><b>${new Date(r.res_date + "T00:00").getDate()}</b><span>${fmtDate(r.res_date, { weekday: "short", month: "short" })}</span></div>
          <div class="row-main">
            <div class="row-title">${esc(r.name)} <span class="pill ${r.status}">${r.status}</span>${r.notified_at ? ` <span class="pill done" title="Confirmation email sent">emailed ✓</span>` : ""}</div>
            <div class="row-sub">${esc(r.res_time)} · ${r.guests} ${r.guests === 1 ? "guest" : "guests"} · <a href="tel:${esc(r.phone.replace(/[^\d+]/g, ""))}">${esc(r.phone)}</a>${r.email ? ` · <a href="mailto:${esc(r.email)}">${esc(r.email)}</a>` : ""}</div>
            ${r.notes ? `<div class="res-notes">${esc(r.notes)}</div>` : ""}
          </div>
          <div class="row-acts">
            ${r.status !== "confirmed" ? `<button class="btn sm" data-s="confirmed" data-i="${i}">✓ Confirm${r.email ? " + email" : ""}</button>` : ""}
            ${r.status === "confirmed" && r.email ? `<button class="btn sm" data-mail="${i}">${r.notified_at ? "✉ Resend email" : "✉ Send email"}</button>` : ""}
            ${r.status !== "declined" ? `<button class="btn sm" data-s="declined" data-i="${i}">Decline</button>` : ""}
            ${r.status !== "done" ? `<button class="btn sm" data-s="done" data-i="${i}">Done</button>` : ""}
            ${isManager() ? `<button class="btn sm danger" data-del="${i}">Delete</button>` : ""}
          </div>
        </div>`).join("") : `<div class="empty">No reservations here.</div>`}</div>`;
    $("#rf").onclick = () => route();
    $("#seg").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; resFilter = b.dataset.f; route(); };
    $("#rl").onclick = async (e) => {
      const b = e.target.closest("button"); if (!b) return;
      try {
        if (b.dataset.s) {
          const r = rows[b.dataset.i];
          await q(sb.from("reservations").update({ status: b.dataset.s }).eq("id", r.id));
          if (b.dataset.s === "confirmed") await emailGuest(r); else toast(`Marked as ${b.dataset.s}`);
          refreshBadge(); route();
        }
        if (b.dataset.mail) { await emailGuest(rows[b.dataset.mail]); route(); }
        if (b.dataset.del) { const r = rows[b.dataset.del]; if (!(await confirmBox(`Delete the reservation for ${r.name}?`))) return; await q(sb.from("reservations").delete().eq("id", r.id)); toast("Deleted"); refreshBadge(); route(); }
      } catch (err) { console.error(err); toast(nice(err), true); }
    };
  };

  /* ---------- Menu ---------- */
  let menuSearch = "";
  VIEWS.menu = async (v) => {
    const [cats, items] = await Promise.all([
      q(sb.from("menu_categories").select("*").order("sort").order("id")),
      q(sb.from("menu_items").select("*").order("sort").order("id")),
    ]);
    const catFields = [
      { k: "name", label: "Category name", required: true, placeholder: "e.g. Starters" },
      { k: "description", label: "Short note (optional)", placeholder: "e.g. Made for sharing." },
      { k: "active", label: "Show this category on the website", type: "checkbox", def: true },
    ];
    const itemFields = () => [
      { k: "name", label: "Dish name", required: true },
      { k: "description", label: "Description", type: "textarea", rows: 3 },
      { k: "price", label: "Price ($)", type: "number", step: "0.01", half: true },
      { k: "category_id", label: "Category", type: "select", numeric: true, options: cats.map((c) => ({ value: c.id, label: c.name })), half: true },
      { k: "tags", label: "Labels", type: "tags", placeholder: "signature, vegetarian, new", hint: "Comma separated. Useful: signature, house-made, vegetarian, vegan, gluten-free, new, spicy. “signature” dishes appear in Chef's favorites." },
      { k: "image_url", label: "Photo (optional)", type: "image" },
      { k: "available", label: "Available (uncheck to show “Sold out”)", type: "checkbox", def: true },
    ];
    const ql = menuSearch.toLowerCase();
    const match = (i) => !ql || (i.name + " " + i.description + " " + (i.tags || []).join(" ")).toLowerCase().includes(ql);

    v.innerHTML = top("Menu", `${cats.length} categories · ${items.length} dishes`, `<button class="btn" id="addCat">+ Category</button><button class="btn primary" id="addItem" ${cats.length ? "" : "disabled"}>+ Add dish</button>`) + `
      <div class="toolbar"><input id="ms" type="search" placeholder="Search dishes…" value="${esc(menuSearch)}" /></div>
      <div id="cats">${cats.length ? cats.map((c, ci) => {
        const list = items.filter((i) => i.category_id === c.id);
        const shown = list.filter(match);
        if (ql && !shown.length) return "";
        return `<div class="cat-block">
          <div class="cat-head"><h3>${esc(c.name)} ${c.active ? "" : '<span class="pill hidden">hidden</span>'}</h3>
            <div class="row-acts">
              <button class="btn sm" data-cact="add" data-ci="${ci}">+ Dish</button>
              <button class="btn icon sm" data-cact="up" data-ci="${ci}" ${ci === 0 ? "disabled" : ""}>↑</button>
              <button class="btn icon sm" data-cact="down" data-ci="${ci}" ${ci === cats.length - 1 ? "disabled" : ""}>↓</button>
              <button class="btn sm" data-cact="edit" data-ci="${ci}">Edit</button>
              <button class="btn sm danger" data-cact="del" data-ci="${ci}">Delete</button>
            </div></div>
          <div class="list">${shown.length ? shown.map((it) => { const ii = list.indexOf(it); return `
            <div class="row-item ${it.available ? "" : "off"}">
              ${it.image_url ? `<img class="thumb" src="${esc(it.image_url)}" alt="" onerror="this.style.visibility='hidden'">` : ""}
              <div class="row-main"><div class="row-title">${esc(it.name)} ${(it.tags || []).map((t) => `<span class="pill">${esc(t)}</span>`).join("")} ${it.available ? "" : '<span class="pill declined">sold out</span>'}</div>
                <div class="row-sub">${esc(it.description) || "<i>No description</i>"}</div></div>
              <div class="price">${money(it.price)}</div>
              <div class="row-acts">
                <button class="btn sm" data-iact="avail" data-id="${it.id}" title="Toggle sold out">${it.available ? "Sold out" : "Available"}</button>
                <button class="btn icon sm" data-iact="up" data-id="${it.id}" ${ii === 0 || ql ? "disabled" : ""}>↑</button>
                <button class="btn icon sm" data-iact="down" data-id="${it.id}" ${ii === list.length - 1 || ql ? "disabled" : ""}>↓</button>
                <button class="btn sm" data-iact="edit" data-id="${it.id}">Edit</button>
                <button class="btn sm danger" data-iact="del" data-id="${it.id}">Delete</button>
              </div></div>`; }).join("") : `<div class="empty">No dishes yet — click “+ Dish”.</div>`}</div></div>`;
      }).join("") : `<div class="empty">Start by adding a category, e.g. “Starters”.</div>`}</div>`;

    const ms = $("#ms"); ms.oninput = () => { menuSearch = ms.value; clearTimeout(ms._t); ms._t = setTimeout(() => { route(); setTimeout(() => { const n = $("#ms"); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 30); }, 250); };
    const addItem = (catId) => openForm({ title: "Add a dish", fields: itemFields(), values: { category_id: catId ?? cats[0]?.id, available: true },
      onSave: async (d) => { d.sort = items.filter((i) => i.category_id === d.category_id).reduce((m, i) => Math.max(m, i.sort), 0) + 1; await q(sb.from("menu_items").insert(d)); toast("Dish added"); route(); } });
    $("#addItem").onclick = () => addItem();
    $("#addCat").onclick = () => openForm({ title: "New category", fields: catFields, values: { active: true },
      onSave: async (d) => { d.sort = cats.reduce((m, c) => Math.max(m, c.sort), 0) + 1; await q(sb.from("menu_categories").insert(d)); toast("Category added"); route(); } });

    $("#cats").onclick = async (e) => {
      const b = e.target.closest("button"); if (!b) return;
      try {
        if (b.dataset.cact) {
          const ci = +b.dataset.ci, c = cats[ci], a = b.dataset.cact;
          if (a === "add") addItem(c.id);
          if (a === "up" || a === "down") { await move("menu_categories", cats, ci, a === "up" ? -1 : 1); route(); }
          if (a === "edit") openForm({ title: "Edit category", fields: catFields, values: c, onSave: async (d) => { await q(sb.from("menu_categories").update(d).eq("id", c.id)); toast("Saved"); route(); } });
          if (a === "del") {
            const n = items.filter((i) => i.category_id === c.id).length;
            if (!(await confirmBox(n ? `Delete “${c.name}” and its ${n} dishes? This cannot be undone.` : `Delete “${c.name}”?`))) return;
            await q(sb.from("menu_categories").delete().eq("id", c.id)); toast("Category deleted"); route();
          }
        }
        if (b.dataset.iact) {
          const it = items.find((i) => i.id === +b.dataset.id), a = b.dataset.iact;
          const list = items.filter((i) => i.category_id === it.category_id);
          if (a === "avail") { await q(sb.from("menu_items").update({ available: !it.available }).eq("id", it.id)); toast(it.available ? "Marked sold out" : "Available again"); route(); }
          if (a === "up" || a === "down") { await move("menu_items", list, list.indexOf(it), a === "up" ? -1 : 1); route(); }
          if (a === "edit") openForm({ title: "Edit dish", fields: itemFields(), values: it, onSave: async (d) => { await q(sb.from("menu_items").update(d).eq("id", it.id)); toast("Saved"); route(); } });
          if (a === "del") { if (!(await confirmBox(`Delete “${it.name}”?`))) return; await q(sb.from("menu_items").delete().eq("id", it.id)); toast("Dish deleted"); route(); }
        }
      } catch (err) { toast(nice(err), true); }
    };
  };

  /* ---------- Generic sortable list (slides, gallery) ---------- */
  function simpleList({ table, title, sub, addLabel, fields, rowHTML, sortable = true, order = [["sort", true], ["id", true]], newDefaults = {} }) {
    return async (v) => {
      let qy = sb.from(table).select("*"); order.forEach(([c, asc]) => (qy = qy.order(c, { ascending: asc, nullsFirst: false })));
      const rows = await q(qy);
      v.innerHTML = top(title, sub, `<button class="btn primary" id="add">${addLabel}</button>`) +
        `<div class="list" id="lst">${rows.length ? rows.map((r, i) => `<div class="row-item ${r.active === false ? "off" : ""}">${rowHTML(r)}<div class="row-acts">${sortable ? rowActs(i, rows.length) : `<button class="btn sm" data-act="edit" data-i="${i}">Edit</button><button class="btn sm danger" data-act="del" data-i="${i}">Delete</button>`}</div></div>`).join("") : `<div class="empty">Nothing here yet.</div>`}</div>`;
      $("#add").onclick = () => openForm({ title: addLabel.replace("+ ", ""), fields, values: { ...newDefaults },
        onSave: async (d) => { if (sortable) d.sort = rows.reduce((m, r) => Math.max(m, r.sort || 0), 0) + 1; await q(sb.from(table).insert(d)); toast("Added"); route(); } });
      $("#lst").onclick = async (e) => {
        const b = e.target.closest("button[data-act]"); if (!b) return;
        const i = +b.dataset.i, r = rows[i], a = b.dataset.act;
        try {
          if (a === "up" || a === "down") { await move(table, rows, i, a === "up" ? -1 : 1); route(); }
          if (a === "edit") openForm({ title: "Edit", fields, values: r, onSave: async (d) => { await q(sb.from(table).update(d).eq("id", r.id)); toast("Saved"); route(); } });
          if (a === "del") { if (!(await confirmBox("Delete this item?"))) return; await q(sb.from(table).delete().eq("id", r.id)); toast("Deleted"); route(); }
        } catch (err) { toast(nice(err), true); }
      };
    };
  }

  VIEWS.slides = simpleList({
    table: "slides", title: "Home slides", sub: "The big rotating photos at the top of the home page. Use wide, bright photos (landscape).", addLabel: "+ Add slide",
    newDefaults: { active: true, cta_label: "Reserve a table", cta_link: "#reserve" },
    fields: [
      { k: "image_url", label: "Photo", type: "image", hint: "Wide landscape photo, at least 1600px wide looks best." },
      { k: "title", label: "Headline", required: true, placeholder: "e.g. Delicious Food. Great Wine." },
      { k: "subtitle", label: "Text under the headline", type: "textarea", rows: 2 },
      { k: "cta_label", label: "Button text", half: true, placeholder: "Reserve a table" },
      { k: "cta_link", label: "Button goes to", type: "select", half: true, options: [
        { value: "#reserve", label: "Reservations" }, { value: "#menu", label: "Menu" }, { value: "#events", label: "Events" },
        { value: "#gallery", label: "Gallery" }, { value: "#visit", label: "Location & hours" }, { value: "#about", label: "Our story" }] },
      { k: "active", label: "Show this slide", type: "checkbox", def: true },
    ],
    rowHTML: (r) => `<img class="thumb" style="width:96px" src="${esc(r.image_url)}" alt="" onerror="this.style.visibility='hidden'"><div class="row-main"><div class="row-title">${esc(r.title)} ${r.active ? "" : '<span class="pill hidden">hidden</span>'}</div><div class="row-sub">${esc(r.subtitle)}</div></div>`,
  });

  VIEWS.gallery = simpleList({
    table: "gallery", title: "Gallery", sub: "Photos shown in the “A look inside” section. The first photo is shown large.", addLabel: "+ Add photo",
    fields: [{ k: "image_url", label: "Photo", type: "image", required: true }, { k: "caption", label: "Caption (optional)" }],
    rowHTML: (r) => `<img class="thumb" src="${esc(r.image_url)}" alt="" onerror="this.style.visibility='hidden'"><div class="row-main"><div class="row-title">${esc(r.caption) || "<i>No caption</i>"}</div></div>`,
  });

  VIEWS.events = simpleList({
    table: "events", title: "Events", sub: "Events with a past date are hidden from the website automatically. Leave the date empty for ongoing things (e.g. “Live music every Friday”).",
    addLabel: "+ Add event", sortable: false, order: [["event_date", true], ["id", true]], newDefaults: { active: true },
    fields: [
      { k: "title", label: "Event name", required: true, placeholder: "e.g. Wine tasting night" },
      { k: "event_date", label: "Date (optional)", type: "date", half: true },
      { k: "event_time", label: "Time / when", half: true, placeholder: "e.g. 7 PM, or Every Friday" },
      { k: "description", label: "Description", type: "textarea", rows: 3 },
      { k: "image_url", label: "Photo", type: "image" },
      { k: "active", label: "Show on website", type: "checkbox", def: true },
    ],
    rowHTML: (r) => `<img class="thumb" src="${esc(r.image_url)}" alt="" onerror="this.style.visibility='hidden'"><div class="row-main"><div class="row-title">${esc(r.title)} ${r.active ? "" : '<span class="pill hidden">hidden</span>'} ${r.event_date && r.event_date < todayISO() ? '<span class="pill done">past</span>' : ""}</div><div class="row-sub">${[r.event_date ? fmtDate(r.event_date) : "Ongoing", r.event_time].filter(Boolean).map(esc).join(" · ")}</div></div>`,
  });

  /* ---------- Settings ---------- */
  const SETTINGS = [
    ["Basics", [
      { k: "name", label: "Restaurant name", required: true },
      { k: "tagline", label: "Tagline" },
      { k: "intro", label: "Short introduction", type: "textarea", rows: 3 },
    ]],
    ["Announcement bar (top of the website)", [
      { k: "announcement", label: "Announcement text", placeholder: "e.g. Closed Thanksgiving Day — happy holidays!" },
      { k: "announcement_active", label: "Show the announcement bar", type: "checkbox" },
    ]],
    ["Our story", [
      { k: "about_title", label: "Title" },
      { k: "about_text", label: "Text", type: "textarea", rows: 7, hint: "Leave an empty line between paragraphs." },
      { k: "features", label: "Highlights (one per line)", type: "textarea", rows: 4 },
    ]],
    ["Contact & hours", [
      { k: "phone", label: "Phone", half: true }, { k: "email", label: "Email", half: true },
      { k: "address", label: "Address" },
      { k: "maps_link", label: "Google Maps link" },
      { k: "hours", label: "Opening hours (one line per row)", type: "textarea", rows: 3 },
      { k: "price_range", label: "Price range" },
    ]],
    ["Reviews & links", [
      { k: "google_rating", label: "Google rating", half: true }, { k: "google_reviews", label: "Number of Google reviews", half: true },
      { k: "facebook_rating", label: "Facebook rating", half: true }, { k: "facebook_reviews", label: "Facebook votes", half: true },
      { k: "award", label: "Award / badge text" },
      { k: "facebook_url", label: "Facebook page link" }, { k: "tripadvisor_url", label: "TripAdvisor link" }, { k: "instagram_url", label: "Instagram link" },
    ]],
    ["Menu & reservations", [
      { k: "menu_notes", label: "Notes under the menu (one per line)", type: "textarea", rows: 3 },
      { k: "reservation_note", label: "Text next to the booking form", type: "textarea", rows: 2 },
    ]],
  ];
  VIEWS.settings = async (v) => {
    const row = await q(sb.from("settings").select("data").eq("id", 1).maybeSingle());
    const data = { ...(window.SOLA_DEFAULT_SETTINGS || {}), ...(row?.data || {}) };
    v.innerHTML = top("Restaurant info", "Text, contact details and hours shown on the website.") +
      SETTINGS.map(([g, fs], gi) => `<div class="card"><h2>${g}</h2><button class="btn" data-g="${gi}">Edit ${g.split(" (")[0].toLowerCase()}</button>
        <div style="margin-top:12px;color:var(--muted);font-size:.9rem">${fs.map((f) => `<div><b style="color:var(--ink)">${f.label}:</b> ${f.type === "checkbox" ? (data[f.k] ? "Yes" : "No") : esc(String(data[f.k] ?? "").slice(0, 140)) || "<i>empty</i>"}</div>`).join("")}</div></div>`).join("");
    v.onclick = (e) => {
      const b = e.target.closest("[data-g]"); if (!b) return;
      const [g, fs] = SETTINGS[+b.dataset.g];
      openForm({ title: g, fields: fs, values: data, onSave: async (d) => {
        const fresh = await q(sb.from("settings").select("data").eq("id", 1).maybeSingle());
        await q(sb.from("settings").upsert({ id: 1, data: { ...(fresh?.data || {}), ...d }, updated_at: new Date().toISOString() }));
        toast("Saved — the website is updated"); route();
      } });
    };
  };

  /* ---------- Subscribers ---------- */
  VIEWS.subscribers = async (v) => {
    const rows = await q(sb.from("subscribers").select("*").order("created_at", { ascending: false }));
    v.innerHTML = top("Mailing list", `${rows.length} people joined from the website footer.`, `<button class="btn" id="csv" ${rows.length ? "" : "disabled"}>⬇ Export CSV</button>`) +
      `<div class="card table-wrap">${rows.length ? `<table><thead><tr><th>Email</th><th>Joined</th><th></th></tr></thead><tbody>${rows.map((r, i) => `<tr><td>${esc(r.email)}</td><td>${new Date(r.created_at).toLocaleDateString()}</td><td style="text-align:right"><button class="btn sm danger" data-i="${i}">Remove</button></td></tr>`).join("")}</tbody></table>` : `<div class="empty">No subscribers yet.</div>`}</div>`;
    $("#csv").onclick = () => {
      const csv = "email,joined\n" + rows.map((r) => `${r.email},${r.created_at.slice(0, 10)}`).join("\n");
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = "sola-mailing-list.csv"; a.click();
    };
    v.querySelector("tbody")?.addEventListener("click", async (e) => {
      const b = e.target.closest("button"); if (!b) return; const r = rows[b.dataset.i];
      if (!(await confirmBox(`Remove ${r.email} from the mailing list?`, "Remove"))) return;
      try { await q(sb.from("subscribers").delete().eq("id", r.id)); toast("Removed"); route(); } catch (err) { toast(nice(err), true); }
    });
  };

  /* ---------- Team & invites ---------- */
  const ROLE_INFO = {
    owner: "Everything, including team members and roles",
    manager: "Content, reservations, restaurant info, mailing list; can invite editors",
    editor: "Menu, slides, events, gallery and reservations",
  };
  VIEWS.team = async (v) => {
    const [staff, invites] = await Promise.all([
      q(sb.from("staff").select("*").order("created_at")),
      q(sb.from("invites").select("*").is("used_at", null).gt("expires_at", new Date().toISOString()).order("created_at", { ascending: false })),
    ]);
    const roles = isOwner() ? ["editor", "manager", "owner"] : ["editor"];
    const link = (t) => pageUrl("join.html?invite=" + t);
    v.innerHTML = top("Team & invites", "Invite people with a link. They open it, create their own password, and get access.") + `
      <div class="card"><h2>Invite someone</h2>
        <form id="invF"><div class="grid2">
          <label class="field"><span>Role</span><select name="role">${roles.map((r) => `<option value="${r}">${r[0].toUpperCase() + r.slice(1)}</option>`).join("")}</select><small id="roleInfo">${ROLE_INFO[roles[0]]}</small></label>
          <label class="field"><span>Link valid for</span><select name="days"><option value="1">1 day</option><option value="3">3 days</option><option value="7" selected>7 days</option><option value="14">14 days</option><option value="30">30 days</option></select></label>
        </div>
        <label class="field"><span>Their email (optional)</span><input name="email" type="email" placeholder="If set, only this email can use the link" /></label>
        <label class="field"><span>Note (optional)</span><input name="note" placeholder="e.g. New host — Maria" /></label>
        <button class="btn primary" id="invB">Create invite link</button></form>
        <div id="invOut"></div>
      </div>
      <div class="card"><h2>Team members (${staff.length})</h2><div class="list" id="staffL">${staff.map((s, i) => `
        <div class="row-item"><div class="row-main"><div class="row-title">${esc(s.full_name || s.email)} ${s.user_id === me.user_id ? '<span class="pill">you</span>' : ""}</div><div class="row-sub">${esc(s.email)} · joined ${new Date(s.created_at).toLocaleDateString()}</div></div>
          <div class="row-acts">${isOwner() && s.user_id !== me.user_id
            ? `<select data-role="${i}" style="width:auto">${["owner", "manager", "editor"].map((r) => `<option ${r === s.role ? "selected" : ""}>${r}</option>`).join("")}</select><button class="btn sm danger" data-rm="${i}">Remove</button>`
            : `<span class="role ${s.role}">${s.role}</span>`}</div></div>`).join("")}</div></div>
      <div class="card"><h2>Pending invite links (${invites.length})</h2><div class="list" id="invL">${invites.length ? invites.map((iv, i) => `
        <div class="row-item"><div class="row-main"><div class="row-title"><span class="role ${iv.role}">${iv.role}</span> ${esc(iv.note || iv.email || "Invite link")}</div><div class="row-sub">${iv.email ? "For " + esc(iv.email) + " · " : ""}expires ${new Date(iv.expires_at).toLocaleString()}</div></div>
          <div class="row-acts"><button class="btn sm" data-cp="${i}">Copy link</button><button class="btn sm danger" data-rv="${i}">Revoke</button></div></div>`).join("") : `<div class="empty">No open invites.</div>`}</div></div>`;

    $("#invF").role.onchange = (e) => ($("#roleInfo").textContent = ROLE_INFO[e.target.value]);
    $("#invF").onsubmit = async (e) => {
      e.preventDefault(); const f = e.target; $("#invB").disabled = true;
      try {
        const token = await q(sb.rpc("create_invite", { p_role: f.role.value, p_email: f.email.value.trim(), p_days: +f.days.value, p_note: f.note.value.trim() }));
        const url = link(token);
        const subject = encodeURIComponent("Your invite to the Sola Bistro admin panel");
        const body = encodeURIComponent(`Hi!\n\nYou've been invited to help manage the Sola Bistro & Wine Bar website as ${f.role.value}.\n\nOpen this link to create your password:\n${url}\n\nThe link expires in ${f.days.value} day(s).`);
        $("#invOut").innerHTML = `<div class="invite-box"><b>Invite link created ✓</b> Send it to the person — they'll create their own password.
          <div class="copyrow"><input readonly value="${esc(url)}" id="invUrl" /><button class="btn" id="cpy">Copy</button></div>
          <div class="toolbar" style="margin:10px 0 0"><a class="btn sm" href="mailto:${esc(f.email.value.trim())}?subject=${subject}&body=${body}">Send by email</a>
          <a class="btn sm" target="_blank" rel="noopener" href="https://wa.me/?text=${body}">Send via WhatsApp</a></div></div>`;
        $("#cpy").onclick = () => copy(url);
        toast("Invite link created"); f.reset(); $("#roleInfo").textContent = ROLE_INFO[roles[0]];
      } catch (err) { toast(nice(err), true); }
      finally { $("#invB").disabled = false; }
    };
    $("#invL").onclick = async (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.cp) copy(link(invites[b.dataset.cp].token));
      if (b.dataset.rv) { if (!(await confirmBox("Revoke this invite link? It will stop working.", "Revoke"))) return; try { await q(sb.from("invites").delete().eq("id", invites[b.dataset.rv].id)); toast("Invite revoked"); route(); } catch (err) { toast(nice(err), true); } }
    };
    $("#staffL").onchange = async (e) => {
      const s = e.target.closest("select[data-role]"); if (!s) return; const p = staff[s.dataset.role];
      try { await q(sb.from("staff").update({ role: s.value }).eq("user_id", p.user_id)); toast(`${p.full_name || p.email} is now ${s.value}`); } catch (err) { toast(nice(err), true); route(); }
    };
    $("#staffL").onclick = async (e) => {
      const b = e.target.closest("button[data-rm]"); if (!b) return; const p = staff[b.dataset.rm];
      if (!(await confirmBox(`Remove ${p.full_name || p.email} from the team? They will lose access to the admin panel.`, "Remove"))) return;
      try { await q(sb.from("staff").delete().eq("user_id", p.user_id)); toast("Removed from team"); route(); } catch (err) { toast(nice(err), true); }
    };
  };

  async function copy(text) {
    try { await navigator.clipboard.writeText(text); toast("Link copied"); }
    catch { const i = document.createElement("input"); i.value = text; document.body.appendChild(i); i.select(); document.execCommand("copy"); i.remove(); toast("Link copied"); }
  }

  /* ---------- My account ---------- */
  VIEWS.account = async (v) => {
    v.innerHTML = top("My account", `${esc(me.email)} · <span class="role ${me.role}">${me.role}</span>`) + `
      <div class="card"><h2>Your name</h2><form id="nameF" style="max-width:420px"><label class="field"><span>Name shown to the team</span><input name="n" value="${esc(me.full_name)}" /></label><button class="btn primary">Save name</button></form></div>
      <div class="card"><h2>Change password</h2><form id="pwF" style="max-width:420px">
        <label class="field"><span>New password</span><input name="p1" type="password" minlength="8" required autocomplete="new-password" /></label>
        <label class="field"><span>Repeat new password</span><input name="p2" type="password" minlength="8" required autocomplete="new-password" /></label>
        <button class="btn primary">Update password</button><p class="msg" id="pwM"></p></form></div>`;
    $("#nameF").onsubmit = async (e) => {
      e.preventDefault(); const n = e.target.n.value.trim();
      try { await q(sb.from("staff").update({ full_name: n }).eq("user_id", me.user_id)); me.full_name = n; toast("Name saved"); renderShell(); route(); } catch (err) { toast(nice(err), true); }
    };
    $("#pwF").onsubmit = async (e) => {
      e.preventDefault(); const f = e.target, m = $("#pwM");
      if (f.p1.value.length < 8) { m.className = "msg err"; m.textContent = "Use at least 8 characters."; return; }
      if (f.p1.value !== f.p2.value) { m.className = "msg err"; m.textContent = "The two passwords don't match."; return; }
      const { error } = await sb.auth.updateUser({ password: f.p1.value });
      m.className = "msg " + (error ? "err" : "ok"); m.textContent = error ? nice(error) : "Password updated ✓"; if (!error) f.reset();
    };
  };

  /* ============================ BOOT ============================ */
  async function boot() {
    if (!configured || !sb) { root.innerHTML = notConfiguredHTML(); return; }
    const { data } = await sb.auth.getSession();
    session = data.session;
    if (!session) return renderLogin();
    const { data: row, error } = await sb.from("staff").select("*").eq("user_id", session.user.id).maybeSingle();
    if (error) { authShell(`<h1>Connection problem</h1><p class="msg err">${esc(nice(error))}</p><p class="hint">Did you run <code>supabase/setup.sql</code>?</p><button class="btn block" id="out">Log out</button>`); $("#out").onclick = logout; return; }
    if (!row) return renderNoAccess();
    me = row;
    renderShell();
    route();
  }

  window.addEventListener("hashchange", route);
  if (sb) sb.auth.onAuthStateChange((ev) => { if (ev === "SIGNED_OUT" && me) { me = null; renderLogin(); } });
  boot();
})();
