"use client";

import * as React from "react";
import { Badge, Button, SpatialPanel, StateView } from "@datagurukul/ui";
import { apiRequest } from "@/lib/api-client";

interface ProjectItem {
  id: string;
  title: string;
  brief: string;
  tasks: {
    id: string;
    title: string;
    description: string;
    status: string;
    priority: string;
  }[];
  meetings: {
    id: string;
    title: string;
    meetingType: string;
    agenda: string[];
  }[];
}

export default function MeetingsPage() {
  const [projects, setProjects] = React.useState<ProjectItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [notes, setNotes] = React.useState<Record<string, string>>({});
  const [feedback, setFeedback] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;
    apiRequest<ProjectItem[]>("/projects/company/nexora-commerce")
      .then((list) => {
        if (active) setProjects(list);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Failed to load projects.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleAttendMeeting(meetingId: string) {
    setError(null);
    setFeedback(null);
    try {
      await apiRequest(`/meetings/${meetingId}/attend`, {
        method: "POST",
        body: JSON.stringify({ notes: notes[meetingId] ?? "" }),
      });
      setFeedback("Meeting attendance and notes recorded.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in to record meeting attendance.");
    }
  }

  async function handleUpdateTask(taskId: string, status: string) {
    setError(null);
    setFeedback(null);
    try {
      await apiRequest(`/projects/tasks/${taskId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      setProjects((prev) =>
        prev.map((p) => ({
          ...p,
          tasks: p.tasks.map((t) => (t.id === taskId ? { ...t, status } : t)),
        })),
      );
      setFeedback(`Task updated to ${status}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update task status.");
    }
  }

  if (loading) {
    return <StateView kind="loading" title="Loading Projects & Meetings" description="Syncing workspace..." />;
  }

  return (
    <div className="space-y-6">
      <SpatialPanel elevated className="p-8">
        <Badge variant="accent">Projects, Tasks &amp; Meetings</Badge>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight">
          Nexora Commerce — Active Assignments &amp; Kickoff
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[var(--dg-text-secondary)]">
          Attend your manager kickoff meeting, capture key requirements, and track investigation
          tasks with dependency enforcement.
        </p>
      </SpatialPanel>

      {error ? <StateView kind="error" title="Workspace Notice" description={error} /> : null}
      {feedback ? <StateView kind="success" title="Updated" description={feedback} /> : null}

      {projects.length === 0 ? (
        <StateView
          kind="empty"
          title="No Projects Assigned Yet"
          description="Connect the API and seed Nexora Commerce to view the Revenue Decline Investigation project."
        />
      ) : (
        projects.map((project) => (
          <div key={project.id} className="space-y-4">
            <SpatialPanel className="p-6">
              <h2 className="text-base font-semibold">{project.title}</h2>
              <p className="mt-1 text-xs text-[var(--dg-text-secondary)]">{project.brief}</p>

              <h3 className="mt-6 text-sm font-semibold">Meetings</h3>
              <div className="mt-3 space-y-3">
                {project.meetings.map((meeting) => (
                  <div
                    key={meeting.id}
                    className="rounded-xl border border-[var(--dg-border)] bg-[var(--dg-bg)] p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium">{meeting.title}</span>
                      <Badge variant="accent">{meeting.meetingType}</Badge>
                    </div>
                    <ul className="mt-2 list-disc pl-5 text-xs text-[var(--dg-text-secondary)]">
                      {meeting.agenda.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                    <textarea
                      rows={2}
                      placeholder="Capture kickoff notes and action items..."
                      value={notes[meeting.id] ?? ""}
                      onChange={(e) =>
                        setNotes((prev) => ({ ...prev, [meeting.id]: e.target.value }))
                      }
                      className="mt-3 w-full rounded-xl border border-[var(--dg-border)] bg-[var(--dg-surface)] p-2.5 text-xs outline-none focus:border-[#647D91]"
                    />
                    <Button
                      size="sm"
                      className="mt-2"
                      onClick={() => handleAttendMeeting(meeting.id)}
                    >
                      Save Attendance &amp; Notes
                    </Button>
                  </div>
                ))}
              </div>

              <h3 className="mt-6 text-sm font-semibold">Tasks</h3>
              <div className="mt-3 grid gap-3 md:grid-cols-2">
                {project.tasks.map((task) => (
                  <div
                    key={task.id}
                    className="rounded-xl border border-[var(--dg-border)] bg-[var(--dg-surface)] p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="neutral">{task.priority}</Badge>
                      <Badge variant="accent">{task.status}</Badge>
                    </div>
                    <div className="mt-2 text-sm font-medium">{task.title}</div>
                    <p className="mt-1 text-xs text-[var(--dg-text-secondary)]">
                      {task.description}
                    </p>
                    <div className="mt-3 flex gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => handleUpdateTask(task.id, "IN_PROGRESS")}
                      >
                        Start
                      </Button>
                      <Button size="sm" onClick={() => handleUpdateTask(task.id, "DONE")}>
                        Complete
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </SpatialPanel>
          </div>
        ))
      )}
    </div>
  );
}
