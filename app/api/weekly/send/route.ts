import { timingSafeEqual } from "node:crypto";
import { adminClient } from "@/lib/supabase-server";
import { MIN_DAYS_BETWEEN, parseSnapshot, weeklyMail } from "@/lib/weekly";
import { mailer, siteUrl, sign, weeklySecret } from "@/lib/weekly-server";

export const maxDuration = 60;
/** Most emails in one run, so a run always finishes inside its time limit. The rest go out on the next run. */
const BATCH = 100;

function authorised(request: Request): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return false;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const want = Buffer.from(`Bearer ${secret}`);
  return given.length === want.length && timingSafeEqual(given, want);
}

/**
 * The weekly run, called by the schedule in vercel.json (Vercel sends the CRON_SECRET as a bearer token).
 * Sends to confirmed, not-unsubscribed addresses that haven't had an email in the last few days.
 */
export async function GET(request: Request) {
  if (!authorised(request)) return Response.json({ ok: false }, { status: 401 });
  const sb = adminClient();
  const send = mailer();
  if (!sb || !send || !weeklySecret()) return Response.json({ ok: false, error: "not configured" }, { status: 503 });

  const cutoff = new Date(Date.now() - MIN_DAYS_BETWEEN * 86_400_000).toISOString();
  const { data, error } = await sb
    .from("weekly_subscribers")
    .select("id,email,snapshot")
    .not("confirmed_at", "is", null)
    .is("unsubscribed_at", null)
    .not("snapshot", "is", null)
    .or(`last_sent_at.is.null,last_sent_at.lt.${cutoff}`)
    .order("last_sent_at", { ascending: true, nullsFirst: true })
    .limit(BATCH);
  if (error) {
    console.error("Weekly email: couldn't read subscribers:", error.message);
    return Response.json({ ok: false }, { status: 502 });
  }

  const site = siteUrl(request);
  let sent = 0;
  let failed = 0;
  for (const row of data ?? []) {
    const stored = row.snapshot as { savedOn?: string } | null;
    const snapshot = stored && typeof stored.savedOn === "string" && /^\d{4}-\d{2}-\d{2}$/.test(stored.savedOn) ? parseSnapshot(stored, stored.savedOn) : null;
    if (!snapshot) continue;
    try {
      await send(weeklyMail({ to: row.email, snapshot, siteUrl: site, unsubscribeUrl: `${site}/api/weekly/unsubscribe?id=${row.id}&t=${sign(row.id, "unsubscribe")}` }));
      await sb.from("weekly_subscribers").update({ last_sent_at: new Date().toISOString() }).eq("id", row.id);
      sent++;
    } catch (err) {
      failed++;
      console.error("Weekly email: send failed:", err instanceof Error ? err.message : err);
    }
  }
  return Response.json({ ok: true, sent, failed });
}
