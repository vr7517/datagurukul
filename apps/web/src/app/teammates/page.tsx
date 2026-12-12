"use client";

import * as React from "react";
import type { AiPersonaRole } from "@datagurukul/contracts";
import { Badge, Button, SpatialPanel, StateView } from "@datagurukul/ui";
import { apiRequest } from "@/lib/api-client";

interface PersonaInfo {
  role: AiPersonaRole;
  name: string;
  title: string;
  allowedTools: string[];
}

interface ChatMessage {
  sender: "USER" | "ASSISTANT";
  content: string;
  toolExecuted?: string | null;
}

export default function TeammatesPage() {
  const [personas, setPersonas] = React.useState<PersonaInfo[]>([]);
  const [selectedRole, setSelectedRole] = React.useState<AiPersonaRole>("SENIOR_ANALYST");
  const [prompt, setPrompt] = React.useState("");
  const [messages, setMessages] = React.useState<ChatMessage[]>([]);
  const [sending, setSending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    apiRequest<PersonaInfo[]>("/ai/personas")
      .then((list) => setPersonas(list))
      .catch(() => setPersonas([]));
  }, []);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!prompt.trim()) return;
    const text = prompt.trim();
    setPrompt("");
    setError(null);
    setMessages((prev) => [...prev, { sender: "USER", content: text }]);
    setSending(true);

    try {
      const res = await apiRequest<{ reply: string; toolExecuted: string | null }>("/ai/chat", {
        method: "POST",
        body: JSON.stringify({ personaRole: selectedRole, message: text }),
      });
      setMessages((prev) => [
        ...prev,
        { sender: "ASSISTANT", content: res.reply, toolExecuted: res.toolExecuted },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in to chat with AI teammates.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-6">
      <SpatialPanel elevated className="p-8">
        <Badge variant="accent">AI Teammates</Badge>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight">
          Permission-Bound Workplace Personas
        </h1>
        <p className="mt-1 max-w-2xl text-xs text-[var(--dg-text-secondary)]">
          Collaborate with your Project Manager, Senior Data Analyst, Data Engineer, Business
          Stakeholder, and Career Mentor. All tool calls are allowlisted and audited.
        </p>
      </SpatialPanel>

      {error ? <StateView kind="error" title="AI Teammate Notice" description={error} /> : null}

      <div className="grid gap-4 lg:grid-cols-3">
        <SpatialPanel className="p-4 space-y-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--dg-text-secondary)]">
            Team Roster
          </h2>
          {personas.map((p) => (
            <button
              key={p.role}
              type="button"
              onClick={() => setSelectedRole(p.role)}
              className={`w-full rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                selectedRole === p.role
                  ? "border-[#647D91] bg-[#647D91]/10"
                  : "border-[var(--dg-border)] bg-[var(--dg-bg)]"
              }`}
            >
              <div className="text-sm font-medium">{p.name}</div>
              <div className="text-xs text-[var(--dg-text-secondary)]">{p.title}</div>
            </button>
          ))}
        </SpatialPanel>

        <SpatialPanel className="lg:col-span-2 flex flex-col justify-between p-6">
          <div className="space-y-3 min-h-[240px]">
            {messages.length === 0 ? (
              <StateView
                kind="empty"
                title="Start a Conversation"
                description="Ask about Nexora Commerce requirements, SQL joins, or framing your findings."
              />
            ) : (
              messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`rounded-xl border p-3 text-xs ${
                    m.sender === "USER"
                      ? "ml-8 border-[#647D91]/30 bg-[#647D91]/5"
                      : "mr-8 border-[var(--dg-border)] bg-[var(--dg-bg)]"
                  }`}
                >
                  <div className="font-medium text-[var(--dg-text-secondary)]">{m.sender}</div>
                  <p className="mt-1 leading-relaxed">{m.content}</p>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleSend} className="mt-4 flex gap-2 border-t border-[var(--dg-border)] pt-4">
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Ask your teammate..."
              className="flex-1 rounded-xl border border-[var(--dg-border)] bg-[var(--dg-bg)] px-3 py-2 text-xs outline-none focus:border-[#647D91]"
            />
            <Button type="submit" size="sm" disabled={sending || !prompt.trim()}>
              {sending ? "Sending..." : "Send"}
            </Button>
          </form>
        </SpatialPanel>
      </div>
    </div>
  );
}
