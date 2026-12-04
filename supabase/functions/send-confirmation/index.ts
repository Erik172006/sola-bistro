// Sola Bistro — sends the "your reservation is confirmed" email.
// Called by the admin panel when staff press "Confirm".
// Needs two secrets (Supabase → Edge Functions → Secrets):
//   BREVO_API_KEY  – API key from your free Brevo account
//   SENDER_EMAIL   – a sender address you verified in Brevo
// Optional: SENDER_NAME

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string));

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const json = (o: unknown, status = 200) =>
    new Response(JSON.stringify(o), { status, headers: { ...cors, "Content-Type": "application/json" } });

  try {
    // Act as the logged-in staff member, so the database rules apply.
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
    });
    const { data: isStaff } = await sb.rpc("is_staff");
    if (isStaff !== true) return json({ error: "Only staff can send confirmations." }, 403);

    const { id } = await req.json();
    const { data: r } = await sb.from("reservations").select("*").eq("id", id).maybeSingle();
    if (!r) return json({ error: "Reservation not found." }, 404);
    if (!r.email) return json({ error: "This guest did not leave an email address." }, 400);
    if (r.status !== "confirmed") return json({ error: "Reservation is not confirmed yet." }, 400);

    const { data: st } = await sb.from("settings").select("data").eq("id", 1).maybeSingle();
    const S = (st?.data ?? {}) as Record<string, string>;

    const key = Deno.env.get("BREVO_API_KEY");
    const from = Deno.env.get("SENDER_EMAIL");
    if (!key || !from) return json({ error: "Email is not set up yet: add the BREVO_API_KEY and SENDER_EMAIL secrets." }, 500);

    const place = S.name || "Sola Bistro & Wine Bar";
    const when = new Date(r.res_date + "T12:00:00Z").toLocaleDateString("en-US", {
      weekday: "long", year: "numeric", month: "long", day: "numeric", timeZone: "UTC",
    });
    const guests = `${r.guests} ${r.guests === 1 ? "guest" : "guests"}`;
    const first = String(r.name).split(" ")[0];

    const html = `<div style="font-family:Arial,Helvetica,sans-serif;max-width:520px;margin:0 auto;color:#2b211d">
      <h2 style="font-family:Georgia,serif;color:#5b1a2c;margin-bottom:4px">Your table is confirmed</h2>
      <p>Hello ${esc(first)}, we're looking forward to seeing you at <b>${esc(place)}</b>.</p>
      <table style="border-collapse:collapse;margin:16px 0;font-size:15px">
        <tr><td style="padding:6px 16px 6px 0;color:#7a6a5f">Date</td><td><b>${esc(when)}</b></td></tr>
        <tr><td style="padding:6px 16px 6px 0;color:#7a6a5f">Time</td><td><b>${esc(r.res_time)}</b></td></tr>
        <tr><td style="padding:6px 16px 6px 0;color:#7a6a5f">Party</td><td><b>${esc(guests)}</b></td></tr>
        ${r.notes ? `<tr><td style="padding:6px 16px 6px 0;color:#7a6a5f">Notes</td><td>${esc(r.notes)}</td></tr>` : ""}
      </table>
      <p>${esc(S.address || "")}<br>${esc(S.phone || "")}</p>
      <p style="color:#7a6a5f;font-size:13px">Need to change or cancel? Just reply to this email or call us.</p>
    </div>`;
    const text = `Your table is confirmed\n\nHello ${first}, we're looking forward to seeing you at ${place}.\n\nDate: ${when}\nTime: ${r.res_time}\nParty: ${guests}\n${r.notes ? "Notes: " + r.notes + "\n" : ""}\n${S.address || ""}\n${S.phone || ""}\n\nNeed to change or cancel? Reply to this email or call us.`;

    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": key, "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({
        sender: { name: Deno.env.get("SENDER_NAME") || place, email: from },
        to: [{ email: r.email, name: r.name }],
        replyTo: { email: S.email || from },
        subject: `Reservation confirmed: ${when} at ${r.res_time}`,
        htmlContent: html,
        textContent: text,
      }),
    });
    if (!res.ok) return json({ error: "The email service said: " + (await res.text()).slice(0, 300) }, 502);

    await sb.from("reservations").update({ notified_at: new Date().toISOString() }).eq("id", id);
    return json({ ok: true });
  } catch (e) {
    return json({ error: String((e as Error)?.message || e) }, 500);
  }
});
