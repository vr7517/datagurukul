import { colors } from "@datagurukul/design-tokens";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col justify-center px-6 py-16">
      <div
        className="rounded-2xl border p-10 shadow-sm"
        style={{
          backgroundColor: colors.surface,
          borderColor: colors.border,
        }}
      >
        <p
          className="text-xs font-medium tracking-widest uppercase"
          style={{ color: colors.accentMuted }}
        >
          DataGurukul Platform Foundation
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight">
          Your next job starts here.
        </h1>
        <p className="mt-3 max-w-2xl text-base leading-relaxed" style={{ color: colors.textSecondary }}>
          Virtual Workplace Simulation &amp; Career Intelligence Platform. Learn by working,
          investigating realistic business datasets, and solving real workplace problems.
        </p>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {[
            { label: "Initial Company", value: "Nexora Commerce" },
            { label: "Career Stream", value: "Data Analyst" },
            { label: "Design System", value: "Light-First Spatial Minimalism" },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-xl border p-4"
              style={{ borderColor: colors.border, backgroundColor: colors.background }}
            >
              <div className="text-xs" style={{ color: colors.textSecondary }}>
                {item.label}
              </div>
              <div className="mt-1 text-sm font-medium">{item.value}</div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
