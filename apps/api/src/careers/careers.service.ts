import { Injectable, NotFoundException } from "@nestjs/common";
import type {
  SubmitAssessmentRequest,
  UpdatePathwayProgressRequest,
} from "@datagurukul/contracts";
import { AuditService } from "../audit/audit.service";
import { PrismaService } from "../prisma/prisma.service";
import { DATA_ANALYST_QUESTIONS, scoreAssessment } from "./careers.seed";

@Injectable()
export class CareersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async listStreams() {
    const streams = await this.prisma.careerStream.findMany({
      where: { isPublished: true },
      include: {
        skills: { include: { skill: true } },
        steps: { orderBy: { orderIndex: "asc" } },
      },
      orderBy: { createdAt: "asc" },
    });

    return streams.map((stream) => ({
      id: stream.id,
      slug: stream.slug,
      title: stream.title,
      description: stream.description,
      skills: stream.skills.map((item) => ({
        slug: item.skill.slug,
        name: item.skill.name,
        category: item.skill.category,
        targetLevel: item.targetLevel,
      })),
      steps: stream.steps,
    }));
  }

  async getStreamBySlug(slug: string) {
    const stream = await this.prisma.careerStream.findUnique({
      where: { slug },
      include: {
        skills: { include: { skill: true } },
        steps: { orderBy: { orderIndex: "asc" } },
      },
    });
    if (!stream) {
      throw new NotFoundException(`Career stream "${slug}" not found`);
    }
    return {
      id: stream.id,
      slug: stream.slug,
      title: stream.title,
      description: stream.description,
      skills: stream.skills.map((item) => ({
        slug: item.skill.slug,
        name: item.skill.name,
        category: item.skill.category,
        targetLevel: item.targetLevel,
      })),
      steps: stream.steps,
    };
  }

  getAssessmentQuestions(slug: string) {
    if (slug !== "data-analyst") {
      throw new NotFoundException(`No assessment configured for "${slug}"`);
    }
    return DATA_ANALYST_QUESTIONS.map(({ id, prompt, options }) => ({
      id,
      prompt,
      options,
    }));
  }

  async enrollUser(userId: string, organizationId: string | null, careerStreamSlug: string) {
    const stream = await this.prisma.careerStream.findUnique({ where: { slug: careerStreamSlug } });
    if (!stream) {
      throw new NotFoundException(`Career stream "${careerStreamSlug}" not found`);
    }

    const enrollment = await this.prisma.userCareerEnrollment.upsert({
      where: { userId_careerStreamId: { userId, careerStreamId: stream.id } },
      update: {},
      create: {
        userId,
        careerStreamId: stream.id,
        status: "ACTIVE",
        recommendedTrack: "STANDARD",
        progressPercent: 0,
      },
    });

    await this.audit.record({
      actorId: userId,
      organizationId,
      action: "CAREER_ENROLLED",
      resourceType: "CareerStream",
      resourceId: stream.id,
    });

    return enrollment;
  }

  async submitAssessment(
    userId: string,
    organizationId: string | null,
    input: SubmitAssessmentRequest,
  ) {
    const stream = await this.prisma.careerStream.findUnique({ where: { slug: input.careerStreamSlug } });
    if (!stream) {
      throw new NotFoundException(`Career stream "${input.careerStreamSlug}" not found`);
    }

    const evaluation = scoreAssessment(input.answers);
    const [assessment, enrollment] = await this.prisma.$transaction([
      this.prisma.careerAssessment.create({
        data: {
          userId,
          careerStreamId: stream.id,
          score: evaluation.score,
          readinessLevel: evaluation.readinessLevel,
          recommendedTrack: evaluation.recommendedTrack,
          answers: input.answers,
        },
      }),
      this.prisma.userCareerEnrollment.upsert({
        where: { userId_careerStreamId: { userId, careerStreamId: stream.id } },
        update: { recommendedTrack: evaluation.recommendedTrack },
        create: {
          userId,
          careerStreamId: stream.id,
          recommendedTrack: evaluation.recommendedTrack,
          status: "ACTIVE",
          progressPercent: 0,
        },
      }),
    ]);

    await this.audit.record({
      actorId: userId,
      organizationId,
      action: "CAREER_ASSESSMENT_SUBMITTED",
      resourceType: "CareerAssessment",
      resourceId: assessment.id,
      metadata: { score: evaluation.score, recommendedTrack: evaluation.recommendedTrack },
    });

    return { assessment, enrollment };
  }

  async getMyPathways(userId: string) {
    return this.prisma.userCareerEnrollment.findMany({
      where: { userId },
      include: {
        careerStream: {
          include: {
            steps: { orderBy: { orderIndex: "asc" } },
          },
        },
      },
      orderBy: { updatedAt: "desc" },
    });
  }

  async completeStep(userId: string, input: UpdatePathwayProgressRequest) {
    const stream = await this.prisma.careerStream.findUnique({
      where: { slug: input.careerStreamSlug },
      include: { steps: true },
    });
    if (!stream) {
      throw new NotFoundException(`Career stream "${input.careerStreamSlug}" not found`);
    }

    const enrollment = await this.prisma.userCareerEnrollment.findUnique({
      where: { userId_careerStreamId: { userId, careerStreamId: stream.id } },
    });
    if (!enrollment) {
      throw new NotFoundException("User is not enrolled in this career stream");
    }

    const nextSteps = Array.from(new Set([...enrollment.completedStepIds, input.completedStepId]));
    const totalSteps = Math.max(stream.steps.length, 1);
    const progressPercent = Math.min(100, Math.round((nextSteps.length / totalSteps) * 100));

    return this.prisma.userCareerEnrollment.update({
      where: { id: enrollment.id },
      data: {
        completedStepIds: nextSteps,
        progressPercent,
        status: progressPercent === 100 ? "COMPLETED" : "ACTIVE",
      },
    });
  }
}
