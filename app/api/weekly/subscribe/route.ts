import { adminClient } from "@/lib/supabase-server";
import { CONFIRM_COOLDOWN_MINUTES, cleanEmail, confirmMail, parseSnapshot } from "@/lib/weekly";
import { mailer, siteUrl, sign, weeklySecret } from "@/lib/weekly-server";

export const maxDuration = 30;

// A visitor address can ask for a few confirmation emails an hour. Counted per server instance, so a safety net rather than a hard limit.
const hits = new Map<string, number[]>();
const LIMIT = 5;

const reply = (body: Record<string, unknown>, status = 200) => Response.json(body, { status });
// The same answer whether or not the address is already known, so the form can't be used to find out who has signed up.
const SENT = { ok: true, message: "Check your inbox for a confirmation link. The weekly email starts once you follow it." };

/**
 * Asks for the weekly summary. 1) Check the address and the counts. 2) Keep the counts as a "pending" summary. 3) Email a confirmation
 * link. Nothing weekly is sent until the link is followed. The email's text is built on the server from fixed wording, never from the form.
 */
export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return reply({ ok: false, error: "That didn't look right. Please try again." }, 400);
  }
  // A hidden field real visitors never fill in. Bots do. Pretend it worked.
  if (typeof body.website === "string" && body.website.trim() !== "") return reply(SENT);

  const email = cleanEmail(body.email);
  if (!email) return reply({ ok: false, error: "Please enter a valid email address." }, 400);
  const today = new Date().toISOString().slice(0, 10);
  const snapshot = parseSnapshot(body.snapshot, today);
  if (!snapshot) return reply({ ok: false, error: "Load your own reviews first, then ask for the weekly summary." }, 400);

  const sb = adminClient();
  const send = mailer();
  if (!sb || !send || !weeklySecret()) return reply({ ok: false, error: "The weekly email isn't available right now. Please try again later." }, 503);

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 3_600_000);
  if (recent.length >= LIMIT) return reply({ ok: false, error: "Too many requests from this connection. Please try again in an hour." }, 429);
  hits.set(ip, [...recent, now]);

  try {
    const { data: existing, error: readError } = await sb.from("weekly_subscribers").select("id,confirmation_sent_at").eq("email", email).maybeSingle();
    if (readError) throw readError;
    if (existing?.confirmation_sent_at && now - Date.parse(existing.confirmation_sent_at) < CONFIRM_COOLDOWN_MINUTES * 60_000) return reply(SENT);

    // Keep the summary as "pending" first. "Confirmation sent" is only stamped after the email really went out, so a failed
    // send never blocks the person from trying again.
    const saved = existing
      ? await sb.from("weekly_subscribers").update({ pending_snapshot: snapshot }).eq("id", existing.id).select("id").single()
      : await sb.from("weekly_subscribers").insert({ email, pending_snapshot: snapshot }).select("id").single();
    if (saved.error || !saved.data) throw saved.error ?? new Error("no row");

    const id = saved.data.id as string;
    const site = siteUrl(request);
    await send(confirmMail({ to: email, snapshot, confirmUrl: `${site}/api/weekly/confirm?id=${id}&t=${sign(id, "confirm")}`, siteUrl: site }));
    const { error: stampError } = await sb.from("weekly_subscribers").update({ confirmation_sent_at: new Date(now).toISOString() }).eq("id", id);
    if (stampError) console.error("Weekly email: couldn't record the confirmation time:", stampError.message);
    return reply(SENT);
  } catch (err) {
    console.error("Weekly email: sign-up failed:", err instanceof Error ? err.message : err);
    return reply({ ok: false, error: "We couldn't set that up. Please try again in a moment." }, 502);
  }
}
