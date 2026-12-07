import { aiErrorMessage, AiError, askAI } from "@/lib/ai";
import { chatSystem, chatUser, cleanHistory, type PublicFacts } from "@/lib/chat";
import { sanitizeSettings } from "@/lib/settings";
import { adminClient } from "@/lib/supabase-server";

// Best-effort limit per visitor. It resets when the server restarts, which is fine for a demo.
const WINDOW_MS = 10 * 60 * 1000;
const LIMIT = 20;
const hits = new Map<string, number[]>();

function tooMany(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > LIMIT;
}

/** Only what a guest could be told anyway: name, contact details and opening hours. */
async function publicFacts(slug: string): Promise<PublicFacts | null> {
  const sb = adminClient();
  if (!sb || !/^[a-z0-9-]{1,80}$/.test(slug)) return null;
  const { data } = await sb.from("restaurants").select("name,phone,email,settings").eq("slug", slug).eq("is_template", false).maybeSingle();
  if (!data) return null;
  return { name: String(data.name), phone: String(data.phone ?? ""), email: String(data.email ?? ""), settings: sanitizeSettings(data.settings) };
}

export const maxDuration = 40;

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (tooMany(ip)) return Response.json({ ok: false, error: "Too many messages. Please wait a few minutes." }, { status: 429 });

  let body: Record<string, unknown> = {};
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "Couldn't read that message." }, { status: 400 });
  }
  const history = cleanHistory(body.messages);
  if (!history.length) return Response.json({ ok: false, error: "Type a question first." }, { status: 400 });

  const slug = typeof body.slug === "string" ? body.slug : "";
  const facts = slug ? await publicFacts(slug).catch(() => null) : null;

  try {
    const reply = await askAI(chatSystem(facts), chatUser(history), false, { maxOutputTokens: 400 });
    return Response.json({ ok: true, reply });
  } catch (err) {
    const code = err instanceof AiError ? err.code : "unavailable";
    return Response.json({ ok: false, error: aiErrorMessage(code) }, { status: code === "no_key" ? 503 : 502 });
  }
}
