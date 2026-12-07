import { createHmac, timingSafeEqual } from "node:crypto";
import nodemailer from "nodemailer";
import type { Mail } from "./weekly";

/** Server-only helpers for the weekly email: signed links, the Gmail sender, and the small confirmation pages. */

/** Signs links. If WEEKLY_SECRET isn't set, the weekly email is switched off rather than sending links anyone could forge. */
export const weeklySecret = () => process.env.WEEKLY_SECRET?.trim() || null;

export function sign(id: string, purpose: "confirm" | "unsubscribe"): string {
  return createHmac("sha256", weeklySecret() ?? "").update(`${purpose}:${id}`).digest("hex").slice(0, 40);
}

export function verify(id: string | null, purpose: "confirm" | "unsubscribe", token: string | null): boolean {
  if (!id || !token || !weeklySecret() || !/^[0-9a-f-]{36}$/.test(id)) return false;
  const a = Buffer.from(sign(id, purpose));
  const b = Buffer.from(token);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Where links in emails point. Set SITE_URL in production; otherwise the address the request came to. */
export const siteUrl = (request: Request) => (process.env.SITE_URL?.trim().replace(/\/+$/, "") || new URL(request.url).origin).replace(/\/+$/, "");

export function mailer() {
  const user = process.env.GMAIL_USER?.trim();
  const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, "");
  if (!user || !pass) return null;
  const transport = nodemailer.createTransport({ service: "gmail", auth: { user, pass }, connectionTimeout: 10_000, socketTimeout: 15_000 });
  return (mail: Mail) => transport.sendMail({ from: `DineTrust <${user}>`, to: mail.to, subject: mail.subject, text: mail.text, html: mail.html, headers: mail.headers });
}

const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** A small standalone page for the link in an email. `action` adds a button that POSTs back to the same address. */
export function page(title: string, message: string, action?: { label: string; url: string }, status = 200): Response {
  const form = action
    ? `<form method="post" action="${escapeHtml(action.url)}"><button type="submit">${escapeHtml(action.label)}</button></form>`
    : "";
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${escapeHtml(title)} · DineTrust</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f8f6ef;color:#1f2623;font:16px/1.5 system-ui,sans-serif}main{max-width:440px;margin:16px;padding:28px;background:#fff;border:1px solid #e3dfd2;border-radius:10px}h1{margin:0 0 8px;font-size:1.3rem}button,a.b{display:inline-block;margin-top:12px;padding:10px 16px;border:0;border-radius:10px;background:#1f4d3a;color:#fff;font:inherit;font-weight:600;cursor:pointer;text-decoration:none}</style></head>
<body><main><h1>${escapeHtml(title)}</h1><p>${escapeHtml(message)}</p>${form}<p><a href="/">Back to DineTrust</a></p></main></body></html>`;
  return new Response(html, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}
