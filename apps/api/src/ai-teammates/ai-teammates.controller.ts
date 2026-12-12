import { Body, Controller, Get, Post, Req, Res, UseGuards } from "@nestjs/common";
import { AiChatRequestSchema } from "@datagurukul/contracts";
import type { Request, Response } from "express";
import { AuthGuard } from "../auth/auth.guard";
import type { AuthenticatedUser } from "../auth/auth.types";
import { parseWithSchema } from "../auth/zod-validation.pipe";
import { AiTeammatesService } from "./ai-teammates.service";

@Controller("ai")
export class AiTeammatesController {
  constructor(private readonly aiService: AiTeammatesService) {}

  @Get("personas")
  listPersonas() {
    return this.aiService.listPersonas();
  }

  @Post("chat")
  @UseGuards(AuthGuard)
  chat(@Req() req: Request & { user: AuthenticatedUser }, @Body() body: unknown) {
    const input = parseWithSchema(AiChatRequestSchema, body);
    return this.aiService.chat(req.user.id, req.user.organizationId, input);
  }

  @Post("chat/stream")
  @UseGuards(AuthGuard)
  async streamChat(
    @Req() req: Request & { user: AuthenticatedUser },
    @Body() body: unknown,
    @Res() res: Response,
  ) {
    const input = parseWithSchema(AiChatRequestSchema, body);
    const result = await this.aiService.chat(req.user.id, req.user.organizationId, input);

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    const words = result.reply.split(" ");
    for (const word of words) {
      res.write(`data: ${JSON.stringify({ token: `${word} ` })}\n\n`);
    }
    res.write(`data: ${JSON.stringify({ done: true, sessionId: result.sessionId })}\n\n`);
    res.end();
  }
}
