export interface AssessmentQuestion {
  id: string;
  prompt: string;
  options: { id: string; label: string }[];
  correctOption: string;
}

export const DATA_ANALYST_QUESTIONS: AssessmentQuestion[] = [
  {
    id: "q1",
    prompt:
      "Order volume increased 18% MoM while net revenue dropped 9%. What is your first analytical check?",
    options: [
      { id: "a", label: "Rebuild the dashboard color palette" },
      { id: "b", label: "Segment average order value (AOV), discounts, and returns by region/category" },
      { id: "c", label: "Delete outlier orders without logging them" },
    ],
    correctOption: "b",
  },
  {
    id: "q2",
    prompt: "Which SQL clause filters aggregated revenue groups after GROUP BY?",
    options: [
      { id: "a", label: "WHERE" },
      { id: "b", label: "HAVING" },
      { id: "c", label: "ORDER BY" },
    ],
    correctOption: "b",
  },
  {
    id: "q3",
    prompt: "When joining orders and refunds tables, what prevents accidental revenue inflation?",
    options: [
      { id: "a", label: "Using a CROSS JOIN" },
      { id: "b", label: "Aggregating refunds per order_id before a LEFT JOIN" },
      { id: "c", label: "Ignoring duplicate order_id rows" },
    ],
    correctOption: "b",
  },
];

export function scoreAssessment(answers: { questionId: string; selectedOption: string }[]): {
  score: number;
  readinessLevel: "FOUNDATION" | "CORE" | "ACCELERATED";
  recommendedTrack: "GUIDED" | "STANDARD" | "CHALLENGE";
} {
  const answerMap = new Map(answers.map((a) => [a.questionId, a.selectedOption]));
  let correct = 0;
  for (const q of DATA_ANALYST_QUESTIONS) {
    if (answerMap.get(q.id) === q.correctOption) {
      correct += 1;
    }
  }
  const score = Math.round((correct / DATA_ANALYST_QUESTIONS.length) * 100);
  if (score >= 80) {
    return { score, readinessLevel: "ACCELERATED", recommendedTrack: "CHALLENGE" };
  }
  if (score >= 50) {
    return { score, readinessLevel: "CORE", recommendedTrack: "STANDARD" };
  }
  return { score, readinessLevel: "FOUNDATION", recommendedTrack: "GUIDED" };
}
