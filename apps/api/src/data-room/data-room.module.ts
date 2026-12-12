import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { DataRoomController } from "./data-room.controller";
import { DataRoomService } from "./data-room.service";

@Module({
  imports: [AuthModule],
  controllers: [DataRoomController],
  providers: [DataRoomService],
  exports: [DataRoomService],
})
export class DataRoomModule {}
