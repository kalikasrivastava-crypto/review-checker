"use client";

import { useState } from "react";
import type { PrioritiesResult } from "@/lib/priorities";

type State = { kind: "idle" } | { kind: "sending" } | { kind: "done"; message: string } | { kind: "error"; message: string };

/** Sign-up for the weekly summary email. Only the counts behind the top priorities are sent, never the reviews. */
export default function WeeklyEmailCard({ priorities, reviewCount, isSample }: { priorities: PrioritiesResult; reviewCount: number; isSample: boolean }) {
  const [state, setState] = useState<State>({ kind: "idle" });

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget).entries());
    setState({ kind: "sending" });
    try {
      const res = await fetch("/api/weekly/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: data.email,
          website: data.website,
          snapshot: { reviewCount, priorities: priorities.priorities.map((p) => ({ key: p.key, concerned: p.concernedReviews })) },
        }),
        signal: AbortSignal.timeout(30_000),
      });
      const j = (await res.json().catch(() => null)) as { ok?: boolean; message?: string; error?: string } | null;
      setState(j?.ok ? { kind: "done", message: j.message ?? "Check your inbox for a confirmation link." } : { kind: "error", message: j?.error ?? "Something went wrong. Please try again." });
    } catch {
      setState({ kind: "error", message: "We couldn't reach the server. Check your connection and try again." });
    }
  }

  return (
    <section className="card card--pad" aria-labelledby="weekly-title">
      <h2 id="weekly-title">Get a weekly summary by email</h2>
      <p className="card__sub">
        Every Monday: the three things guests raised most in this upload, with one thing to try for each. DineTrust doesn&apos;t keep your reviews, so each email
        reminds you to upload the new week&apos;s reviews to see what changed.
      </p>
      {isSample ? (
        <p className="card__sub">You&apos;re looking at sample data. Load your own reviews to ask for a weekly summary.</p>
      ) : state.kind === "done" ? (
        <div className="alert alert--success" role="status">
          <p>{state.message}</p>
        </div>
      ) : (
        <form className="weekly-form" onSubmit={onSubmit}>
          <label>
            Your email address
            <input type="email" name="email" required maxLength={254} autoComplete="email" placeholder="you@yourrestaurant.com" />
          </label>
          {/* A hidden field real visitors never fill in. Bots do. */}
          <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="weekly-form__trap" />
          <button type="submit" className="button button--primary" disabled={state.kind === "sending"}>
            {state.kind === "sending" ? "Sending…" : "Email me a weekly summary"}
          </button>
          {state.kind === "error" && (
            <p className="weekly-form__error" role="alert">
              {state.message}
            </p>
          )}
          <p className="card__sub">
            We&apos;ll email a confirmation link first. We keep your email address and the counts for your top three areas, no reviews and no names, until you
            unsubscribe.
          </p>
        </form>
      )}
    </section>
  );
}
