import { adminClient } from "@/lib/supabase-server";
import { parseSnapshot } from "@/lib/weekly";
import { page, verify } from "@/lib/weekly-server";

const BAD = "That link isn't valid any more. Ask for the weekly email again from the DineTrust dashboard.";

/** The link in the confirmation email. Opening it only shows a button: email scanners open links, and must not sign anyone up. */
export async function GET(request: Request) {
  const u = new URL(request.url);
  if (!verify(u.searchParams.get("id"), "confirm", u.searchParams.get("t"))) return page("Link not valid", BAD, undefined, 400);
  return page("Start your weekly summary?", "Once you confirm, DineTrust will email you a short summary every Monday. You can unsubscribe from any email.", {
    label: "Yes, send me the weekly email",
    url: `${u.pathname}${u.search}`,
  });
}

export async function POST(request: Request) {
  const u = new URL(request.url);
  const id = u.searchParams.get("id");
  if (!verify(id, "confirm", u.searchParams.get("t"))) return page("Link not valid", BAD, undefined, 400);
  const sb = adminClient();
  if (!sb) return page("Not available", "The weekly email isn't available right now. Please try the link again later.", undefined, 503);
  try {
    const { data, error } = await sb.from("weekly_subscribers").select("pending_snapshot,snapshot").eq("id", id).maybeSingle();
    if (error) throw error;
    if (!data) return page("Link not valid", BAD, undefined, 400);
    // The summary that was asked for with this link becomes the one that is sent.
    const pending = data.pending_snapshot as { savedOn?: string } | null;
    const fresh = pending && typeof pending.savedOn === "string" ? parseSnapshot(pending, pending.savedOn) : null;
    const update: Record<string, unknown> = { confirmed_at: new Date().toISOString(), unsubscribed_at: null, pending_snapshot: null };
    if (fresh) update.snapshot = { ...fresh };
    const { error: writeError } = await sb.from("weekly_subscribers").update(update).eq("id", id);
    if (writeError) throw writeError;
    return page("You're signed up", "You'll get a short DineTrust summary every Monday. Every email has an unsubscribe link.");
  } catch (err) {
    console.error("Weekly email: confirm failed:", err instanceof Error ? err.message : err);
    return page("Something went wrong", "We couldn't confirm that just now. Please try the link again in a moment.", undefined, 502);
  }
}
