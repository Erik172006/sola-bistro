// Builds supabase/setup.sql = schema.sql + starter content from assets/js/data.js
// Run with:  node tools/make-setup.js
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");

const window = {};
new Function("window", fs.readFileSync(path.join(root, "assets/js/data.js"), "utf8"))(window);
const D = window.SOLA_DEFAULT;

const q = (v) => (v === null || v === undefined ? "null" : "'" + String(v).replace(/'/g, "''") + "'");
const arr = (a) => "array[" + (a || []).map(q).join(",") + "]::text[]";

let s = `\n-- =====================================================================\n--  Starter content (only added when the tables are empty)\n-- =====================================================================\n`;
s += `insert into public.settings(id, data) values (1, ${q(JSON.stringify(D.settings))}::jsonb)\n  on conflict (id) do nothing;\n\n`;
s += `do $seed$\ndeclare c bigint;\nbegin\n`;

s += `  if not exists (select 1 from public.slides) then\n`;
D.slides.forEach((x) => {
  s += `    insert into public.slides(title, subtitle, image_url, cta_label, cta_link, sort, active) values (${q(x.title)}, ${q(x.subtitle)}, ${q(x.image_url)}, ${q(x.cta_label)}, ${q(x.cta_link)}, ${x.sort}, true);\n`;
});
s += `  end if;\n\n`;

s += `  if not exists (select 1 from public.menu_categories) then\n`;
D.categories.forEach((c) => {
  s += `    insert into public.menu_categories(name, description, sort) values (${q(c.name)}, ${q(c.description)}, ${c.sort}) returning id into c;\n`;
  D.items.filter((i) => i.cat === c.key).forEach((i, n) => {
    s += `    insert into public.menu_items(category_id, name, description, price, tags, sort, image_url) values (c, ${q(i.name)}, ${q(i.description)}, ${i.price ?? "null"}, ${arr(i.tags)}, ${n + 1}, ${q(i.image_url || "")});\n`;
  });
});
s += `  end if;\n\n`;

s += `  if not exists (select 1 from public.events) then\n`;
D.events.forEach((e) => {
  s += `    insert into public.events(title, event_date, event_time, description, image_url) values (${q(e.title)}, ${e.event_date ? q(e.event_date) : "null"}, ${q(e.event_time)}, ${q(e.description)}, ${q(e.image_url)});\n`;
});
s += `  end if;\n\n`;

s += `  if not exists (select 1 from public.gallery) then\n`;
D.gallery.forEach((g, n) => {
  s += `    insert into public.gallery(image_url, caption, sort) values (${q(g.image_url)}, ${q(g.caption)}, ${n + 1});\n`;
});
s += `  end if;\nend $seed$;\n`;

const schema = fs.readFileSync(path.join(root, "supabase/schema.sql"), "utf8");
fs.writeFileSync(path.join(root, "supabase/setup.sql"), schema + s);
console.log("Wrote supabase/setup.sql");
