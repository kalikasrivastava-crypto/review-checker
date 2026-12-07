import { AiError, askAI } from "@/lib/ai";
import { FALLBACK, SYSTEM, buildPrompt, checkChat, matchFaq } from "@/lib/chat";

export const maxDuration = 20;

// Each visitor address gets a limited number of AI answers an hour. Ready answers (FAQ) don't count, because they cost nothing.
// Counted per server instance, so this is a safety net for the free AI quota rather than a hard limit.
const hits = new Map<string, number[]>();
const LIMIT = 20;

const reply = (body: Record<string, unknown>, status = 200) => Response.json(body, { status });

/**
 * Landing-page chat. 1) Check the input. 2) Answer common questions straight from the ready answers (no AI call).
 * 3) Otherwise ask the AI with a small prompt, short answers and a short deadline. If the AI is busy or down, the visitor
 * still gets a helpful message that points to the sample data and the contact form.
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return reply({ ok: false, error: "That didn't look right. Please try again." }, 400);
  }
  const checked = checkChat(body);
  if (!checked.ok) return reply({ ok: false, error: checked.error }, 400);

  const question = checked.turns[checked.turns.length - 1].text;
  const faq = matchFaq(question);
  if (faq) return reply({ ok: true, answer: faq.answer, source: "faq" });

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 3_600_000);
  if (recent.length >= LIMIT) return reply({ ok: false, error: "You've asked a lot of questions. Please try again in an hour, or use the contact form." }, 429);
  hits.set(ip, [...recent, now]);

  try {
    const answer = await askAI(SYSTEM, buildPrompt(checked.turns), false, { maxOutputTokens: 220, timeoutMs: 8000, noModelFallback: true });
    return reply({ ok: true, answer, source: "ai" });
  } catch (err) {
    if (!(err instanceof AiError)) console.error("Chat failed:", err);
    return reply({ ok: true, answer: FALLBACK, source: "fallback" });
  }
}
