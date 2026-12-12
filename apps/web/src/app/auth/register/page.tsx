"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { RegisterRequestSchema, type AuthResponse } from "@datagurukul/contracts";
import { Badge, Button, SpatialPanel, StateView } from "@datagurukul/ui";
import { apiRequest } from "@/lib/api-client";

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [organizationSlug, setOrganizationSlug] = React.useState("");
  const [status, setStatus] = React.useState<"idle" | "loading" | "error" | "success">("idle");
  const [errorMessage, setErrorMessage] = React.useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage("");

    const parsed = RegisterRequestSchema.safeParse({
      fullName,
      email,
      password,
      organizationSlug: organizationSlug.trim() || undefined,
    });
    if (!parsed.success) {
      setStatus("error");
      setErrorMessage(parsed.error.issues[0]?.message ?? "Please review your details.");
      return;
    }

    setStatus("loading");
    try {
      await apiRequest<AuthResponse>("/auth/register", {
        method: "POST",
        body: JSON.stringify(parsed.data),
      });
      setStatus("success");
      router.push("/profile");
    } catch (err) {
      setStatus("error");
      setErrorMessage(err instanceof Error ? err.message : "Registration failed.");
    }
  }

  return (
    <div className="mx-auto max-w-md py-8">
      <SpatialPanel elevated className="p-8">
        <Badge variant="accent">Onboarding</Badge>
        <h1 className="mt-3 text-xl font-semibold tracking-tight">Create your DataGurukul account</h1>
        <p className="mt-1 text-xs text-[var(--dg-text-secondary)]">
          Start your virtual workplace journey with Nexora Commerce.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="fullName" className="block text-xs font-medium text-[var(--dg-text-secondary)]">
              Full Name
            </label>
            <input
              id="fullName"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Aarav Sharma"
              className="mt-1.5 w-full rounded-xl border border-[var(--dg-border)] bg-[var(--dg-bg)] px-3 py-2 text-sm outline-none focus:border-[#647D91]"
            />
          </div>

          <div>
            <label htmlFor="email" className="block text-xs font-medium text-[var(--dg-text-secondary)]">
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="aarav@nexora.example"
              className="mt-1.5 w-full rounded-xl border border-[var(--dg-border)] bg-[var(--dg-bg)] px-3 py-2 text-sm outline-none focus:border-[#647D91]"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-xs font-medium text-[var(--dg-text-secondary)]">
              Password (min 8 characters)
            </label>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[var(--dg-border)] bg-[var(--dg-bg)] px-3 py-2 text-sm outline-none focus:border-[#647D91]"
            />
          </div>

          <div>
            <label htmlFor="orgSlug" className="block text-xs font-medium text-[var(--dg-text-secondary)]">
              Organization Slug (optional)
            </label>
            <input
              id="orgSlug"
              type="text"
              value={organizationSlug}
              onChange={(e) => setOrganizationSlug(e.target.value)}
              placeholder="nexora-cohort"
              className="mt-1.5 w-full rounded-xl border border-[var(--dg-border)] bg-[var(--dg-bg)] px-3 py-2 text-sm outline-none focus:border-[#647D91]"
            />
          </div>

          {status === "error" ? (
            <StateView kind="error" title="Registration failed" description={errorMessage} />
          ) : null}

          {status === "success" ? (
            <StateView kind="success" title="Account created" description="Redirecting to your profile..." />
          ) : null}

          <Button type="submit" className="w-full" disabled={status === "loading"}>
            {status === "loading" ? "Creating account..." : "Create account"}
          </Button>
        </form>

        <p className="mt-5 text-center text-xs text-[var(--dg-text-secondary)]">
          Already have an account?{" "}
          <Link href="/auth/login" className="font-medium text-[#647D91] hover:underline">
            Sign in
          </Link>
        </p>
      </SpatialPanel>
    </div>
  );
}
