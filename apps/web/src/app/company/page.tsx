"use client";

import * as React from "react";
import type { VirtualCompanySummary } from "@datagurukul/contracts";
import { Badge, Button, SpatialPanel, StateView } from "@datagurukul/ui";
import { apiRequest } from "@/lib/api-client";

export default function CompanyPage() {
  const [companies, setCompanies] = React.useState<VirtualCompanySummary[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [joinedMessage, setJoinedMessage] = React.useState<string | null>(null);
  const [joiningTeam, setJoiningTeam] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;
    apiRequest<VirtualCompanySummary[]>("/companies")
      .then((list) => {
        if (active) setCompanies(list);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Failed to load virtual companies.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleJoinTeam(companySlug: string, teamSlug: string) {
    setJoiningTeam(teamSlug);
    setJoinedMessage(null);
    setError(null);
    try {
      await apiRequest("/companies/join", {
        method: "POST",
        body: JSON.stringify({ companySlug, teamSlug }),
      });
      setJoinedMessage(`Joined ${companySlug} · ${teamSlug} as Data Analyst.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to join team. Please sign in first.");
    } finally {
      setJoiningTeam(null);
    }
  }

  if (loading) {
    return <StateView kind="loading" title="Loading Virtual Companies" description="Fetching org chart..." />;
  }

  return (
    <div className="space-y-6">
      <SpatialPanel elevated className="p-8">
        <Badge variant="accent">Virtual Companies &amp; Teams</Badge>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight">Company Directory</h1>
        <p className="mt-2 max-w-2xl text-sm text-[var(--dg-text-secondary)]">
          Explore virtual company environments, understand reporting structures, and join your
          assigned team.
        </p>
      </SpatialPanel>

      {error ? <StateView kind="error" title="Company Notice" description={error} /> : null}
      {joinedMessage ? <StateView kind="success" title="Team Assigned" description={joinedMessage} /> : null}

      {companies.length === 0 ? (
        <StateView
          kind="empty"
          title="No Virtual Companies Published"
          description="Connect the API and seed Nexora Commerce to explore teams and org charts."
        />
      ) : (
        <div className="space-y-6">
          {companies.map((company) => (
            <SpatialPanel key={company.id} className="p-6 space-y-6">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-lg font-semibold">{company.name}</h2>
                  <Badge variant="neutral">{company.industry}</Badge>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[var(--dg-text-secondary)]">
                  {company.summary}
                </p>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {company.teams.map((team) => (
                  <div
                    key={team.id}
                    className="rounded-xl border border-[var(--dg-border)] bg-[var(--dg-bg)] p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold">{team.name}</h3>
                      <Badge variant="accent">{team.department}</Badge>
                    </div>
                    <p className="mt-1.5 text-xs text-[var(--dg-text-secondary)]">{team.mission}</p>
                    <Button
                      size="sm"
                      className="mt-3"
                      disabled={joiningTeam === team.slug}
                      onClick={() => handleJoinTeam(company.slug, team.slug)}
                    >
                      {joiningTeam === team.slug ? "Joining..." : "Join Team"}
                    </Button>
                  </div>
                ))}
              </div>

              <div>
                <h3 className="text-sm font-semibold">Teammates &amp; Leadership</h3>
                <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {company.teammates.map((person) => (
                    <div
                      key={person.id}
                      className="rounded-xl border border-[var(--dg-border)] bg-[var(--dg-surface)] p-4"
                    >
                      <Badge variant="neutral">{person.roleType}</Badge>
                      <div className="mt-2 text-sm font-medium">{person.name}</div>
                      <div className="text-xs text-[#647D91]">{person.title}</div>
                      <p className="mt-1.5 text-xs text-[var(--dg-text-secondary)]">{person.bio}</p>
                    </div>
                  ))}
                </div>
              </div>
            </SpatialPanel>
          ))}
        </div>
      )}
    </div>
  );
}
