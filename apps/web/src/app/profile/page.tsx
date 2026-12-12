"use client";

import * as React from "react";
import Link from "next/link";
import type { UserProfile } from "@datagurukul/contracts";
import { Badge, Button, SpatialPanel, StateView } from "@datagurukul/ui";
import { apiRequest } from "@/lib/api-client";

export default function ProfilePage() {
  const [profile, setProfile] = React.useState<UserProfile | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [fullName, setFullName] = React.useState("");
  const [saveMessage, setSaveMessage] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;
    apiRequest<UserProfile>("/users/profile")
      .then((data) => {
        if (!active) return;
        setProfile(data);
        setFullName(data.fullName);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Not signed in.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaveMessage(null);
    const updated = await apiRequest<UserProfile>("/users/profile", {
      method: "PATCH",
      body: JSON.stringify({ fullName }),
    });
    setProfile(updated);
    setSaveMessage("Profile updated.");
  }

  async function handleLogout() {
    await apiRequest("/auth/logout", { method: "POST" });
    setProfile(null);
    setError("Signed out.");
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-xl py-8">
        <StateView kind="loading" title="Loading profile" description="Fetching your session..." />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="mx-auto max-w-xl py-8">
        <StateView
          kind="empty"
          title="No active session"
          description={error ?? "Sign in to view your DataGurukul profile."}
          action={
            <Link href="/auth/login">
              <Button size="sm">Sign in</Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl py-8">
      <SpatialPanel elevated className="p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <Badge variant="accent">{profile.role}</Badge>
            <h1 className="mt-3 text-xl font-semibold">{profile.fullName}</h1>
            <p className="mt-1 text-xs text-[var(--dg-text-secondary)]">{profile.email}</p>
          </div>
          <Button variant="secondary" size="sm" onClick={handleLogout}>
            Sign out
          </Button>
        </div>

        <form onSubmit={handleSave} className="mt-6 space-y-4 border-t border-[var(--dg-border)] pt-6">
          <div>
            <label htmlFor="profileName" className="block text-xs font-medium text-[var(--dg-text-secondary)]">
              Display Name
            </label>
            <input
              id="profileName"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[var(--dg-border)] bg-[var(--dg-bg)] px-3 py-2 text-sm outline-none focus:border-[#647D91]"
            />
          </div>

          {saveMessage ? <StateView kind="success" title={saveMessage} /> : null}

          <Button type="submit" size="sm">
            Save Changes
          </Button>
        </form>
      </SpatialPanel>
    </div>
  );
}
