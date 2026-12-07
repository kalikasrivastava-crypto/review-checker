import type { AnalysisResult, ThemeKey } from "./analysis";
import type { ParsedReview } from "./review-csv";

/**
 * Compares two stretches of time in one file of reviews, for example "the last 30 days" against "the 30 days before".
 * Every number is a count of real reviews. Periods are counted back from the newest review in the file, not from today,
 * so a file exported last month still compares sensibly.
 */

export const PERIOD_CHOICES = [7, 30, 90] as const;
/// Below this many reviews raising a concern (in both periods) a change is just noise, so it is not called a trend.
export const MIN_CONCERNED = 3;
/// A change of less than this many percentage points in the share of reviews is called steady.
export const STEADY_POINTS = 3;

const DAY = 86_400_000;
const dayNumber = (iso: string) => Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10))) / DAY;
const isoOf = (n: number) => new Date(n * DAY).toISOString().slice(0, 10);

export interface Period {
  from: string; // YYYY-MM-DD, first day included
  to: string; // YYYY-MM-DD, last day included
  reviews: ParsedReview[];
}

export type Split = { ok: true; current: Period; previous: Period; undated: number } | { ok: false; reason: "no_dates" | "empty_period"; undated: number; days: number };

/** Cuts the dated reviews into the latest `days` days and the `days` before them. Reviews without a date are left out and counted. */
export function splitPeriods(reviews: ParsedReview[], days: number): Split {
  const dated = reviews.filter((r) => r.date && /^\d{4}-\d{2}-\d{2}$/.test(r.date));
  const undated = reviews.length - dated.length;
  if (dated.length === 0) return { ok: false, reason: "no_dates", undated, days };
  const latest = Math.max(...dated.map((r) => dayNumber(r.date!)));
  const bounds = {
    current: { from: latest - days + 1, to: latest },
    previous: { from: latest - 2 * days + 1, to: latest - days },
  };
  const within = (b: { from: number; to: number }) => dated.filter((r) => dayNumber(r.date!) >= b.from && dayNumber(r.date!) <= b.to);
  const current: Period = { from: isoOf(bounds.current.from), to: isoOf(bounds.current.to), reviews: within(bounds.current) };
  const previous: Period = { from: isoOf(bounds.previous.from), to: isoOf(bounds.previous.to), reviews: within(bounds.previous) };
  if (current.reviews.length === 0 || previous.reviews.length === 0) return { ok: false, reason: "empty_period", undated, days };
  return { ok: true, current, previous, undated };
}

export type Direction = "up" | "down" | "steady" | "few";

export interface ThemeChange {
  key: ThemeKey;
  label: string;
  /** Reviews that voice a concern (negative, or positive and negative), the same rule the action plan uses. */
  now: number;
  before: number;
  nowTotal: number;
  beforeTotal: number;
  /** Share of that period's reviews (0 to 1). Shares make periods of different sizes comparable. */
  nowShare: number;
  beforeShare: number;
  /** Relative change in that share, as a whole percent. null when there is nothing to compare with (before was zero). */
  change: number | null;
  direction: Direction;
}

export interface Comparison {
  themes: ThemeChange[];
  ratingNow: number | null;
  ratingBefore: number | null;
  reviewsNow: number;
  reviewsBefore: number;
}

export function comparePeriods(now: AnalysisResult, before: AnalysisResult): Comparison {
  const themes: ThemeChange[] = now.themes
    .filter((t) => t.key !== "other")
    .map((t) => {
      const b = before.themes.find((x) => x.key === t.key);
      const cur = t.negative + t.mixed;
      const prev = b ? b.negative + b.mixed : 0;
      const nowShare = now.reviewCount ? cur / now.reviewCount : 0;
      const beforeShare = before.reviewCount ? prev / before.reviewCount : 0;
      const points = (nowShare - beforeShare) * 100;
      const direction: Direction = Math.max(cur, prev) < MIN_CONCERNED ? "few" : Math.abs(points) < STEADY_POINTS ? "steady" : points > 0 ? "up" : "down";
      return {
        key: t.key,
        label: t.label,
        now: cur,
        before: prev,
        nowTotal: now.reviewCount,
        beforeTotal: before.reviewCount,
        nowShare,
        beforeShare,
        change: beforeShare > 0 ? Math.round(((nowShare - beforeShare) / beforeShare) * 100) : null,
        direction,
      };
    })
    // Biggest movement first; themes with too few reviews to judge go last.
    .sort((a, b) => Number(a.direction === "few") - Number(b.direction === "few") || Math.abs(b.nowShare - b.beforeShare) - Math.abs(a.nowShare - a.beforeShare));
  return { themes, ratingNow: now.averageRating, ratingBefore: before.averageRating, reviewsNow: now.reviewCount, reviewsBefore: before.reviewCount };
}

const pctText = (share: number) => `${Math.round(share * 100)}%`;

/** One plain sentence for a theme, such as "Service speed: 7 of 40 reviews raised a concern (18%), up from 5 of 42 (12%), +46%". */
export function describeChange(c: ThemeChange): string {
  const head = `${c.label}: ${c.now} of ${c.nowTotal} reviews raised a concern (${pctText(c.nowShare)})`;
  const was = `${c.before} of ${c.beforeTotal} (${pctText(c.beforeShare)})`;
  switch (c.direction) {
    case "few":
      return `${head}, against ${was} before. Too few reviews to call this a change.`;
    case "steady":
      return `${head}, steady against ${was} before.`;
    default: {
      const word = c.direction === "up" ? "up" : "down";
      const size = c.change === null ? "" : `, ${c.change > 0 ? "+" : ""}${c.change}%`;
      return `${head}, ${word} from ${was}${size}.`;
    }
  }
}

export const rangeText = (p: { from: string; to: string }) => `${p.from} to ${p.to}`;
