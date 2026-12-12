import { Module } from "@nestjs/common";
import { AdminModule } from "./admin/admin.module";
import { AiTeammatesModule } from "./ai-teammates/ai-teammates.module";
import { AuditModule } from "./audit/audit.module";
import { AuthModule } from "./auth/auth.module";
import { CareersModule } from "./careers/careers.module";
import { CompaniesModule } from "./companies/companies.module";
import { DataRoomModule } from "./data-room/data-room.module";
import { EvaluationsModule } from "./evaluations/evaluations.module";
import { HealthController } from "./health/health.controller";
import { MeetingsModule } from "./meetings/meetings.module";
import { NotificationsModule } from "./notifications/notifications.module";
import { PortfolioModule } from "./portfolio/portfolio.module";
import { PrismaModule } from "./prisma/prisma.module";
import { ProjectsModule } from "./projects/projects.module";
import { SimulationsModule } from "./simulations/simulations.module";
import { UsersModule } from "./users/users.module";
import { WorkspaceModule } from "./workspace/workspace.module";

@Module({
  imports: [
    PrismaModule,
    AuditModule,
    NotificationsModule,
    AuthModule,
    UsersModule,
    CareersModule,
    CompaniesModule,
    ProjectsModule,
    MeetingsModule,
    DataRoomModule,
    WorkspaceModule,
    SimulationsModule,
    AiTeammatesModule,
    EvaluationsModule,
    PortfolioModule,
    AdminModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
