import { Module } from "@nestjs/common";
import { AuthController } from "./auth.controller";
import { AuthGuard } from "./auth.guard";
import { AuthService } from "./auth.service";
import { RolesGuard } from "./roles.guard";
import { TenantGuard } from "./tenant.guard";

@Module({
  controllers: [AuthController],
  providers: [AuthService, AuthGuard, RolesGuard, TenantGuard],
  exports: [AuthService, AuthGuard, RolesGuard, TenantGuard],
})
export class AuthModule {}
