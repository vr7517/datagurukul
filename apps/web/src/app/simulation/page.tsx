"use client";

import * as React from "react";
import { Badge, Button, SpatialPanel, StateView } from "@datagurukul/ui";
import { apiRequest } from "@/lib/api-client";

interface SimulationRecord {
  id: string;
  status: string;
  currentStageIndex: number;
  progressPercent: number;
  scenarioVersion: {
    versionNumber: number;
    stages: string[];
    scenario: { title: string; slug: string };
  };
  events: { id: string; eventType: string; title: string; occurredAt: string }[];
}

export default function SimulationPage() {
  const [simulations, setSimulations] = React.useState<SimulationRecord[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const list = await apiRequest<SimulationRecord[]>("/simulations/my");
      setSimulations(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in to view your simulations.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  async function handleStartNexora() {
    setError(null);
    setNotice(null);
    try {
      await apiRequest("/simulations/start", {
        method: "POST",
        body: JSON.stringify({ scenarioSlug: "nexora-revenue-decline" }),
      });
      setNotice("Started Nexora Commerce simulation (immutable scenario version locked).");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start simulation.");
    }
  }

  async function handleAdvance(instanceId: string) {
    setError(null);
    setNotice(null);
    try {
      const res = await apiRequest<{ triggeredRequirement: { title: string } | null }>(
        `/simulations/${instanceId}/advance`,
        { method: "POST" },
      );
      setNotice(
        res.triggeredRequirement
          ? `Stage advanced! Unexpected Requirement: ${res.triggeredRequirement.title}`
          : "Simulation stage advanced.",
      );
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not advance stage.");
    }
  }

  if (loading) {
    return <StateView kind="loading" title="Loading Simulation Engine" description="Syncing state..." />;
  }

  return (
    <div className="space-y-6">
      <SpatialPanel elevated className="p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Badge variant="accent">Simulation Engine</Badge>
            <h1 className="mt-3 text-2xl font-semibold tracking-tight">
              Workplace Simulation Lifecycle
            </h1>
            <p className="mt-1 max-w-2xl text-xs text-[var(--dg-text-secondary)]">
              Each simulation locks its scenario version on start and progresses through controlled
              workplace events and unexpected business requirements.
            </p>
          </div>
          <Button size="sm" onClick={handleStartNexora}>
            Start Nexora Simulation
          </Button>
        </div>
      </SpatialPanel>

      {error ? <StateView kind="error" title="Simulation Notice" description={error} /> : null}
      {notice ? <StateView kind="success" title="Simulation Updated" description={notice} /> : null}

      {simulations.length === 0 ? (
        <StateView
          kind="empty"
          title="No Active Simulations"
          description="Click Start Nexora Simulation to launch Revenue Decline Investigation."
        />
      ) : (
        simulations.map((sim) => (
          <SpatialPanel key={sim.id} className="p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold">
                  {sim.scenarioVersion.scenario.title} (v{sim.scenarioVersion.versionNumber})
                </h2>
                <p className="text-xs text-[var(--dg-text-secondary)]">
                  Progress: {sim.progressPercent}% · Status: {sim.status}
                </p>
              </div>
              <Button
                size="sm"
                variant="secondary"
                disabled={sim.status === "COMPLETED"}
                onClick={() => handleAdvance(sim.id)}
              >
                Advance Stage
              </Button>
            </div>

            <div className="flex flex-wrap gap-2">
              {sim.scenarioVersion.stages.map((stage, idx) => (
                <Badge key={stage} variant={idx <= sim.currentStageIndex ? "accent" : "neutral"}>
                  {idx + 1}. {stage}
                </Badge>
              ))}
            </div>

            <div className="border-t border-[var(--dg-border)] pt-3">
              <h3 className="text-xs font-semibold text-[var(--dg-text-secondary)]">Event Log</h3>
              <ul className="mt-2 space-y-1 text-xs">
                {sim.events.map((ev) => (
                  <li key={ev.id} className="flex items-center justify-between">
                    <span>{ev.title}</span>
                    <Badge variant="neutral">{ev.eventType}</Badge>
                  </li>
                ))}
              </ul>
            </div>
          </SpatialPanel>
        ))
      )}
    </div>
  );
}
