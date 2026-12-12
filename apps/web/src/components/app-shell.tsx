"use client";

import * as React from "react";
import Link from "next/link";
import {
  Briefcase,
  Building2,
  Code2,
  Database,
  LayoutDashboard,
  Menu,
  MessageSquare,
  X,
} from "lucide-react";
import { Badge, Button, cn } from "@datagurukul/ui";
import { ThemeToggle } from "./theme-toggle";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

const navItems: NavItem[] = [
  { label: "Workplace", href: "/", icon: LayoutDashboard },
  { label: "Simulation", href: "/simulation", icon: LayoutDashboard },
  { label: "Career Pathways", href: "/careers", icon: Briefcase, badge: "Analyst" },
  { label: "Company & Team", href: "/company", icon: Building2, badge: "Nexora" },
  { label: "Meetings & Tasks", href: "/meetings", icon: MessageSquare },
  { label: "Data Room", href: "/data-room", icon: Database },
  { label: "Workspace", href: "/workspace", icon: Code2 },
  { label: "AI Teammates", href: "/teammates", icon: MessageSquare },
  { label: "Evaluations", href: "/evaluations", icon: Briefcase },
  { label: "Portfolio", href: "/portfolio", icon: Briefcase },
  { label: "Admin", href: "/admin", icon: Building2 },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = React.useState(false);

  return (
    <div className="min-h-screen bg-[var(--dg-bg)] text-[var(--dg-text-primary)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[var(--dg-surface)] focus:px-3 focus:py-2 focus:text-xs focus:shadow"
      >
        Skip to main content
      </a>

      {/* Top architectural bar */}
      <header className="sticky top-0 z-30 border-b border-[var(--dg-border)] bg-[var(--dg-surface)]/90 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="sm"
              className="lg:hidden"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-label="Toggle navigation menu"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </Button>
            <Link href="/" className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#202124] text-xs font-semibold text-white dark:bg-[#F3F3F0] dark:text-[#141517]">
                DG
              </span>
              <span className="text-sm font-semibold tracking-tight">DataGurukul</span>
            </Link>
            <span className="hidden text-xs text-[var(--dg-text-secondary)] sm:inline">
              / Nexora Commerce · Data Analyst
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Badge variant="accent">Simulation Ready</Badge>
            <Link href="/auth/login">
              <Button variant="secondary" size="sm">
                Sign in
              </Button>
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl gap-6 px-4 py-6 sm:px-6">
        {/* Desktop navigation rail */}
        <aside className="hidden w-56 shrink-0 lg:block" aria-label="Primary navigation">
          <nav className="sticky top-20 space-y-1">
            {navItems.map((item, idx) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className={cn(
                    "flex items-center justify-between rounded-xl px-3 py-2 text-sm transition-colors",
                    idx === 0
                      ? "bg-[var(--dg-surface)] font-medium text-[var(--dg-text-primary)] shadow-[0_1px_2px_rgba(32,33,36,0.04)] border border-[var(--dg-border)]"
                      : "text-[var(--dg-text-secondary)] hover:bg-[var(--dg-surface)]/70 hover:text-[var(--dg-text-primary)]",
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {item.label}
                  </span>
                  {item.badge ? <Badge variant="neutral">{item.badge}</Badge> : null}
                </Link>
              );
            })}
          </nav>
        </aside>

        {/* Mobile drawer */}
        {mobileOpen ? (
          <nav
            aria-label="Mobile navigation"
            className="fixed inset-x-0 top-14 z-20 border-b border-[var(--dg-border)] bg-[var(--dg-surface)] p-4 shadow-lg lg:hidden"
          >
            <div className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-between rounded-xl px-3 py-2.5 text-sm text-[var(--dg-text-primary)] hover:bg-[var(--dg-bg)]"
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      {item.label}
                    </span>
                    {item.badge ? <Badge variant="neutral">{item.badge}</Badge> : null}
                  </Link>
                );
              })}
            </div>
          </nav>
        ) : null}

        {/* Main workspace surface */}
        <main id="main-content" className="min-w-0 flex-1">
          {children}
        </main>
      </div>
    </div>
  );
}
