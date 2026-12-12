import { Badge, Button, SpatialPanel, StateView } from "@datagurukul/ui";
import { MotionFade } from "@/components/motion-fade";

const workflowStages = [
  "Company",
  "Team",
  "Meeting",
  "Assignment",
  "Data",
  "Investigation",
  "Solution",
  "Presentation",
  "Evaluation",
  "Career Intelligence",
];

export default function HomePage() {
  return (
    <div className="space-y-6">
      <MotionFade>
        <SpatialPanel elevated className="p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <Badge variant="accent">Active Simulation · Phase 2 UI Foundation</Badge>
              <h1 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">
                Nexora Commerce — Revenue Decline Investigation
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--dg-text-secondary)]">
                Your next job starts here. Order volume is rising across core regions, yet net
                revenue is trending downward. Join the Analytics team, attend the manager kickoff,
                and investigate the underlying drivers.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm">
                View Brief
              </Button>
              <Button variant="primary" size="sm">
                Enter Workplace
              </Button>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            {workflowStages.map((stage, index) => (
              <span
                key={stage}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--dg-border)] bg-[var(--dg-bg)] px-2.5 py-1 text-xs text-[var(--dg-text-secondary)]"
              >
                <span className="font-mono text-[10px] text-[#647D91]">
                  {String(index + 1).padStart(2, "0")}
                </span>
                {stage}
              </span>
            ))}
          </div>
        </SpatialPanel>
      </MotionFade>

      <MotionFade delay={0.05}>
        <div className="grid gap-4 md:grid-cols-2">
          <SpatialPanel className="p-6">
            <h2 className="text-sm font-semibold">Spatial Environment</h2>
            <p className="mt-1 text-xs text-[var(--dg-text-secondary)]">
              Light-first spatial minimalism with generous whitespace, subtle depth, and 2D
              architectural fallbacks for reduced-motion or low-power devices.
            </p>
            <div className="mt-4">
              <StateView
                kind="success"
                title="Design System Ready"
                description="Tokens, typography, responsive shell, and accessible primitives are active."
              />
            </div>
          </SpatialPanel>

          <SpatialPanel className="p-6">
            <h2 className="text-sm font-semibold">Data Room &amp; Workspace Preview</h2>
            <p className="mt-1 text-xs text-[var(--dg-text-secondary)]">
              Datasets, SQL/Python workspaces, and AI teammates will connect here in Phases 3–10.
            </p>
            <div className="mt-4">
              <StateView
                kind="empty"
                title="No Active Dataset Loaded"
                description="Sign in (Phase 3) and join Nexora Commerce (Phase 5) to access the Data Room."
              />
            </div>
          </SpatialPanel>
        </div>
      </MotionFade>
    </div>
  );
}
