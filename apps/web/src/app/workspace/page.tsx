"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import type { ExecuteCodeResponse } from "@datagurukul/contracts";
import { Badge, Button, SpatialPanel, StateView } from "@datagurukul/ui";
import { apiRequest } from "@/lib/api-client";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <StateView kind="loading" title="Loading Editor" description="Initializing Monaco workspace..." />
  ),
});

const DEFAULT_SQL = `SELECT
  region,
  category,
  COUNT(*) AS order_count,
  ROUND(SUM(gross_amount), 2) AS gross_revenue,
  ROUND(SUM(discount_amount), 2) AS total_discounts,
  ROUND(SUM(net_amount), 2) AS net_revenue
FROM orders
GROUP BY region, category
ORDER BY net_revenue DESC;`;

const DEFAULT_PYTHON = `import pandas as pd

summary = orders_df.groupby("category")[["gross_amount", "discount_amount", "net_amount"]].sum()
print(summary.round(2))`;

const TECH_OPTIONS = [
  { slug: "sql", name: "SQL (DuckDB)", mode: "Native Workspace" },
  { slug: "python", name: "Python (Pandas/Polars)", mode: "Native Workspace" },
  { slug: "power-bi", name: "Power BI", mode: "Guided / File Exchange" },
  { slug: "tableau", name: "Tableau", mode: "Guided / File Exchange" },
  { slug: "excel", name: "Excel", mode: "Guided / File Exchange" },
];

export default function WorkspacePage() {
  const [language, setLanguage] = React.useState<"SQL" | "PYTHON">("SQL");
  const [code, setCode] = React.useState(DEFAULT_SQL);
  const [choiceMode, setChoiceMode] = React.useState<
    "FREE_CHOICE" | "RECOMMENDED_CHOICE" | "CHALLENGE_MODE"
  >("RECOMMENDED_CHOICE");
  const [selectedTech, setSelectedTech] = React.useState("sql");
  const [running, setRunning] = React.useState(false);
  const [result, setResult] = React.useState<ExecuteCodeResponse | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  function switchLanguage(next: "SQL" | "PYTHON") {
    setLanguage(next);
    setCode(next === "SQL" ? DEFAULT_SQL : DEFAULT_PYTHON);
    setSelectedTech(next === "SQL" ? "sql" : "python");
  }

  async function handleRun() {
    setRunning(true);
    setError(null);
    try {
      const res = await apiRequest<ExecuteCodeResponse>("/workspace/execute", {
        method: "POST",
        body: JSON.stringify({ language, code }),
      });
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in to execute workspace queries.");
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="space-y-6">
      <SpatialPanel elevated className="p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Badge variant="accent">Developer Workspace &amp; Technology Choices</Badge>
            <h1 className="mt-3 text-2xl font-semibold tracking-tight">
              Nexora Investigation Workbench
            </h1>
            <p className="mt-1 text-xs text-[var(--dg-text-secondary)]">
              Write SQL or restricted Python executed in the isolated Python/DuckDB sandbox, and
              select your preferred analysis &amp; presentation stack.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant={language === "SQL" ? "primary" : "secondary"}
              onClick={() => switchLanguage("SQL")}
            >
              SQL
            </Button>
            <Button
              size="sm"
              variant={language === "PYTHON" ? "primary" : "secondary"}
              onClick={() => switchLanguage("PYTHON")}
            >
              Python
            </Button>
            <Button size="sm" onClick={handleRun} disabled={running}>
              {running ? "Running..." : "Run in Sandbox"}
            </Button>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-[var(--dg-border)] pt-4 text-xs">
          <span className="font-medium text-[var(--dg-text-secondary)]">Technology Mode:</span>
          {(["RECOMMENDED_CHOICE", "FREE_CHOICE", "CHALLENGE_MODE"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setChoiceMode(mode)}
              className={`rounded-lg border px-2.5 py-1 transition-colors cursor-pointer ${
                choiceMode === mode
                  ? "border-[#647D91] bg-[#647D91]/10 text-[#647D91] font-medium"
                  : "border-[var(--dg-border)] text-[var(--dg-text-secondary)]"
              }`}
            >
              {mode.replace("_", " ")}
            </button>
          ))}
          <select
            aria-label="Select technology"
            value={selectedTech}
            onChange={(e) => setSelectedTech(e.target.value)}
            className="ml-auto rounded-lg border border-[var(--dg-border)] bg-[var(--dg-bg)] px-2.5 py-1 text-xs"
          >
            {TECH_OPTIONS.map((t) => (
              <option key={t.slug} value={t.slug}>
                {t.name} ({t.mode})
              </option>
            ))}
          </select>
        </div>
      </SpatialPanel>

      <SpatialPanel className="overflow-hidden p-2">
        <div className="h-72 w-full">
          <MonacoEditor
            height="100%"
            language={language === "SQL" ? "sql" : "python"}
            theme="vs"
            value={code}
            onChange={(val) => setCode(val ?? "")}
            options={{
              minimap: { enabled: false },
              fontSize: 13,
              scrollBeyondLastLine: false,
              automaticLayout: true,
            }}
          />
        </div>
      </SpatialPanel>

      {error ? <StateView kind="error" title="Execution Notice" description={error} /> : null}

      {result ? (
        <SpatialPanel className="p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Execution Output</h2>
            <Badge variant={result.status === "ok" ? "success" : "error"}>
              {result.status.toUpperCase()} · {result.durationMs}ms
            </Badge>
          </div>
          {result.error ? (
            <StateView kind="error" title="Sandbox Error" description={result.error} />
          ) : null}
          {result.stdout ? (
            <pre className="overflow-x-auto rounded-xl border border-[var(--dg-border)] bg-[var(--dg-bg)] p-3 font-mono text-xs">
              {result.stdout}
            </pre>
          ) : null}
          {result.rows.length > 0 ? (
            <div className="overflow-x-auto rounded-xl border border-[var(--dg-border)]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[var(--dg-border)] bg-[var(--dg-bg)] text-[var(--dg-text-secondary)]">
                  <tr>
                    {result.columns.map((col) => (
                      <th key={col} className="px-3 py-2 font-medium">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {result.rows.map((row, i) => (
                    <tr key={i} className="border-b border-[var(--dg-border)] last:border-0">
                      {result.columns.map((col) => (
                        <td key={col} className="px-3 py-2">
                          {String(row[col] ?? "")}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </SpatialPanel>
      ) : null}
    </div>
  );
}
