import type { ThemeKey } from "./analysis";

/**
 * The weekly summary email: what it contains, and how a sign-up is checked. Pure code with no network, so it is easy to test.
 *
 * The text of every email is built here from a fixed list of theme names and suggested actions plus a few counts.
 * Nothing a visitor types ever ends up in an email, so the sign-up form can't be used to send someone else's words.
 * The summary is of the owner's latest upload: DineTrust doesn't keep reviews, so it can't see new ones unless they upload again.
 */

export type PriorityKey = Exclude<ThemeKey, "other">;
const KEYS: PriorityKey[] = ["food", "speed", "clean", "price", "ambience"];

export const LABEL: Record<PriorityKey, string> = {
  food: "Food quality",
  speed: "Service speed",
  clean: "Cleanliness",
  price: "Pricing",
  ambience: "Ambience",
};

/** One suggestion to check or try this week for each theme. These are ideas, not findings about the restaurant. */
export const ACTION: Record<PriorityKey, string> = {
  food: "Taste three of the dishes guests name, side by side with the recipe card, and check every cook follows the same steps.",
  speed: "Note order-to-table times at your busiest hour and compare them with what guests describe.",
  clean: "Walk through the tables, cutlery and washrooms at peak time and note what you would fix first.",
  price: "Check that the menu makes prices, portion sizes and service charges clear.",
  ambience: "Sit at two tables at peak time and note the noise, temperature and lighting.",
};

export interface Snapshot {
  /** How many reviews were analysed. */
  reviewCount: number;
  /** Up to three themes, most concerns first. `concerned` is the number of reviews that raised a concern. */
  priorities: { key: PriorityKey; concerned: number }[];
  /** The day of the upload, YYYY-MM-DD. Set by the server, never taken from the browser. */
  savedOn: string;
}

const EMAIL = /^[^@\s<>"',;]+@[^@\s<>"',;]+\.[^@\s<>"',;]+$/;

/** Trims and lower-cases an address; null if it isn't a plausible single email address. */
export function cleanEmail(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const e = raw.replace(/[\u0000-\u001f\u007f]/g, "").trim().toLowerCase();
  return e.length >= 5 && e.length <= 254 && EMAIL.test(e) ? e : null;
}

/** Keeps only what the email needs, and only if it is well-formed. Anything else makes the whole thing invalid. */
export function parseSnapshot(raw: unknown, today: string): Snapshot | null {
  const o = raw as { reviewCount?: unknown; priorities?: unknown } | null;
  if (!o || typeof o !== "object") return null;
  const count = o.reviewCount;
  if (typeof count !== "number" || !Number.isInteger(count) || count < 1 || count > 5000) return null;
  if (!Array.isArray(o.priorities) || o.priorities.length > 3) return null;
  const seen = new Set<string>();
  const priorities: Snapshot["priorities"] = [];
  for (const p of o.priorities as { key?: unknown; concerned?: unknown }[]) {
    if (typeof p?.key !== "string" || !KEYS.includes(p.key as PriorityKey) || seen.has(p.key)) return null;
    if (typeof p.concerned !== "number" || !Number.isInteger(p.concerned) || p.concerned < 1 || p.concerned > count) return null;
    seen.add(p.key);
    priorities.push({ key: p.key as PriorityKey, concerned: p.concerned });
  }
  return { reviewCount: count, priorities, savedOn: today };
}

