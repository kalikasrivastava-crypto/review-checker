import { adminClient } from "@/lib/supabase-server";
import { page, verify } from "@/lib/weekly-server";

const BAD = "That link isn't valid. Reply to the email and we will take you off the list.";

/** The unsubscribe link in every weekly email. Opening it shows a button, so an email scanner can't unsubscribe anyone by accident. */
export async function GET(request: Request) {
  const u = new URL(request.url);
  if (!verify(u.searchParams.get("id"), "unsubscribe", u.searchParams.get("t"))) return page("Link not valid", BAD, undefined, 400);
  return page("Unsubscribe?", "You will stop getting the weekly DineTrust summary.", { label: "Unsubscribe", url: `${u.pathname}${u.search}` });
}

export async function POST(request: Request) {
  const u = new URL(request.url);
  const id = u.searchParams.get("id");
  if (!verify(id, "unsubscribe", u.searchParams.get("t"))) return page("Link not valid", BAD, undefined, 400);
  const sb = adminClient();
  if (!sb) return page("Not available", "Please try the link again later.", undefined, 503);
  const { error } = await sb.from("weekly_subscribers").update({ unsubscribed_at: new Date().toISOString(), pending_snapshot: null }).eq("id", id);
  if (error) {
    console.error("Weekly email: unsubscribe failed:", error.message);
    return page("Something went wrong", "We couldn't do that just now. Please try the link again in a moment.", undefined, 502);
  }
  return page("You're unsubscribed", "You won't get any more weekly emails. You can ask for it again from the dashboard whenever you like.");
}
