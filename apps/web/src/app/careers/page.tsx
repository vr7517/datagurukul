"use client";

import * as React from "react";
import type { CareerStreamSummary } from "@datagurukul/contracts";
import { Badge, Button, SpatialPanel, StateView } from "@datagurukul/ui";
import { apiRequest } from "@/lib/api-client";

interface AssessmentQuestion {
  id: string;
  prompt: string;
  options: { id: string; label: string }[];
}

interface AssessmentResult {
  assessment: { score: number; readinessLevel: string; recommendedTrack: string };
}

export default function CareersPage() {
  const [streams, setStreams] = React.useState<CareerStreamSummary[]>([]);
  const [questions, setQuestions] = React.useState<AssessmentQuestion[]>([]);
  const [answers, setAnswers] = React.useState<Record<string, string>>({});
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [result, setResult] = React.useState<AssessmentResult | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    Promise.all([
      apiRequest<CareerStreamSummary[]>("/careers/streams"),
      apiRequest<{ questions: AssessmentQuestion[] }>("/careers/streams/data-analyst/assessment"),
    ])
      .then(([streamList, assessmentRes]) => {
        if (!active) return;
        setStreams(streamList);
        setQuestions(assessmentRes.questions);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to load career pathways.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleSubmitAssessment(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const payload = Object.entries(answers).map(([questionId, selectedOption]) => ({
        questionId,
        selectedOption,
      }));
      const res = await apiRequest<AssessmentResult>("/careers/assessment", {
        method: "POST",
        body: JSON.stringify({ careerStreamSlug: "data-analyst", answers: payload }),
      });
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit assessment.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <StateView kind="loading" title="Loading Career Pathways" description="Fetching streams..." />;
  }

  return (
    <div className="space-y-6">
      <SpatialPanel elevated className="p-8">
        <Badge variant="accent">Career Pathways</Badge>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight">Select Your Career Stream</h1>
        <p className="mt-2 max-w-2xl text-sm text-[var(--dg-text-secondary)]">
          Start with the Data Analyst stream, complete the initial diagnostic, and enter the Nexora
          Commerce Revenue Decline Investigation simulation on your recommended track.
        </p>
      </SpatialPanel>

      {error ? <StateView kind="error" title="Pathway Notice" description={error} /> : null}

      {streams.length === 0 ? (
        <StateView
          kind="empty"
          title="No Published Streams Yet"
          description="Connect the API and database to load the Data Analyst stream catalogue."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {streams.map((stream) => (
            <SpatialPanel key={stream.id} className="p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold">{stream.title}</h2>
                <Badge variant="neutral">{stream.skills.length} Skills</Badge>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[var(--dg-text-secondary)]">
                {stream.description}
              </p>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {stream.skills.map((skill) => (
                  <Badge key={skill.slug} variant="accent">
                    {skill.name}
                  </Badge>
                ))}
              </div>
            </SpatialPanel>
          ))}
        </div>
      )}

      {questions.length > 0 ? (
        <SpatialPanel className="p-6">
          <h2 className="text-base font-semibold">Initial Readiness Assessment — Data Analyst</h2>
          <form onSubmit={handleSubmitAssessment} className="mt-4 space-y-5">
            {questions.map((q, idx) => (
              <fieldset key={q.id} className="space-y-2">
                <legend className="text-sm font-medium">
                  {idx + 1}. {q.prompt}
                </legend>
                <div className="space-y-1.5">
                  {q.options.map((opt) => (
                    <label
                      key={opt.id}
                      className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[var(--dg-border)] bg-[var(--dg-bg)] px-3 py-2 text-xs"
                    >
                      <input
                        type="radio"
                        name={q.id}
                        value={opt.id}
                        checked={answers[q.id] === opt.id}
                        onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: opt.id }))}
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}

            {result ? (
              <StateView
                kind="success"
                title={`Assessment Complete (${result.assessment.score}%)`}
                description={`Readiness: ${result.assessment.readinessLevel} · Recommended Track: ${result.assessment.recommendedTrack}`}
              />
            ) : null}

            <Button
              type="submit"
              disabled={submitting || Object.keys(answers).length < questions.length}
            >
              {submitting ? "Evaluating..." : "Submit Assessment"}
            </Button>
          </form>
        </SpatialPanel>
      ) : null}
    </div>
  );
}
