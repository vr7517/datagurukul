"use client";

import * as React from "react";
import type { DatasetColumn } from "@datagurukul/contracts";
import { Badge, Button, SpatialPanel, StateView } from "@datagurukul/ui";
import { apiRequest } from "@/lib/api-client";

interface DatasetSummary {
  id: string;
  slug: string;
  name: string;
  description: string;
  versions: {
    versionNumber: number;
    format: string;
    rowCount: number;
    schemaColumns: DatasetColumn[];
  }[];
}

interface PreviewResponse {
  versionNumber: number;
  format: string;
  columns: DatasetColumn[];
  rows: Record<string, unknown>[];
  totalRows: number;
}

export default function DataRoomPage() {
  const [datasets, setDatasets] = React.useState<DatasetSummary[]>([]);
  const [selectedSlug, setSelectedSlug] = React.useState<string | null>(null);
  const [search, setSearch] = React.useState("");
  const [preview, setPreview] = React.useState<PreviewResponse | null>(null);
  const [signedNotice, setSignedNotice] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;
    apiRequest<DatasetSummary[]>("/data-room/nexora-commerce/datasets")
      .then((list) => {
        if (!active) return;
        setDatasets(list);
        if (list[0]) setSelectedSlug(list[0].slug);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Sign in to access the Data Room.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function loadPreview(slug: string, filter = search) {
    setError(null);
    setSelectedSlug(slug);
    try {
      const qs = new URLSearchParams({ limit: "25", offset: "0" });
      if (filter.trim()) qs.set("search", filter.trim());
      const res = await apiRequest<PreviewResponse>(
        `/data-room/nexora-commerce/datasets/${slug}/preview?${qs.toString()}`,
      );
      setPreview(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not preview dataset.");
    }
  }

  async function handleSignedAccess(slug: string) {
    setError(null);
    setSignedNotice(null);
    try {
      const res = await apiRequest<{ storageKey: string; expiresAt: string }>(
        `/data-room/nexora-commerce/datasets/${slug}/signed-url`,
        { method: "POST" },
      );
      setSignedNotice(`Signed access granted for ${res.storageKey} (expires ${res.expiresAt}).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not issue signed access.");
    }
  }

  if (loading) {
    return <StateView kind="loading" title="Loading Data Room" description="Checking access..." />;
  }

  return (
    <div className="space-y-6">
      <SpatialPanel elevated className="p-8">
        <Badge variant="accent">Data Room</Badge>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight">
          Nexora Commerce — Dataset Catalogue &amp; Schema Inspector
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[var(--dg-text-secondary)]">
          Inspect versioned CSV and Parquet datasets, review data dictionaries, filter bounded
          previews, and request audited signed access.
        </p>
      </SpatialPanel>

      {error ? <StateView kind="error" title="Data Room Notice" description={error} /> : null}
      {signedNotice ? <StateView kind="success" title="Signed Access Ready" description={signedNotice} /> : null}

      {datasets.length === 0 ? (
        <StateView
          kind="empty"
          title="No Datasets Available"
          description="Sign in and seed Nexora Commerce datasets to explore orders, refunds, and campaigns."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {datasets.map((ds) => {
            const latest = ds.versions[0];
            return (
              <SpatialPanel key={ds.id} className="p-6">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-semibold">{ds.name}</h2>
                  {latest ? (
                    <Badge variant="neutral">
                      v{latest.versionNumber} · {latest.format}
                    </Badge>
                  ) : null}
                </div>
                <p className="mt-1.5 text-xs text-[var(--dg-text-secondary)]">{ds.description}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button size="sm" variant="secondary" onClick={() => loadPreview(ds.slug)}>
                    Inspect &amp; Preview
                  </Button>
                  <Button size="sm" onClick={() => handleSignedAccess(ds.slug)}>
                    Signed Access
                  </Button>
                </div>
              </SpatialPanel>
            );
          })}
        </div>
      )}

      {preview && selectedSlug ? (
        <SpatialPanel className="p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-semibold">
              Preview: {selectedSlug} ({preview.totalRows} matching rows)
            </h2>
            <div className="flex gap-2">
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter rows..."
                className="rounded-xl border border-[var(--dg-border)] bg-[var(--dg-bg)] px-3 py-1.5 text-xs outline-none focus:border-[#647D91]"
              />
              <Button size="sm" variant="secondary" onClick={() => loadPreview(selectedSlug, search)}>
                Filter
              </Button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[var(--dg-border)]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--dg-border)] bg-[var(--dg-bg)] text-[var(--dg-text-secondary)]">
                <tr>
                  {preview.columns.map((col) => (
                    <th key={col.name} className="px-3 py-2 font-medium">
                      {col.name} <span className="font-mono text-[10px]">({col.dataType})</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {preview.rows.map((row, i) => (
                  <tr key={i} className="border-b border-[var(--dg-border)] last:border-0">
                    {preview.columns.map((col) => (
                      <td key={col.name} className="px-3 py-2">
                        {String(row[col.name] ?? "")}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SpatialPanel>
      ) : null}
    </div>
  );
}
