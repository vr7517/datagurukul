import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { AiTeammatesController } from "./ai-teammates.controller";
import { AiTeammatesService } from "./ai-teammates.service";

@Module({
  imports: [AuthModule],
  controllers: [AiTeammatesController],
  providers: [AiTeammatesService],
  exports: [AiTeammatesService],
})
export class AiTeammatesModule {}
