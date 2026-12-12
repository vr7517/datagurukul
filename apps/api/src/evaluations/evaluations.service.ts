import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import type { SubmitDeliverableRequest } from "@datagurukul/contracts";
import { AuditService } from "../audit/audit.service";
import { NotificationsService } from "../notifications/notifications.service";
import { PrismaService } from "../prisma/prisma.service";
import { evaluateSubmissionAgainstRubric } from "./rubric-scorer";

@Injectable()
export class EvaluationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
  ) {}

  async submitAndEvaluate(
    userId: string,
    organizationId: string | null,
    input: SubmitDeliverableRequest,
  ) {
    const rubric = await this.prisma.rubric.upsert({
      where: { slug: "nexora-data-analyst-v1" },
      update: {},
      create: {
        slug: "nexora-data-analyst-v1",
        title: "Data Analyst Investigation Rubric",
        technicalWeight: 30,
        businessWeight: 25,
        outputWeight: 20,
        problemSolvingWeight: 15,
        communicationWeight: 10,
      },
    });

    const priorCount = await this.prisma.evaluationRun.count({ where: { userId } });
    const scored = evaluateSubmissionAgainstRubric(input, priorCount);

    const submission = await this.prisma.deliverableSubmission.create({
      data: {
        userId,
        projectId: input.projectId,
        technologySlug: input.technologySlug,
        executiveSummary: input.executiveSummary,
        findingsMarkdown: input.findingsMarkdown,
        evidenceArtifacts: input.evidenceArtifacts as unknown as Prisma.InputJsonValue,
        completionMinutes: input.completionMinutes,
      },
    });

    const run = await this.prisma.evaluationRun.create({
      data: {
        userId,
        submissionId: submission.id,
        rubricId: rubric.id,
        status: "COMPLETED",
        result: {
          create: {
            technicalScore: scored.technicalScore,
            businessScore: scored.businessScore,
            outputScore: scored.outputScore,
            problemSolvingScore: scored.problemSolvingScore,
            communicationScore: scored.communicationScore,
            weightedScore: scored.weightedScore,
            efficiencyMinutes: scored.efficiencyMinutes,
            confidenceScore: scored.confidenceScore,
            evidenceCount: scored.evidenceCount,
            reviewerFeedback: scored.reviewerFeedback,
          },
        },
      },
      include: { result: true, rubric: true, submission: true },
    });

    await this.audit.record({
      actorId: userId,
      organizationId,
      action: "DELIVERABLE_EVALUATED",
      resourceType: "EvaluationRun",
      resourceId: run.id,
      metadata: {
        weightedScore: scored.weightedScore,
        efficiencyMinutes: scored.efficiencyMinutes,
        confidenceScore: scored.confidenceScore,
      },
    });

    await this.notifications.notifyUser(
      userId,
      "Evaluation Ready",
      `Your deliverable scored ${scored.weightedScore}% (confidence ${scored.confidenceScore}).`,
      "EVALUATION",
    );

    return run;
  }

  async getMyEvaluations(userId: string) {
    return this.prisma.evaluationRun.findMany({
      where: { userId },
      include: {
        result: true,
        rubric: true,
        submission: true,
      },
      orderBy: { createdAt: "desc" },
    });
  }
}
