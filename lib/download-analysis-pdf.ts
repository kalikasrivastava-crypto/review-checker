"use client";

import { buildAnalysisPdf, type AnalysisReportInput } from "./analysis-pdf";

/** Builds the one-page report in the browser and downloads it. Nothing is sent to a server. */
export function downloadAnalysisPdf(input: AnalysisReportInput): void {
  const bytes = buildAnalysisPdf(input);
  const url = URL.createObjectURL(new Blob([bytes as unknown as BlobPart], { type: "application/pdf" }));
  const link = document.createElement("a");
  link.href = url;
  const day = input.generatedOn.toISOString().slice(0, 10);
  link.download = `dinetrust-report-${input.isSample ? "sample-" : ""}${day}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
