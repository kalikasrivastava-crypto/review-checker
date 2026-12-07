"use client";

import { analyseReviews, type AnalysisResult } from "@/lib/analysis";
import type { AnalysisMethod } from "@/lib/ai-analysis";
import { comparePeriods, splitPeriods } from "@/lib/compare";
import { downloadAnalysisPdf } from "@/lib/download-analysis-pdf";
import type { PrioritiesResult } from "@/lib/priorities";
import type { ParsedReview } from "@/lib/review-csv";

interface Props {
  analysis: AnalysisResult;
  priorities: PrioritiesResult;
  reviews: ParsedReview[];
  sourceName: string;
  isSample: boolean;
  method: AnalysisMethod;
}

/** "Download one-page report": the overview, the top priorities and, when the reviews have dates, what changed in the last 30 days. */
export default function DownloadReport({ analysis, priorities, reviews, sourceName, isSample, method }: Props) {
  function onClick() {
    const split = splitPeriods(reviews, 30);
    const comparison = split.ok
      ? {
          days: 30,
          current: split.current,
          previous: split.previous,
          changes: comparePeriods(analyseReviews(split.current.reviews), analyseReviews(split.previous.reviews)).themes,
        }
      : null;
    downloadAnalysisPdf({
      sourceLabel: isSample ? "Sample data" : sourceName,
      isSample,
      analysis,
      priorities,
      method: method.kind === "ai" ? "AI analysis" : "Keyword rules",
      comparison,
      generatedOn: new Date(),
    });
  }
  return (
    <button type="button" className="button button--secondary button--sm" onClick={onClick}>
      Download one-page report (PDF)
    </button>
  );
}
