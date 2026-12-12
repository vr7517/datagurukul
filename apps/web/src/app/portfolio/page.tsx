"use client";

import * as React from "react";
import { Badge, Button, SpatialPanel, StateView } from "@datagurukul/ui";
import { apiRequest } from "@/lib/api-client";

interface IntelligenceResponse {
  overallProficiency: number;
  adaptabilityScore: number;
  evidenceConfidence: number;
  evidenceRecencyAt: string | null;
  readinessStatus: string;
  technologyComparisons: {
    technologySlug: string;
    isPreferred: boolean;
    demonstratedProficiency: number;
    attemptCount: number;
    evidenceConfidence: number;
  }[];
}

interface PortfolioEntry {
  id: string;
  title: string;
  companyName: string;
  verifiedSummary: string;
  weightedScore: number;
  shareSlug: string;
  isPublic: boolean;
}

export default function PortfolioPage() {
  const [intel, setIntel] = React.useState<IntelligenceResponse | null>(null);
  const [entries, setEntries] = React.useState<PortfolioEntry[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const [i, e] = await Promise.all([
        apiRequest<IntelligenceResponse>("/portfolio/intelligence"),
        apiRequest<PortfolioEntry[]>("/portfolio/my"),
      ]);
      setIntel(i);
      setEntries(e);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in to view your career intelligence.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  async function handleGenerateReportCard() {
    setError(null);
    setNotice(null);
    try {
      await apiRequest("/portfolio/report-card/data-analyst", { method: "POST" });
      setNotice("Generated updated Data Analyst report card.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate report card.");
    }
  }

  async function handlePublishNexora() {
    setError(null);
    setNotice(null);
    try {
      await apiRequest("/portfolio/entries", {
        method: "POST",
        body: JSON.stringify({
          projectId: "nexora-revenue-decline",
          title: "Nexora Commerce — Revenue Decline Investigation",
          companyName: "Nexora Commerce",
          verifiedSummary:
            "Investigated declining net revenue amid rising order volume using SQL/Python and delivered executive margin findings.",
          technologies: ["SQL", "Python"],
          isPublic: false,
        }),
      });
      setNotice("Saved verified Nexora Commerce portfolio entry (private by default).");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save portfolio entry.");
    }
  }

  if (loading) {
    return <StateView kind="loading" title="Loading Career Intelligence" description="Aggregating evidence..." />;
  }

  return (
    <div className="space-y-6">
      <SpatialPanel elevated className="p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Badge variant="accent">Performance Intelligence &amp; Portfolio</Badge>
            <h1 className="mt-3 text-2xl font-semibold tracking-tight">
              Verified Career Readiness &amp; Project Portfolio
            </h1>
            <p className="mt-1 max-w-2xl text-xs text-[var(--dg-text-secondary)]">
              Separately tracks technology preference, demonstrated proficiency, adaptability,
              evidence confidence, and recency.
            </p>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" onClick={handleGenerateReportCard}>
              Generate Report Card
            </Button>
            <Button size="sm" onClick={handlePublishNexora}>
              Save Verified Project
            </Button>
          </div>
        </div>
      </SpatialPanel>

      {error ? <StateView kind="error" title="Portfolio Notice" description={error} /> : null}
      {notice ? <StateView kind="success" title="Updated" description={notice} /> : null}

      {intel ? (
        <div className="grid gap-4 sm:grid-cols-4">
          <SpatialPanel className="p-4">
            <div className="text-xs text-[var(--dg-text-secondary)]">Readiness</div>
            <div className="mt-1 text-lg font-semibold">{intel.readinessStatus}</div>
          </SpatialPanel>
          <SpatialPanel className="p-4">
            <div className="text-xs text-[var(--dg-text-secondary)]">Proficiency</div>
            <div className="mt-1 text-lg font-semibold">{intel.overallProficiency}%</div>
          </SpatialPanel>
          <SpatialPanel className="p-4">
            <div className="text-xs text-[var(--dg-text-secondary)]">Adaptability</div>
            <div className="mt-1 text-lg font-semibold">{intel.adaptabilityScore}%</div>
          </SpatialPanel>
          <SpatialPanel className="p-4">
            <div className="text-xs text-[var(--dg-text-secondary)]">Evidence Confidence</div>
            <div className="mt-1 text-lg font-semibold">{intel.evidenceConfidence}</div>
          </SpatialPanel>
        </div>
      ) : null}

      {intel && intel.technologyComparisons.length > 0 ? (
        <SpatialPanel className="p-6">
          <h2 className="text-sm font-semibold">Technology Preference vs. Demonstrated Proficiency</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {intel.technologyComparisons.map((tech) => (
              <div
                key={tech.technologySlug}
                className="rounded-xl border border-[var(--dg-border)] bg-[var(--dg-bg)] p-4 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold uppercase">{tech.technologySlug}</span>
                  {tech.isPreferred ? <Badge variant="accent">Preferred</Badge> : null}
                </div>
                <div className="mt-2">Proficiency: {tech.demonstratedProficiency}%</div>
                <div className="text-[var(--dg-text-secondary)]">
                  Attempts: {tech.attemptCount} · Confidence: {tech.evidenceConfidence}
                </div>
              </div>
            ))}
          </div>
        </SpatialPanel>
      ) : null}

      {entries.length === 0 ? (
        <StateView
          kind="empty"
          title="No Portfolio Entries Yet"
          description="Complete an evaluation and save your verified Nexora Commerce project summary."
        />
      ) : (
        <div className="space-y-3">
          {entries.map((entry) => (
            <SpatialPanel key={entry.id} className="p-6">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-semibold">{entry.title}</h2>
                <Badge variant={entry.isPublic ? "success" : "neutral"}>
                  {entry.isPublic ? `Public: ${entry.shareSlug}` : "Private"}
                </Badge>
              </div>
              <p className="mt-1 text-xs text-[var(--dg-text-secondary)]">{entry.verifiedSummary}</p>
            </SpatialPanel>
          ))}
        </div>
      )}
    </div>
  );
}
