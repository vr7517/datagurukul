import { describe, expect, it } from "vitest";
import {
  AdminUpsertRubricRequestSchema,
  AiChatRequestSchema,
  ApiEnvSchema,
  AttendMeetingRequestSchema,
  DatasetPreviewQuerySchema,
  EnrollCareerRequestSchema,
  ExecuteCodeRequestSchema,
  JoinCompanyTeamRequestSchema,
  LoginRequestSchema,
  PublishPortfolioEntryRequestSchema,
  RegisterRequestSchema,
  SelectTechnologyRequestSchema,
  ServiceHealthSchema,
  StartSimulationRequestSchema,
  SubmitAssessmentRequestSchema,
  SubmitDeliverableRequestSchema,
  UpdateTaskStatusRequestSchema,
} from "./index";

describe("contracts", () => {
  it("validates a valid health payload", () => {
    const parsed = ServiceHealthSchema.parse({
      status: "ok",
      service: "api",
      version: "0.1.0",
      timestamp: new Date().toISOString(),
      checks: { database: "ok", redis: "ok" },
    });
    expect(parsed.status).toBe("ok");
  });

  it("applies defaults for ApiEnvSchema", () => {
    const env = ApiEnvSchema.parse({});
    expect(env.NODE_ENV).toBe("development");
    expect(env.API_PORT).toBe(4000);
    expect(env.LOG_LEVEL).toBe("info");
    expect(env.SESSION_TTL_HOURS).toBe(168);
  });

  it("validates RegisterRequestSchema and rejects short passwords", () => {
    const valid = RegisterRequestSchema.parse({
      email: "analyst@nexora.example",
      fullName: "Aarav Sharma",
      password: "strong-password-123",
      organizationSlug: "nexora-commerce",
    });
    expect(valid.email).toBe("analyst@nexora.example");

    expect(() =>
      RegisterRequestSchema.parse({
        email: "analyst@nexora.example",
        fullName: "A",
        password: "short",
      }),
    ).toThrow();
  });

  it("validates LoginRequestSchema", () => {
    const parsed = LoginRequestSchema.parse({
      email: "analyst@nexora.example",
      password: "strong-password-123",
    });
    expect(parsed.email).toBe("analyst@nexora.example");
  });

  it("validates Career Pathways request schemas", () => {
    const enroll = EnrollCareerRequestSchema.parse({ careerStreamSlug: "data-analyst" });
    expect(enroll.careerStreamSlug).toBe("data-analyst");

    const assessment = SubmitAssessmentRequestSchema.parse({
      careerStreamSlug: "data-analyst",
      answers: [{ questionId: "q1", selectedOption: "b" }],
    });
    expect(assessment.answers).toHaveLength(1);

    const join = JoinCompanyTeamRequestSchema.parse({
      companySlug: "nexora-commerce",
      teamSlug: "commercial-analytics",
    });
    expect(join.companySlug).toBe("nexora-commerce");

    expect(UpdateTaskStatusRequestSchema.parse({ status: "IN_PROGRESS" }).status).toBe("IN_PROGRESS");
    expect(AttendMeetingRequestSchema.parse({ notes: "Confirmed AOV hypothesis" }).notes).toContain(
      "AOV",
    );

    const preview = DatasetPreviewQuerySchema.parse({ limit: "20", offset: "0" });
    expect(preview.limit).toBe(20);

    const execReq = ExecuteCodeRequestSchema.parse({
      language: "SQL",
      code: "SELECT region, SUM(net_amount) AS revenue FROM orders GROUP BY region;",
    });
    expect(execReq.language).toBe("SQL");

    const techSel = SelectTechnologyRequestSchema.parse({
      projectId: "proj_1",
      technologySlug: "sql",
      choiceMode: "RECOMMENDED_CHOICE",
    });
    expect(techSel.choiceMode).toBe("RECOMMENDED_CHOICE");

    const simStart = StartSimulationRequestSchema.parse({ scenarioSlug: "nexora-revenue-decline" });
    expect(simStart.scenarioSlug).toBe("nexora-revenue-decline");

    const aiChat = AiChatRequestSchema.parse({
      personaRole: "SENIOR_ANALYST",
      message: "Should I join orders and refunds on order_id?",
    });
    expect(aiChat.personaRole).toBe("SENIOR_ANALYST");

    const deliverable = SubmitDeliverableRequestSchema.parse({
      projectId: "proj_nexora",
      technologySlug: "sql",
      executiveSummary:
        "Net revenue declined due to aggressive discount stacking and Apparel refund spikes.",
      findingsMarkdown:
        "Segmenting orders by category reveals 30% discount stacking in Apparel with 28% returns.",
      evidenceArtifacts: [
        { kind: "SQL_QUERY", title: "Regional Net Margin Query", reference: "run_123" },
      ],
      completionMinutes: 65,
    });
    expect(deliverable.completionMinutes).toBe(65);

    const portfolio = PublishPortfolioEntryRequestSchema.parse({
      projectId: "nexora-revenue-decline",
      title: "Nexora Revenue Decline Investigation",
      companyName: "Nexora Commerce",
      verifiedSummary:
        "Identified discount stacking and Apparel return spikes driving a 9% net revenue drop.",
      technologies: ["SQL", "Python"],
      isPublic: false,
    });
    expect(portfolio.isPublic).toBe(false);

    const rubric = AdminUpsertRubricRequestSchema.parse({
      slug: "nexora-v2",
      title: "Nexora V2",
      technicalWeight: 30,
      businessWeight: 25,
      outputWeight: 20,
      problemSolvingWeight: 15,
      communicationWeight: 10,
    });
    expect(rubric.technicalWeight).toBe(30);
  });
});
