"use client";

import { useMemo, useState } from "react";
import EmptyState from "./EmptyState";
import SampleBar from "./SampleBar";
import { analyseReviews } from "@/lib/analysis";
import { PERIOD_CHOICES, comparePeriods, describeChange, splitPeriods, type Direction } from "@/lib/compare";
import type { ParsedReview } from "@/lib/review-csv";
import { niceDate, plural } from "@/lib/format";

interface Props {
  reviews: ParsedReview[] | null;
  isSample: boolean;
  onGo: (view: "upload") => void;
  onSample: () => void;
  onUseOwn: () => void;
}

// A rise in concerns is bad news, so "up" is shown in the negative colour.
const BADGE: Record<Direction, { label: string; className: string }> = {
  up: { label: "Up", className: "badge--negative" },
  down: { label: "Down", className: "badge--positive" },
  steady: { label: "Steady", className: "" },
  few: { label: "Too few to call", className: "" },
};

/** Two stretches of time side by side: what customers raised in the latest period, against the period before it. */
export default function CompareView({ reviews, isSample, onGo, onSample, onUseOwn }: Props) {
  const [days, setDays] = useState<number>(30);
  const { split, comparison } = useMemo(() => {
    const sp = reviews ? splitPeriods(reviews, days) : null;
    if (!sp || !sp.ok) return { split: sp, comparison: null };
    return { split: sp, comparison: { split: sp, result: comparePeriods(analyseReviews(sp.current.reviews), analyseReviews(sp.previous.reviews)) } };
  }, [reviews, days]);

  const head = (
    <header className="page-head">
      <div>
        <h1>Compare periods</h1>
        <p>What changed: the latest period against the one before it. Counted back from the newest review in your file.</p>
      </div>
      <div className="page-head__actions">{isSample && <span className="badge badge--sample">Sample data</span>}</div>
    </header>
  );

  if (!reviews || !split) {
    return (
      <div className="stack-16">
        {head}
        <EmptyState title="Nothing to compare yet" text="Load reviews that have a date for each one, and the latest period will be set against the one before it." onUpload={() => onGo("upload")} onSample={onSample} />
      </div>
    );
  }

  const picker = (
    <div className="segmented" role="group" aria-label="Length of each period">
      {PERIOD_CHOICES.map((d) => (
        <button key={d} type="button" aria-pressed={days === d} onClick={() => setDays(d)}>
          {d} days
        </button>
      ))}
    </div>
  );

  if (!comparison) {
    return (
      <div className="stack-16">
        {head}
        {picker}
        <section className="card card--pad">
          <h2>We can&apos;t compare these yet</h2>
          <p>
            {split.ok
              ? ""
              : split.reason === "no_dates"
                ? "None of your reviews has a date. Add a date column to the file (or choose it on the Upload screen) and compare again."
                : `One of the two ${split.days}-day periods has no reviews. Try a different length, or a file that covers a longer stretch of time.`}
          </p>
          {!split.ok && split.undated > 0 && split.reason !== "no_dates" && <p className="card__sub">{plural(split.undated, "review")} without a date left out.</p>}
        </section>
      </div>
    );
  }

  const { split: sp, result } = comparison;
  const range = (p: { from: string; to: string }) => `${niceDate(p.from)} to ${niceDate(p.to)}`;
  const rating = (n: number | null) => (n === null ? "no ratings" : `${n.toFixed(1)} stars`);
  return (
    <div className="stack-16">
      {head}
      {isSample && <SampleBar count={reviews.length} onUseOwn={onUseOwn} />}
      {picker}

      <div className="compare-periods">
        <section className="card card--pad">
          <p className="eyebrow">Latest {days} days</p>
          <p className="compare-periods__big">{plural(result.reviewsNow, "review")}</p>
          <p className="card__sub">{range(sp.current)} · average {rating(result.ratingNow)}</p>
        </section>
        <section className="card card--pad">
          <p className="eyebrow">The {days} days before</p>
          <p className="compare-periods__big">{plural(result.reviewsBefore, "review")}</p>
          <p className="card__sub">{range(sp.previous)} · average {rating(result.ratingBefore)}</p>
        </section>
      </div>

      <section className="card card--pad" aria-label="What changed">
        <h2>What changed</h2>
        <p className="card__sub">
          Each line counts the reviews that raised a concern about a theme, as a share of that period&apos;s reviews, so periods of different sizes can be compared.
        </p>
        <ul className="changes">
          {result.themes.map((t) => (
            <li key={t.key} className="changes__row">
              <span className={`badge ${BADGE[t.direction].className}`}>{BADGE[t.direction].label}</span>
              <span>{describeChange(t)}</span>
            </li>
          ))}
        </ul>
      </section>

      <details className="card card--pad details">
        <summary>How this was worked out</summary>
        <ul className="details-body prose-list">
          <li>The newest review in your file sets the end of the latest period, and the period before it is the same length, right behind it.</li>
          <li>A concern means a review that is negative, or both positive and negative, about that theme: the same rule the action plan uses.</li>
          <li>A change under {3} percentage points is called steady, and with fewer than 3 concerned reviews in both periods nothing is called a change.</li>
          <li>This view always uses the keyword rules, even if you switched on AI analysis, so both periods are read the same way. It reads English only.</li>
          {sp.undated > 0 && <li>{plural(sp.undated, "review")} without a date {sp.undated === 1 ? "is" : "are"} left out. Reviews older than both periods are left out too.</li>}
        </ul>
      </details>
    </div>
  );
}