const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const niceDay = (iso: string) => `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;
const pct = (n: number, total: number) => `${Math.round((n / total) * 100)}%`;

export interface Mail {
  to: string;
  subject: string;
  text: string;
  html: string;
  headers?: Record<string, string>;
}

/** The three things, as plain lines. Used by both the confirmation email and the weekly one. */
function summaryLines(s: Snapshot): { title: string; line: string; action: string }[] {
  return s.priorities.map((p, i) => ({
    title: `${i + 1}. ${LABEL[p.key]}`,
    line: `${p.concerned.toLocaleString("en-GB")} of ${s.reviewCount.toLocaleString("en-GB")} reviews (${pct(p.concerned, s.reviewCount)}) raised a concern.`,
    action: `This week, try: ${ACTION[p.key]}`,
  }));
}

function body(s: Snapshot, siteUrl: string): { text: string; html: string } {
  const rows = summaryLines(s);
  const lead = rows.length
    ? `The ${rows.length === 1 ? "area" : `${rows.length} areas`} guests raised most in the reviews you uploaded on ${niceDay(s.savedOn)} (${s.reviewCount.toLocaleString("en-GB")} reviews):`
    : `No theme was raised as a concern by enough reviews (at least 3) in the reviews you uploaded on ${niceDay(s.savedOn)}.`;
  const nudge = `DineTrust doesn't keep your reviews, so this is a summary of that upload. To see what changed, upload this week's reviews and open "Compare periods": ${siteUrl}/analyse`;
  const text = [lead, "", ...rows.flatMap((r) => [r.title, r.line, r.action, ""]), nudge].join("\n");
  const html =
    `<p>${escapeHtml(lead)}</p>` +
    rows.map((r) => `<p style="margin:12px 0 0"><strong>${escapeHtml(r.title)}</strong><br>${escapeHtml(r.line)}<br><em>${escapeHtml(r.action)}</em></p>`).join("") +
    `<p style="margin-top:20px">DineTrust doesn't keep your reviews, so this is a summary of that upload. To see what changed, <a href="${siteUrl}/analyse">upload this week's reviews</a> and open &ldquo;Compare periods&rdquo;.</p>`;
  return { text, html };
}

const footer = (unsubscribeUrl: string) => ({
  text: `\n--\nYou asked for this weekly email. Unsubscribe: ${unsubscribeUrl}\n`,
  html: `<hr style="border:0;border-top:1px solid #e3dfd2;margin:20px 0"><p style="font-size:13px;color:#5b645f">You asked for this weekly email. <a href="${unsubscribeUrl}">Unsubscribe</a></p>`,
});

/** Sent when someone asks for the weekly email. Nothing weekly is sent until they follow the link. */
export function confirmMail(opts: { to: string; snapshot: Snapshot; confirmUrl: string; siteUrl: string }): Mail {
  const b = body(opts.snapshot, opts.siteUrl);
  const intro = "Confirm your weekly DineTrust summary";
  return {
    to: opts.to,
    subject: `${intro}`,
    text: `Someone (we hope you) asked for a weekly DineTrust summary to be sent to this address.\n\nTo start it, confirm here: ${opts.confirmUrl}\n\nIf you didn't ask for this, ignore this email and nothing will be sent.\n\nA preview of what it will say:\n\n${b.text}`,
    html: `<p>Someone (we hope you) asked for a weekly DineTrust summary to be sent to this address.</p><p><a href="${opts.confirmUrl}"><strong>Confirm and start the weekly email</strong></a></p><p>If you didn't ask for this, ignore this email and nothing will be sent.</p><hr style="border:0;border-top:1px solid #e3dfd2;margin:20px 0"><p><em>A preview of what it will say:</em></p>${b.html}`,
  };
}

/** The weekly email. Always carries an unsubscribe link, in the body and in the List-Unsubscribe header. */
export function weeklyMail(opts: { to: string; snapshot: Snapshot; unsubscribeUrl: string; siteUrl: string }): Mail {
  const b = body(opts.snapshot, opts.siteUrl);
  const f = footer(opts.unsubscribeUrl);
  return {
    to: opts.to,
    subject: "Your weekly DineTrust summary",
    text: `${b.text}${f.text}`,
    html: `${b.html}${f.html}`,
    headers: { "List-Unsubscribe": `<${opts.unsubscribeUrl}>` },
  };
}

/** How long to wait between emails to one address (a little under a week, so a Monday schedule never skips one). */
export const MIN_DAYS_BETWEEN = 6;
/** How long before a new confirmation email may be sent to the same address. */
export const CONFIRM_COOLDOWN_MINUTES = 60;
