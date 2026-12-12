import { Module } from "@nestjs/common";
import { AuditModule } from "./audit/audit.module";
import { AuthModule } from "./auth/auth.module";
import { CareersModule } from "./careers/careers.module";
import { CompaniesModule } from "./companies/companies.module";
import { HealthController } from "./health/health.controller";
import { PrismaModule } from "./prisma/prisma.module";
import { UsersModule } from "./users/users.module";

@Module({
  imports: [PrismaModule, AuditModule, AuthModule, UsersModule, CareersModule, CompaniesModule],
  controllers: [HealthController],
})
export class AppModule {}
