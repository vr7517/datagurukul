import { NextResponse } from "next/server";
import { ServiceHealthSchema } from "@datagurukul/contracts";

export async function GET() {
  const payload = ServiceHealthSchema.parse({
    status: "ok",
    service: "web",
    version: "0.1.0",
    timestamp: new Date().toISOString(),
  });

  return NextResponse.json(payload);
}
