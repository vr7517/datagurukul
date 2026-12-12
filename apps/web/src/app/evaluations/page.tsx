"use client";

import * as React from "react";
import { Badge, Button, SpatialPanel, StateView } from "@datagurukul/ui";
import { apiRequest } from "@/lib/api-client";

interface EvaluationRecord {
  id: string;
  createdAt: string;
  submission: { executiveSummary: string; technologySlug: string };
  result: {
    technicalScore: number;
    businessScore: number;
    outputScore: number;
    problemSolvingScore: number;
    communicationScore: number;
    weightedScore: number;
    efficiencyMinutes: number;
    confidenceScore: number;
    evidenceCount: number;
    reviewerFeedback: string;
  } | null;
}

export default function EvaluationsPage() {
  const [runs, setRuns] = React.useState<EvaluationRecord[]>([]);
  const [summary, setSummary] = React.useState("");
  const [findings, setFindings] = React.useState("");
  const [loading, setLoading] = React.useState(true);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const loadRuns = React.useCallback(async () => {
    setLoading(true);
    try {
      const list = await apiRequest<EvaluationRecord[]>("/evaluations/my");
      setRuns(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in to view your evaluations.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadRuns();
  }, [loadRuns]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await apiRequest("/evaluations/submit", {
        method: "POST",
        body: JSON.stringify({
          projectId: "nexora-revenue-decline",
          technologySlug: "sql",
          executiveSummary: summary,
          findingsMarkdown: findings,
          evidenceArtifacts: [
            { kind: "SQL_QUERY", title: "Net Margin & Refund Analysis", reference: "workspace-run" },
          ],
          completionMinutes: 50,
        }),
      });
      setSummary("");
      setFindings("");
      await loadRuns();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit deliverable.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <SpatialPanel elevated className="p-8">
        <Badge variant="accent">Evidence-Based Evaluation</Badge>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight">
          Deliverable Presentation &amp; Rubric Scoring
        </h1>
        <p className="mt-1 max-w-2xl text-xs text-[var(--dg-text-secondary)]">
          Weighted across Technical Correctness (30%), Business Reasoning (25%), Output Quality
          (20%), Problem-Solving (15%), and Communication (10%). Completion time and evidence
          confidence are tracked separately.
        </p>
      </SpatialPanel>

      {error ? <StateView kind="error" title="Evaluation Notice" description={error} /> : null}

      <SpatialPanel className="p-6">
        <h2 className="text-base font-semibold">Submit Investigation Deliverable</h2>
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label htmlFor="execSummary" className="block text-xs font-medium text-[var(--dg-text-secondary)]">
              Executive Summary (min 20 chars)
            </label>
            <textarea
              id="execSummary"
              rows={2}
              required
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Summarize why Nexora Commerce revenue declined despite rising order volume..."
              className="mt-1.5 w-full rounded-xl border border-[var(--dg-border)] bg-[var(--dg-bg)] p-3 text-xs outline-none focus:border-[#647D91]"
            />
          </div>
          <div>
            <label htmlFor="findings" className="block text-xs font-medium text-[var(--dg-text-secondary)]">
              Detailed Findings &amp; Recommendations (min 20 chars)
            </label>
            <textarea
              id="findings"
              rows={4}
              required
              value={findings}
              onChange={(e) => setFindings(e.target.value)}
              placeholder="Include regional/category segments, discount stacking, and refund-adjusted margin impact..."
              className="mt-1.5 w-full rounded-xl border border-[var(--dg-border)] bg-[var(--dg-bg)] p-3 text-xs outline-none focus:border-[#647D91]"
            />
          </div>
          <Button type="submit" size="sm" disabled={submitting}>
            {submitting ? "Evaluating..." : "Submit for Evaluation"}
          </Button>
        </form>
      </SpatialPanel>

      {loading ? (
        <StateView kind="loading" title="Loading Evaluations" description="Fetching rubric runs..." />
      ) : runs.length === 0 ? (
        <StateView
          kind="empty"
          title="No Evaluations Yet"
          description="Submit your Nexora investigation deliverable above to receive rubric-backed feedback."
        />
      ) : (
        <div className="space-y-4">
          {runs.map((run) =>
            run.result ? (
              <SpatialPanel key={run.id} className="p-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-semibold">
                    Weighted Proficiency: {run.result.weightedScore}%
                  </div>
                  <div className="flex gap-2">
                    <Badge variant="neutral">Efficiency: {run.result.efficiencyMinutes} min</Badge>
                    <Badge variant="accent">Confidence: {run.result.confidenceScore}</Badge>
                  </div>
                </div>
                <p className="text-xs text-[var(--dg-text-secondary)]">{run.result.reviewerFeedback}</p>
                <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-5">
                  <Badge variant="neutral">Tech (30%): {run.result.technicalScore}</Badge>
                  <Badge variant="neutral">Business (25%): {run.result.businessScore}</Badge>
                  <Badge variant="neutral">Output (20%): {run.result.outputScore}</Badge>
                  <Badge variant="neutral">Problem (15%): {run.result.problemSolvingScore}</Badge>
                  <Badge variant="neutral">Comm (10%): {run.result.communicationScore}</Badge>
                </div>
              </SpatialPanel>
            ) : null,
          )}
        </div>
      )}
    </div>
  );
}
