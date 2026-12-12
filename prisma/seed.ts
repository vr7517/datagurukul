import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // 1. Career Stream: Data Analyst
  const dataAnalyst = await prisma.careerStream.upsert({
    where: { slug: "data-analyst" },
    update: {},
    create: {
      slug: "data-analyst",
      title: "Data Analyst",
      description:
        "Investigate business metrics, clean and query datasets with SQL/Python, and present evidence-backed recommendations.",
      isPublished: true,
    },
  });

  const skills = [
    { slug: "sql-analytics", name: "SQL Analytics", category: "Technical" },
    { slug: "python-wrangling", name: "Python Data Wrangling", category: "Technical" },
    { slug: "business-reasoning", name: "Business Root-Cause Reasoning", category: "Domain" },
    { slug: "data-visualization", name: "Data Visualization", category: "Communication" },
  ];

  for (const s of skills) {
    const skill = await prisma.skill.upsert({
      where: { slug: s.slug },
      update: {},
      create: s,
    });
    await prisma.careerStreamSkill.upsert({
      where: { careerStreamId_skillId: { careerStreamId: dataAnalyst.id, skillId: skill.id } },
      update: {},
      create: { careerStreamId: dataAnalyst.id, skillId: skill.id, targetLevel: 3 },
    });
  }

  // 2. Virtual Company: Nexora Commerce
  const nexora = await prisma.virtualCompany.upsert({
    where: { slug: "nexora-commerce" },
    update: {},
    create: {
      slug: "nexora-commerce",
      name: "Nexora Commerce",
      industry: "E-Commerce & Retail",
      summary:
        "Fast-growing multi-category online retailer experiencing rising order volume alongside declining net revenue.",
      isPublished: true,
    },
  });

  const team = await prisma.virtualTeam.upsert({
    where: { companyId_slug: { companyId: nexora.id, slug: "commercial-analytics" } },
    update: {},
    create: {
      companyId: nexora.id,
      slug: "commercial-analytics",
      name: "Commercial Analytics",
      department: "Revenue & Growth",
      mission: "Diagnose margin, pricing, discount, and return drivers across regions and categories.",
    },
  });

  // 3. Project & Kickoff Meeting
  const project = await prisma.project.upsert({
    where: { companyId_slug: { companyId: nexora.id, slug: "revenue-decline-investigation" } },
    update: {},
    create: {
      companyId: nexora.id,
      slug: "revenue-decline-investigation",
      title: "Revenue Decline Investigation",
      brief: "Order volume is increasing, yet net revenue is declining. Identify root causes and present actionable fixes.",
    },
  });

  const existingMeetings = await prisma.meeting.count({ where: { projectId: project.id } });
  if (existingMeetings === 0) {
    await prisma.meeting.create({
      data: {
        projectId: project.id,
        title: "Manager Kickoff: Q3 Revenue Decline",
        meetingType: "KICKOFF",
        agenda: [
          "Review Q3 order volume vs. net revenue divergence",
          "Align on Data Room datasets (orders, refunds)",
          "Confirm deliverable deadline and executive readout format",
        ],
        scheduledAt: new Date(),
      },
    });
  }

  // 4. Datasets
  const ordersDataset = await prisma.dataset.upsert({
    where: { companyId_slug: { companyId: nexora.id, slug: "orders" } },
    update: {},
    create: {
      companyId: nexora.id,
      slug: "orders",
      name: "Nexora Orders",
      description: "Order-level gross, discount, and net revenue records across regions.",
    },
  });

  await prisma.datasetVersion.upsert({
    where: { datasetId_versionNumber: { datasetId: ordersDataset.id, versionNumber: 1 } },
    update: {},
    create: {
      datasetId: ordersDataset.id,
      versionNumber: 1,
      format: "CSV",
      storageKey: "nexora/orders/v1.csv",
      checksumSha256: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
      rowCount: 5,
      sizeBytes: 340,
      schemaColumns: [
        { name: "order_id", dataType: "string", nullable: false, description: "Unique order ID" },
        { name: "region", dataType: "string", nullable: false, description: "Sales region" },
        { name: "category", dataType: "string", nullable: false, description: "Product category" },
        { name: "gross_amount", dataType: "decimal", nullable: false, description: "Pre-discount total" },
        { name: "discount_amount", dataType: "decimal", nullable: false, description: "Applied discount" },
        { name: "net_amount", dataType: "decimal", nullable: false, description: "Net revenue" },
      ],
      sampleRows: [
        { order_id: "ORD-1001", region: "North", category: "Electronics", gross_amount: 420, discount_amount: 20, net_amount: 400 },
        { order_id: "ORD-1002", region: "West", category: "Apparel", gross_amount: 180, discount_amount: 45, net_amount: 135 },
        { order_id: "ORD-1003", region: "South", category: "Home", gross_amount: 250, discount_amount: 75, net_amount: 175 },
        { order_id: "ORD-1004", region: "East", category: "Apparel", gross_amount: 140, discount_amount: 56, net_amount: 84 },
        { order_id: "ORD-1005", region: "West", category: "Electronics", gross_amount: 390, discount_amount: 117, net_amount: 273 },
      ],
    },
  });

  // 5. Technologies
  const techs = [
    { slug: "sql", name: "SQL (DuckDB)", category: "Analysis", executionMode: "NATIVE_WORKSPACE" as const, description: "In-browser SQL workbench", isRecommended: true },
    { slug: "python", name: "Python (Pandas/Polars)", category: "Analysis", executionMode: "NATIVE_WORKSPACE" as const, description: "Restricted Python sandbox", isRecommended: true },
    { slug: "power-bi", name: "Power BI", category: "Visualization", executionMode: "GUIDED_SIMULATION" as const, description: "Guided BI deliverable exchange", isRecommended: false },
    { slug: "tableau", name: "Tableau", category: "Visualization", executionMode: "GUIDED_SIMULATION" as const, description: "Guided BI deliverable exchange", isRecommended: false },
  ];
  for (const t of techs) {
    await prisma.technology.upsert({ where: { slug: t.slug }, update: {}, create: t });
  }

  // 6. Scenario: Nexora Revenue Decline
  const scenario = await prisma.scenario.upsert({
    where: { slug: "nexora-revenue-decline" },
    update: {},
    create: {
      slug: "nexora-revenue-decline",
      title: "Revenue Decline Investigation",
      companySlug: "nexora-commerce",
      careerSlug: "data-analyst",
      description: "Investigate why Nexora Commerce revenue declined despite increasing order volume.",
    },
  });

  await prisma.scenarioVersion.upsert({
    where: { scenarioId_versionNumber: { scenarioId: scenario.id, versionNumber: 1 } },
    update: {},
    create: {
      scenarioId: scenario.id,
      versionNumber: 1,
      stages: [
        "Company Onboarding",
        "Manager Kickoff",
        "Data Room Exploration",
        "Root-Cause Investigation",
        "Unexpected Business Requirement",
        "Deliverable & Presentation",
        "Evaluation & Portfolio",
      ],
      unexpectedRequirements: [
        {
          id: "ur-cfo-margin",
          triggerAtStage: 4,
          title: "CFO Urgent Request: Refund-Adjusted Net Margin by Category",
          description: "Quantify discount stacking and Apparel return rates before the executive readout.",
        },
      ],
      isPublished: true,
    },
  });

  console.log("Seeded Nexora Commerce MVP scenario:", {
    career: dataAnalyst.slug,
    company: nexora.slug,
    team: team.slug,
    project: project.slug,
    scenario: scenario.slug,
  });
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
