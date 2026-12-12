export interface LlmMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface LlmAdapter {
  readonly providerName: string;
  generate(messages: LlmMessage[]): Promise<{ content: string; model: string }>;
}

export class MockLlmAdapter implements LlmAdapter {
  readonly providerName = "mock";

  async generate(messages: LlmMessage[]) {
    const last = messages[messages.length - 1]?.content ?? "";
    return {
      content: `[mock-ai] Acknowledged: ${last.slice(0, 80)}`,
      model: "mock-v1",
    };
  }
}
