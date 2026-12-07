import type { AnalysisResult } from "./analysis";
import { describeChange, type ThemeChange } from "./compare";
import { PdfDoc } from "./pdf";
import type { PrioritiesResult } from "./priorities";

const MUTED: [number, number, number] = [0.42, 0.34, 0.26];
const GREEN: [number, number, number] = [0.12, 0.3, 0.23];

/** At most this many items in each section, so the whole report stays on one page. */
const MAX_STEPS = 2;
const MAX_CHANGES = 4;

export interface ReportComparison {
  days: number;
  current: { from: string; to: string };
  previous: { from: string; to: string };
  changes: ThemeChange[];
}

export interface AnalysisReportInput {
  /** "Sample data" or the name of the uploaded file. */
  sourceLabel: string;
  isSample: boolean;
  analysis: AnalysisResult;
  priorities: PrioritiesResult;
  method: "AI analysis" | "Keyword rules";
  comparison: ReportComparison | null;
  generatedOn: Date;
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const longDate = (d: Date) => `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
const isoDate = (iso: string) => `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1].slice(0, 3)} ${iso.slice(0, 4)}`;
const percent = (n: number, total: number) => (total ? `${Math.round((n / total) * 100)}%` : "0%");
const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString()} ${n === 1 ? one : many}`;

/** A one-page summary the owner can print or hand to a manager. Counts only: no review text, no reviewer names. */
export function buildAnalysisPdf(input: AnalysisReportInput): Uint8Array {
  const { analysis, priorities, comparison } = input;
  const doc = new PdfDoc(null);

  doc.text("Customer feedback report", { size: 22, font: "bold" });
  doc.text(`${input.sourceLabel} · prepared ${longDate(input.generatedOn)}`, { size: 10, color: MUTED });
  if (input.isSample) doc.text("Sample data: these are made-up reviews, not a real restaurant.", { size: 9.5, color: [0.72, 0.42, 0], font: "bold" });
  doc.gap(4);
  doc.rule();
  doc.gap(2);

  const rating =
    analysis.averageRating === null ? "no star ratings in the file" : `average rating ${analysis.averageRating.toFixed(1)} stars from ${plural(analysis.ratedCount, "rated review")}`;
  doc.text(`${plural(analysis.reviewCount, "review")} analysed, ${rating}. Method: ${input.method}.`, { size: 10.5 });
  doc.gap(8);

  doc.text("Where to look first", { size: 13, font: "bold", color: GREEN });
  doc.gap(2);
  if (priorities.priorities.length === 0) {
    doc.text("No theme was raised as a concern by enough reviews (at least 3) to be a priority.", { size: 10 });
  }
  for (const p of priorities.priorities) {
    doc.gap(3);
    doc.text(`${p.rank}. ${p.label}`, { size: 11, font: "bold" });
    doc.text(`${plural(p.concernedReviews, "review")} of ${analysis.reviewCount.toLocaleString()} (${percent(p.concernedReviews, analysis.reviewCount)}) raised a concern.`, { size: 9.5, x: doc.left + 12, width: doc.width - 12 });
    if (p.concerns.length > 0) {
      const named = p.concerns
        .slice(0, 2)
        .map((c) => `${c.label} (${c.reviews})`)
        .join("; ");
      doc.text(`Mentioned most: ${named}`, { size: 9.5, color: MUTED, x: doc.left + 12, width: doc.width - 12 });
    }
    for (const step of p.steps.slice(0, MAX_STEPS)) doc.text(`- ${step}`, { size: 9.5, x: doc.left + 12, width: doc.width - 12 });
  }
  doc.gap(8);

  doc.text("Themes at a glance", { size: 13, font: "bold", color: GREEN });
  doc.gap(3);
  const themes = analysis.themes.filter((t) => t.reviews > 0).sort((a, b) => Number(a.key === "other") - Number(b.key === "other") || b.reviews - a.reviews);
  const w = doc.width;
  doc.table(
    ["Theme", "Reviews", "Positive", "Both", "Negative"],
    themes.map((t) => [t.label, String(t.reviews), String(t.positive), String(t.mixed), String(t.negative)]),
    [w * 0.36, w * 0.16, w * 0.16, w * 0.16, w * 0.16],
    { size: 9 },
  );

  if (comparison) {
    doc.text("What changed", { size: 13, font: "bold", color: GREEN });
    doc.text(
      `Latest ${comparison.days} days (${isoDate(comparison.current.from)} to ${isoDate(comparison.current.to)}) against the ${comparison.days} days before (${isoDate(comparison.previous.from)} to ${isoDate(comparison.previous.to)}).`,
      { size: 9, color: MUTED },
    );
    doc.gap(2);
    const moved = comparison.changes.filter((c) => c.direction === "up" || c.direction === "down").slice(0, MAX_CHANGES);
    if (moved.length === 0) doc.text("No theme moved enough to call a change.", { size: 9.5 });
    for (const c of moved) doc.text(`${c.direction === "up" ? "UP" : "DOWN"}  ${describeChange(c)}`, { size: 9.5 });
    doc.gap(4);
  }

  doc.rule();
  doc.gap(2);
  doc.text(
    "Every number is a count of reviews in the uploaded file. The report shows what customers mention, not why it happens: treat it as a place to start checking, and compare it with your own records before changing anything. No review text or reviewer names are included.",
    { size: 8.5, color: MUTED },
  );

  return doc.build(`Customer feedback report - ${input.sourceLabel}`);
}
