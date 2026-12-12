"use client";

import * as React from "react";
import { Badge, Button, SpatialPanel, StateView } from "@datagurukul/ui";
import { apiRequest } from "@/lib/api-client";

interface AdminOverview {
  users: number;
  companies: number;
  scenarios: number;
  evaluations: number;
  recentAuditLogs: { id: string; action: string; resourceType: string; createdAt: string }[];
}

export default function AdminPage() {
  const [overview, setOverview] = React.useState<AdminOverview | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;
    apiRequest<AdminOverview>("/admin/overview")
      .then((data) => {
        if (active) setOverview(data);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Admin privileges required.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handlePublishV1() {
    setError(null);
    setNotice(null);
    try {
      await apiRequest("/admin/scenarios/nexora-revenue-decline/versions/1/publish", {
        method: "POST",
      });
      setNotice("Published Nexora Commerce v1 (rollback/release applied).");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not publish scenario version.");
    }
  }

  if (loading) {
    return <StateView kind="loading" title="Loading Admin Console" description="Verifying RBAC..." />;
  }

  return (
    <div className="space-y-6">
      <SpatialPanel elevated className="p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Badge variant="accent">Admin &amp; Scenario Management</Badge>
            <h1 className="mt-3 text-2xl font-semibold tracking-tight">Platform Governance</h1>
            <p className="mt-1 max-w-2xl text-xs text-[var(--dg-text-secondary)]">
              Manage virtual companies, scenarios, version publishing/rollback, rubrics, and audit
              logs without editing source code.
            </p>
          </div>
          <Button size="sm" onClick={handlePublishV1}>
            Publish Nexora v1
          </Button>
        </div>
      </SpatialPanel>

      {error ? <StateView kind="error" title="Access / Admin Notice" description={error} /> : null}
      {notice ? <StateView kind="success" title="Published" description={notice} /> : null}

      {overview ? (
        <>
          <div className="grid gap-4 sm:grid-cols-4">
            {[
              { label: "Users", value: overview.users },
              { label: "Virtual Companies", value: overview.companies },
              { label: "Scenarios", value: overview.scenarios },
              { label: "Evaluations", value: overview.evaluations },
            ].map((stat) => (
              <SpatialPanel key={stat.label} className="p-4">
                <div className="text-xs text-[var(--dg-text-secondary)]">{stat.label}</div>
                <div className="mt-1 text-lg font-semibold">{stat.value}</div>
              </SpatialPanel>
            ))}
          </div>

          <SpatialPanel className="p-6">
            <h2 className="text-sm font-semibold">Recent Audit Trail</h2>
            <ul className="mt-3 space-y-2 text-xs">
              {overview.recentAuditLogs.map((log) => (
                <li
                  key={log.id}
                  className="flex items-center justify-between rounded-xl border border-[var(--dg-border)] bg-[var(--dg-bg)] px-3 py-2"
                >
                  <span className="font-medium">{log.action}</span>
                  <Badge variant="neutral">{log.resourceType}</Badge>
                </li>
              ))}
            </ul>
          </SpatialPanel>
        </>
      ) : null}
    </div>
  );
}
