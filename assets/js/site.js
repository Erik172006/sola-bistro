/* Sola Bistro — public website logic */
(() => {
  const CFG = window.SOLA_CONFIG || {};
  const LIVE = !!(CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY);
  const API = LIVE ? CFG.SUPABASE_URL.replace(/\/$/, "") + "/rest/v1/" : "";
  const HEAD = LIVE ? { apikey: CFG.SUPABASE_ANON_KEY } : {};
  if (LIVE && /^eyJ/.test(CFG.SUPABASE_ANON_KEY)) HEAD.Authorization = "Bearer " + CFG.SUPABASE_ANON_KEY;

  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = (p) => (p === null || p === undefined || p === "" ? "" : "$" + (Number(p) % 1 ? Number(p).toFixed(2) : Number(p)));
  const lines = (s) => String(s || "").split("\n").map((x) => x.trim()).filter(Boolean);
  const safeUrl = (u) => (/^(https?:|mailto:|tel:|#|\/|\.\/|assets\/)/i.test(String(u || "").trim()) ? String(u).trim() : "#");

  async function get(path) {
    const r = await fetch(API + path, { headers: HEAD });
    if (!r.ok) throw new Error(await r.text());
    return r.json();
  }

  function defaults() {
    const D = window.SOLA_DEFAULT;
    const cats = D.categories.map((c, i) => ({ id: i + 1, ...c }));
    const items = D.items.map((it, i) => ({ id: i + 1, category_id: cats.find((c) => c.key === it.cat).id, available: true, image_url: "", tags: [], ...it }));
    return { settings: D.settings, slides: D.slides, cats, items, events: D.events, gallery: D.gallery };
  }

  async function load() {
    const D = window.SOLA_DEFAULT;
    if (!LIVE) return defaults();
    try {
      const [st, slides, cats, items, events, gallery] = await Promise.all([
        get("settings?id=eq.1&select=data"),
        get("slides?active=eq.true&order=sort.asc,id.asc"),
        get("menu_categories?active=eq.true&order=sort.asc,id.asc"),
        get("menu_items?order=sort.asc,id.asc"),
        get("events?active=eq.true&order=event_date.asc.nullslast,id.asc"),
        get("gallery?order=sort.asc,id.asc"),
      ]);
      return { settings: { ...D.settings, ...(st[0]?.data || {}) }, slides, cats, items, events, gallery };
    } catch (e) {
      console.warn("Could not load from Supabase, showing default content.", e);
      return defaults();
    }
  }

  /* ---------------- Settings / text ---------------- */
  function renderSettings(S) {
    document.title = `${S.name} — St. Pete Beach, FL`;
    if (S.announcement_active && S.announcement && sessionStorageGet("annClosed") !== S.announcement) {
      $("#announce").hidden = false;
      $("#announceText").textContent = S.announcement;
      $("#nav").classList.add("has-announce");
      const setH = () => document.documentElement.style.setProperty("--announce-h", $("#announce").offsetHeight + "px");
      setH(); addEventListener("resize", setH);
      $("#announceClose").onclick = () => {
        $("#announce").hidden = true; $("#nav").classList.remove("has-announce");
        sessionStorageSet("annClosed", S.announcement);
      };
    }
    $("#aboutTitle").textContent = S.about_title;
    $("#aboutText").innerHTML = String(S.about_text || "").split(/\n\s*\n/).map((p) => `<p>${esc(p)}</p>`).join("");
    $("#features").innerHTML = lines(S.features).map((f) => `<li>${esc(f)}</li>`).join("");
    $("#stats").innerHTML = [
      S.google_rating && `<div class="stat"><strong>${esc(S.google_rating)}★</strong><span>${esc(S.google_reviews)} Google reviews</span></div>`,
      S.facebook_rating && `<div class="stat"><strong>${esc(S.facebook_rating)}★</strong><span>${esc(S.facebook_reviews)} Facebook votes</span></div>`,
      `<div class="stat"><strong>5–10</strong><span>Dinner, Mon – Sat</span></div>`,
    ].filter(Boolean).join("");
    $("#seal").innerHTML = S.google_rating ? `<span>Google</span><strong>${esc(S.google_rating)}</strong><span>★★★★★</span>` : `<strong>✦</strong>`;

    const tel = "tel:" + String(S.phone).replace(/[^\d+]/g, "");
    $("#phoneBig").textContent = S.phone; $("#phoneBig").href = tel;
    $("#phone").textContent = S.phone; $("#phone").href = tel;
    $("#email").textContent = S.email; $("#email").href = "mailto:" + S.email;
    $("#addr").textContent = S.address; $("#addr").href = safeUrl(S.maps_link || "https://maps.google.com/?q=" + encodeURIComponent(S.address));
    $("#hours").textContent = S.hours; $("#hoursMini").textContent = S.hours;
    $("#price").textContent = S.price_range;
    $("#resNote").textContent = S.reservation_note;
    $("#footAddr").innerHTML = `${esc(S.address)}<br>${esc(S.phone)}`;
    $("#map").src = "https://maps.google.com/maps?q=" + encodeURIComponent(S.name + ", " + S.address) + "&z=15&output=embed";
    $("#menuNotes").innerHTML = lines(S.menu_notes).map((n) => `<li>${esc(n)}</li>`).join("");

    const socials = [["Facebook", S.facebook_url], ["TripAdvisor", S.tripadvisor_url], ["Instagram", S.instagram_url]].filter((x) => x[1]);
    $("#socials").innerHTML = socials.map(([n, u]) => `<a class="social" href="${esc(safeUrl(u))}" target="_blank" rel="noopener">${n} ↗</a>`).join("");
    $("#footSocials").innerHTML = $("#socials").innerHTML;

    const words = ["Bistro", "Wine Bar", "Live Music", "Patio Dining", "House-made Burrata", "Cheese & Charcuterie", "St. Pete Beach"];
    const one = words.map((w) => `<span>${esc(w)}</span>`).join("");
    $("#marquee").innerHTML = one + one;

    $("#ratingCards").innerHTML = [
      S.google_rating && `<a class="rc" href="https://www.google.com/search?q=${encodeURIComponent(S.name + " St Pete Beach reviews")}" target="_blank" rel="noopener"><div class="rc-score">${esc(S.google_rating)}</div><div class="rc-stars">★★★★★</div><div class="rc-src">Google</div><div class="rc-count">${esc(S.google_reviews)} reviews</div></a>`,
      S.facebook_rating && `<a class="rc" href="${esc(safeUrl(S.facebook_url))}" target="_blank" rel="noopener"><div class="rc-score">${esc(S.facebook_rating)}</div><div class="rc-stars">★★★★★</div><div class="rc-src">Facebook</div><div class="rc-count">${esc(S.facebook_reviews)} votes</div></a>`,
      S.award && `<a class="rc" href="${esc(safeUrl(S.tripadvisor_url))}" target="_blank" rel="noopener"><div class="rc-award">${esc(S.award)}</div><div class="rc-stars">✦ ✦ ✦</div><div class="rc-src">TripAdvisor</div><div class="rc-count">Read reviews</div></a>`,
    ].filter(Boolean).join("");
    $("#heroBadges").innerHTML = S.google_rating ? `<span class="chip"><b>★ ${esc(S.google_rating)}</b> ${esc(S.google_reviews)} Google reviews</span><span class="chip">${esc(lines(S.hours)[0] || "")}</span>` : "";

    // At a glance
    const hl = lines(S.hours);
    $("#glanceGrid").innerHTML = [
      ["Hours", hl.map((h) => esc(h)).join("<br>"), "#visit", "See all details"],
      ["Find us", esc(S.address), safeUrl(S.maps_link || "https://maps.google.com/?q=" + encodeURIComponent(S.address)), "Get directions"],
      ["Reservations", `Call <b>${esc(S.phone)}</b> or request a table online.`, "#reserve", "Request a table"],
      ["Good to know", lines(S.features).map((f) => esc(f)).join(" · ") + (S.price_range ? `<br>${esc(S.price_range)}` : ""), "#faq", "Read the FAQ"],
    ].map(([t, b, href, cta]) => `<a class="gl-card" href="${esc(href)}"${/^https?:/.test(href) ? ' target="_blank" rel="noopener"' : ""}><h3>${t}</h3><p>${b}</p><span>${cta} →</span></a>`).join("");

    // Experience
    $("#expGrid").innerHTML = [
      ["01", "Made in house", "House-made burrata, cured pancetta and a pâté of the week — we make what we can ourselves."],
      ["02", "A wine bar at heart", "A wine list chosen to make every plate better. Ask your server for a pairing."],
      ["03", "Four kitchens, one table", "French, Italian, Greek and Armenian classics, from moules marinières to pork khorovats."],
      ["04", "Patio, music & family", "Outdoor seating, live music, high chairs and a children's menu. Date night or the whole family."],
    ].map(([n, t, b]) => `<article class="exp-card"><span>${n}</span><h3>${esc(t)}</h3><p>${esc(b)}</p></article>`).join("");

    // FAQ
    const feat = (S.features || "") + " " + (S.menu_notes || "");
    const perks = [/outdoor|patio/i.test(feat) && "outdoor seating", /music/i.test(feat) && "live music"].filter(Boolean);
    const faq = [
      ["Do I need a reservation?", "Reservations are recommended. " + (S.reservation_note || "Call us or send a request online.")],
      ["What are your hours?", hl.join(" · ")],
      /child|kid|high chair/i.test(feat) && ["Do you have a children's menu?", "Yes. High chairs and a children's menu are available."],
      ["Do you have vegetarian or vegan options?", "Look for the vegetarian and vegan labels on the menu, and ask your server about changes."],
      perks.length && [`Do you have ${perks.join(" and ")}?`, `Yes, we have ${perks.join(" and ")}. See the Events section or call us for details.`],
      ["Are there any extra charges for groups?", lines(S.menu_notes).filter((n) => !/children/i.test(n)).join(" ") || "Please call us for large parties."],
      S.phone && ["Can you host a private party?", "Yes. We host birthdays, rehearsal dinners and group dinners. Call " + S.phone + " to plan your menu."],
    ].filter((x) => x && x[1]);
    $("#faqList").innerHTML = faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("");
  }

  /* ---------------- Hero slider ---------------- */
  function renderSlider(slides) {
    const box = $("#slides"), dots = $("#dots"), hero = $(".hero");
    if (!slides.length) slides = window.SOLA_DEFAULT.slides;
    box.innerHTML = slides.map((s, i) => `
      <div class="slide${i === 0 ? " active" : ""}" role="group" aria-roledescription="slide" aria-label="${i + 1} of ${slides.length}">
        <div class="slide-img" data-bg="${esc(s.image_url)}"></div>
        <div class="slide-copy"><div class="wrap">
          <p class="slide-kicker">Sola · St. Pete Beach</p>
          <h1 class="slide-title">${esc(s.title)}</h1>
          ${s.subtitle ? `<p class="slide-sub">${esc(s.subtitle)}</p>` : ""}
          <div class="slide-ctas">
            ${s.cta_label ? `<a class="btn btn-gold" href="${esc(safeUrl(s.cta_link))}">${esc(s.cta_label)}</a>` : ""}
            <a class="btn btn-ghost" href="#menu">View menu</a>
          </div>
        </div></div>
      </div>`).join("");
    // only the first slide is an <h1>; the rest become <h2> for good SEO
    box.querySelectorAll(".slide-title").forEach((h, i) => { if (i) h.outerHTML = h.outerHTML.replace(/^<h1/, "<h2").replace(/h1>$/, "h2>"); });
    const els = [...box.children];
    const loadBg = (el) => { const d = el.querySelector(".slide-img"); if (d.dataset.bg && !d.style.backgroundImage.includes("url")) { const img = new Image(); img.onload = () => (d.style.backgroundImage = `url("${d.dataset.bg}")`); img.src = d.dataset.bg; } };
    dots.innerHTML = els.map((_, i) => `<button class="dot${i === 0 ? " active" : ""}" role="tab" aria-label="Go to slide ${i + 1}"></button>`).join("");
    const dEls = [...dots.children];
    const DUR = 6500; dots.style.setProperty("--dur", DUR + "ms");
    let cur = 0, timer = null, paused = false;

    function go(n) {
      els[cur].classList.remove("active"); dEls[cur].classList.remove("active");
      cur = (n + els.length) % els.length;
      els[cur].classList.add("active");
      dEls.forEach((d, i) => d.classList.toggle("done", i < cur));
      void dEls[cur].offsetWidth; dEls[cur].classList.add("active");
      loadBg(els[cur]); loadBg(els[(cur + 1) % els.length]);
      restart();
    }
    function restart() { clearTimeout(timer); if (!paused && els.length > 1) timer = setTimeout(() => go(cur + 1), DUR); }
    loadBg(els[0]); if (els[1]) loadBg(els[1]);
    $("#prev").onclick = () => go(cur - 1);
    $("#next").onclick = () => go(cur + 1);
    dEls.forEach((d, i) => (d.onclick = () => go(i)));
    if (els.length < 2) $(".hero-controls").style.display = "none";
    hero.addEventListener("mouseenter", () => { paused = true; hero.classList.add("paused"); clearTimeout(timer); });
    hero.addEventListener("mouseleave", () => { paused = false; hero.classList.remove("paused"); go(cur); });
    document.addEventListener("visibilitychange", () => (document.hidden ? clearTimeout(timer) : restart()));
    document.addEventListener("keydown", (e) => {
      if (!$("#lightbox").hidden) return;
      const r = hero.getBoundingClientRect(); if (r.bottom < 100) return;
      if (e.key === "ArrowLeft") go(cur - 1); if (e.key === "ArrowRight") go(cur + 1);
    });
    let x0 = null;
    hero.addEventListener("touchstart", (e) => (x0 = e.touches[0].clientX), { passive: true });
    hero.addEventListener("touchend", (e) => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 45) go(cur + (dx < 0 ? 1 : -1)); x0 = null; });
    restart();
    return slides;
  }

  /* ---------------- Menu ---------------- */
  function renderMenu(cats, items) {
    const tabs = $("#tabs"), body = $("#menuBody"), search = $("#menuSearch");
    let active = "all";
    const visibleCats = cats.filter((c) => items.some((i) => i.category_id === c.id));
    tabs.innerHTML = [`<button class="tab active" data-c="all" role="tab">All</button>`]
      .concat(visibleCats.map((c) => `<button class="tab" data-c="${c.id}" role="tab">${esc(c.name)}</button>`)).join("");
    const item = (i) => `
      <article class="mi${i.image_url ? "" : " no-img"}${i.available === false ? " sold" : ""}">
        ${i.image_url ? `<img class="mi-img" src="${esc(i.image_url)}" alt="${esc(i.name)}" loading="lazy" onerror="this.parentNode.classList.add('no-img');this.remove()">` : ""}
        <div>
          <div class="mi-top"><span class="mi-name">${esc(i.name)}</span><span class="mi-dots"></span><span class="mi-price">${i.available === false ? "Sold out" : money(i.price)}</span></div>
          ${i.description ? `<p class="mi-desc">${esc(i.description)}</p>` : ""}
          ${(i.tags || []).length ? `<div class="tags">${i.tags.map((t) => `<span class="tag ${esc(String(t).toLowerCase().replace(/\s+/g, "-"))}">${esc(t)}</span>`).join("")}</div>` : ""}
        </div>
      </article>`;
    function draw() {
      const q = search.value.trim().toLowerCase();
      const html = visibleCats.filter((c) => active === "all" || String(c.id) === active).map((c) => {
        const list = items.filter((i) => i.category_id === c.id && (!q || (i.name + " " + i.description + " " + (i.tags || []).join(" ")).toLowerCase().includes(q)));
        if (!list.length) return "";
        return `<div class="menu-cat"><div class="menu-cat-head"><h3>${esc(c.name)}</h3>${c.description ? `<p>${esc(c.description)}</p>` : ""}</div><div class="menu-items">${list.map(item).join("")}</div></div>`;
      }).join("");
      body.innerHTML = html || `<p class="empty">Nothing matches “${esc(q)}”. Try another word.</p>`;
    }
    tabs.addEventListener("click", (e) => {
      const b = e.target.closest(".tab"); if (!b) return;
      tabs.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t === b));
      active = b.dataset.c; draw();
      b.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
      const top = $("#menu").getBoundingClientRect().top + scrollY - 70;
      if (scrollY > top + 200) scrollTo({ top, behavior: "smooth" });
    });
    search.addEventListener("input", draw);
    draw();

    // Chef's favorites
    let fav = items.filter((i) => (i.tags || []).some((t) => /signature|chef|house/i.test(t)) && i.available !== false);
    if (fav.length < 3) fav = fav.concat(items.filter((i) => i.price >= 20 && !fav.includes(i))).slice(0, 6);
    $("#sigRail").innerHTML = fav.slice(0, 8).map((i, n) => i.image_url
      ? `<article class="sig-card has-img"><img src="${esc(i.image_url)}" alt="${esc(i.name)}" loading="lazy"><div class="sig-body"><h3>${esc(i.name)}</h3><p>${esc(i.description)}</p><span class="mi-price">${money(i.price)}</span></div></article>`
      : `<article class="sig-card"><span class="sig-num">${String(n + 1).padStart(2, "0")}</span><h3>${esc(i.name)}</h3><p>${esc(i.description)}</p><span class="mi-price">${money(i.price)}</span></article>`).join("");
    if (!fav.length) $("#signatures").hidden = true;
  }

  /* ---------------- Events ---------------- */
  function renderEvents(events) {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const list = events.filter((e) => !e.event_date || new Date(e.event_date + "T00:00") >= today);
    if (!list.length) { $("#eventsList").innerHTML = `<p class="empty">New events coming soon — follow us on Facebook.</p>`; return; }
    $("#eventsList").innerHTML = list.map((e) => {
      const d = e.event_date ? new Date(e.event_date + "T00:00") : null;
      const badge = d ? `<div class="event-date"><strong>${d.getDate()}</strong><span>${d.toLocaleString("en-US", { month: "short" })}</span></div>` : "";
      const meta = [d ? d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }) : "", e.event_time].filter(Boolean).join(" · ");
      return `<article class="event reveal">
        <div class="event-img">${e.image_url ? `<img src="${esc(e.image_url)}" alt="" loading="lazy" onerror="this.remove()">` : ""}${badge}</div>
        <div class="event-body">${meta ? `<p class="event-meta">${esc(meta)}</p>` : ""}<h3>${esc(e.title)}</h3><p>${esc(e.description)}</p></div>
      </article>`;
    }).join("");
  }

  /* ---------------- Gallery + lightbox ---------------- */
  function renderGallery(g) {
    if (!g.length) { $("#gallery").hidden = true; return; }
    $("#galleryGrid").innerHTML = g.map((p, i) => `<button class="g-item" data-i="${i}" aria-label="Open photo: ${esc(p.caption || "photo")}"><img src="${esc(p.image_url)}" alt="${esc(p.caption)}" loading="lazy" onerror="this.style.opacity=0">${p.caption ? `<figcaption>${esc(p.caption)}</figcaption>` : ""}</button>`).join("");
    const lb = $("#lightbox"); let i = 0;
    const show = (n) => { i = (n + g.length) % g.length; $("#lbImg").src = g[i].image_url; $("#lbImg").alt = g[i].caption || ""; $("#lbCap").textContent = g[i].caption || ""; };
    $("#galleryGrid").addEventListener("click", (e) => { const b = e.target.closest(".g-item"); if (!b) return; show(+b.dataset.i); lb.hidden = false; document.body.style.overflow = "hidden"; $("#lbClose").focus(); });
    const close = () => { lb.hidden = true; document.body.style.overflow = ""; };
    $("#lbClose").onclick = close; $("#lbPrev").onclick = () => show(i - 1); $("#lbNext").onclick = () => show(i + 1);
    lb.addEventListener("click", (e) => { if (e.target === lb) close(); });
    document.addEventListener("keydown", (e) => { if (lb.hidden) return; if (e.key === "Escape") close(); if (e.key === "ArrowLeft") show(i - 1); if (e.key === "ArrowRight") show(i + 1); });
  }

  function renderImages(slides, gallery) {
    const pics = gallery.map((g) => g.image_url).concat(slides.map((s) => s.image_url)).filter(Boolean);
    const set = (el, src) => { if (!src) return; el.src = src; el.onerror = () => (el.style.opacity = 0); };
    set($("#aboutImg1"), pics[3] || pics[0]); set($("#aboutImg2"), pics[1] || pics[0]);
    const band = slides[1]?.image_url || pics[1];
    if (band) { const im = new Image(); im.onload = () => ($("#bandBg").style.backgroundImage = `url("${band}")`); im.src = band; }
  }

  /* ---------------- Forms ---------------- */
  const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  // Which weekdays does the "hours" text say are closed? e.g. "Sunday: Closed", "Mon – Tue: Closed"
  function closedDays(hours) {
    const set = new Set(), idx = (w) => DAY_NAMES.findIndex((d) => d.slice(0, 3).toLowerCase() === String(w).slice(0, 3).toLowerCase());
    lines(hours).forEach((l) => {
      const m = l.match(/^([A-Za-z]+)\s*(?:[–—-]|to)?\s*([A-Za-z]+)?\s*:\s*(.*)$/);
      if (!m || !/closed/i.test(m[3])) return;
      const a = idx(m[1]), b = m[2] ? idx(m[2]) : a;
      if (a < 0 || b < 0) return;
      for (let d = a; ; d = (d + 1) % 7) { set.add(d); if (d === b) break; }
    });
    return set;
  }

  function setupForms(S) {
    const f = $("#resForm"), msg = $("#resMsg"), closed = closedDays(S.hours);
    const date = f.res_date; const t = new Date(); const iso = (d) => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
    date.min = iso(t); date.value = iso(t);
    const times = []; for (let h = 17; h <= 21; h++) for (const m of ["00", "30"]) { if (h === 21 && m === "30") continue; const hh = h > 12 ? h - 12 : h; times.push(`${hh}:${m} PM`); }
    $("#resTime").innerHTML = times.map((x) => `<option${x === "7:00 PM" ? " selected" : ""}>${x}</option>`).join("");
    $("#resGuests").innerHTML = Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}"${i === 1 ? " selected" : ""}>${i + 1}</option>`).join("");

    f.addEventListener("submit", async (e) => {
      e.preventDefault(); msg.className = "form-msg"; msg.textContent = "";
      let bad = false;
      [f.name, f.phone, f.res_date].forEach((el) => { const v = el.value.trim(); const ok = v && (el !== f.phone || v.replace(/\D/g, "").length >= 7); el.classList.toggle("invalid", !ok); if (!ok) bad = true; });
      if (!/^\S+@\S+\.\S+$/.test(f.email.value.trim())) { f.email.classList.add("invalid"); bad = true; } else f.email.classList.remove("invalid");
      const dow = new Date(f.res_date.value + "T00:00").getDay();
      if (closed.has(dow)) { msg.className = "form-msg err"; msg.textContent = `We're closed on ${DAY_NAMES[dow]}s — please choose another day.`; return; }
      if (bad) { msg.className = "form-msg err"; msg.textContent = "Please fill in your name, a valid phone number, your email and a date."; return; }
      const data = { name: f.name.value.trim(), phone: f.phone.value.trim(), email: f.email.value.trim(), res_date: f.res_date.value, res_time: f.res_time.value, guests: +f.guests.value, notes: f.notes.value.trim() };
      if (!LIVE) {
        const body = `Reservation request%0A%0AName: ${data.name}%0APhone: ${data.phone}%0ADate: ${data.res_date} at ${data.res_time}%0AGuests: ${data.guests}%0ANotes: ${data.notes}`;
        location.href = `mailto:${S.email}?subject=${encodeURIComponent("Reservation request — " + data.name)}&body=${body.replace(/ /g, "%20")}`;
        msg.className = "form-msg ok"; msg.textContent = "Your email app should open now — or call us to book."; return;
      }
      const btn = $("#resBtn"); btn.disabled = true; btn.textContent = "Sending…";
      try {
        const r = await fetch(API + "reservations", { method: "POST", headers: { ...HEAD, "Content-Type": "application/json", Prefer: "return=minimal" }, body: JSON.stringify(data) });
        if (!r.ok) throw new Error(await r.text());
        f.reset(); date.value = iso(t); $("#resTime").value = "7:00 PM"; $("#resGuests").value = "2";
        msg.className = "form-msg ok"; msg.textContent = `Thank you, ${data.name.split(" ")[0]}! We received your request and will confirm shortly.`;
      } catch (err) {
        console.error(err); msg.className = "form-msg err"; msg.textContent = `Sorry, something went wrong. Please call us at ${S.phone}.`;
      } finally { btn.disabled = false; btn.textContent = "Request reservation"; }
    });

    const nf = $("#newsForm"), nm = $("#newsMsg");
    nf.addEventListener("submit", async (e) => {
      e.preventDefault(); const email = nf.email.value.trim().toLowerCase();
      if (!/^\S+@\S+\.\S+$/.test(email)) { nm.className = "form-msg err"; nm.textContent = "Please enter a valid email."; return; }
      if (!LIVE) { nm.className = "form-msg ok"; nm.textContent = "Thanks! (Demo mode — connect Supabase to save subscribers.)"; nf.reset(); return; }
      try {
        const r = await fetch(API + "subscribers", { method: "POST", headers: { ...HEAD, "Content-Type": "application/json", Prefer: "return=minimal" }, body: JSON.stringify({ email }) });
        if (!r.ok && r.status !== 409) throw new Error(await r.text());
        nm.className = "form-msg ok"; nm.textContent = "You're on the list — see you soon!"; nf.reset();
      } catch (err) { console.error(err); nm.className = "form-msg err"; nm.textContent = "Couldn't subscribe right now. Please try again."; }
    });
  }

  /* ---------------- Chrome: nav, reveal, parallax ---------------- */
  function setupChrome() {
    const nav = $("#nav"), burger = $("#burger");
    const onScroll = () => {
      nav.classList.toggle("solid", scrollY > 60);
      const band = $("#bandBg"), r = band.parentElement.getBoundingClientRect();
      if (r.bottom > 0 && r.top < innerHeight) band.style.transform = `translateY(${(r.top - innerHeight / 2) * -0.12}px)`;
    };
    addEventListener("scroll", onScroll, { passive: true }); onScroll();
    matchMedia("(min-width: 861px)").addEventListener("change", (e) => { if (e.matches) { nav.classList.remove("open"); burger.setAttribute("aria-expanded", false); document.body.style.overflow = ""; } });
    burger.onclick = () => { const o = nav.classList.toggle("open"); burger.setAttribute("aria-expanded", o); document.body.style.overflow = o ? "hidden" : ""; };
    $("#navLinks").addEventListener("click", (e) => { if (e.target.closest("a")) { nav.classList.remove("open"); burger.setAttribute("aria-expanded", false); document.body.style.overflow = ""; } });
    $("#year").textContent = new Date().getFullYear();
    const io = new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } }), { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    const watch = () => document.querySelectorAll(".reveal:not(.in)").forEach((el) => io.observe(el));
    watch(); return watch;
  }

  function sessionStorageGet(k) { try { return sessionStorage.getItem(k); } catch { return null; } }
  function sessionStorageSet(k, v) { try { sessionStorage.setItem(k, v); } catch {} }

  /* ---------------- Boot ---------------- */
  (async () => {
    const watch = setupChrome();
    const d = await load();
    renderSettings(d.settings);
    const slides = renderSlider(d.slides);
    renderMenu(d.cats, d.items);
    renderEvents(d.events);
    renderGallery(d.gallery);
    renderImages(slides, d.gallery);
    setupForms(d.settings);
    watch();
  })();
})();
