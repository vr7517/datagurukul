import type { SubmitDeliverableRequest } from "@datagurukul/contracts";

export const DEFAULT_RUBRIC_WEIGHTS = {
  technical: 30,
  business: 25,
  output: 20,
  problemSolving: 15,
  communication: 10,
} as const;

export interface RubricEvaluationScores {
  technicalScore: number;
  businessScore: number;
  outputScore: number;
  problemSolvingScore: number;
  communicationScore: number;
  weightedScore: number;
  efficiencyMinutes: number;
  confidenceScore: number;
  evidenceCount: number;
  reviewerFeedback: string;
}

export function evaluateSubmissionAgainstRubric(
  input: SubmitDeliverableRequest,
  priorEvaluationCount: number,
): RubricEvaluationScores {
  const textCombined = `${input.executiveSummary} ${input.findingsMarkdown}`.toLowerCase();
  const artifactCount = input.evidenceArtifacts.length;

  const hasDiscountInsight = textCombined.includes("discount");
  const hasRefundInsight = textCombined.includes("refund") || textCombined.includes("return");
  const hasSegmentInsight =
    textCombined.includes("category") || textCombined.includes("region") || textCombined.includes("aov");

  const technicalScore = Math.min(100, 55 + artifactCount * 15 + (hasSegmentInsight ? 15 : 0));
  const businessScore = Math.min(
    100,
    50 + (hasDiscountInsight ? 25 : 0) + (hasRefundInsight ? 25 : 0),
  );
  const outputScore = Math.min(100, 60 + Math.min(4, artifactCount) * 10);
  const problemSolvingScore = Math.min(
    100,
    55 + (hasDiscountInsight && hasRefundInsight ? 30 : 10) + (hasSegmentInsight ? 15 : 0),
  );
  const communicationScore = Math.min(
    100,
    input.executiveSummary.length >= 80 ? 85 : 65,
  );

  const weightedScore = Number(
    (
      (technicalScore * DEFAULT_RUBRIC_WEIGHTS.technical +
        businessScore * DEFAULT_RUBRIC_WEIGHTS.business +
        outputScore * DEFAULT_RUBRIC_WEIGHTS.output +
        problemSolvingScore * DEFAULT_RUBRIC_WEIGHTS.problemSolving +
        communicationScore * DEFAULT_RUBRIC_WEIGHTS.communication) /
      100
    ).toFixed(2),
  );

  // Never infer high expertise from a single attempt: confidence scales with repeated evidence.
  const totalEvidenceObservations = priorEvaluationCount + artifactCount;
  const confidenceScore = Number(Math.min(0.95, 0.35 + totalEvidenceObservations * 0.12).toFixed(2));

  const feedbackParts: string[] = [];
  if (hasDiscountInsight && hasRefundInsight) {
    feedbackParts.push("Strong root-cause identification linking discount stacking and refund drivers.");
  } else {
    feedbackParts.push("Consider quantifying both discount depth and refund impact by segment.");
  }
  feedbackParts.push(
    `Captured ${artifactCount} supporting evidence artifact(s) in ${input.completionMinutes} min (tracked separately from proficiency).`,
  );

  return {
    technicalScore,
    businessScore,
    outputScore,
    problemSolvingScore,
    communicationScore,
    weightedScore,
    efficiencyMinutes: input.completionMinutes,
    confidenceScore,
    evidenceCount: artifactCount,
    reviewerFeedback: feedbackParts.join(" "),
  };
}
