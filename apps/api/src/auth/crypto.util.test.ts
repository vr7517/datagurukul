import { describe, expect, it } from "vitest";
import {
  hashPassword,
  hashToken,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from "./crypto.util";

describe("crypto.util", () => {
  it("hashes and verifies passwords with scrypt", async () => {
    const hash = await hashPassword("NexoraAnalyst!2026");
    expect(hash).toContain(":");
    expect(await verifyPassword("NexoraAnalyst!2026", hash)).toBe(true);
    expect(await verifyPassword("wrong-password", hash)).toBe(false);
  });

  it("signs, verifies, and rejects tampered or expired JWTs", () => {
    const secret = "test-secret-with-sufficient-length";
    const token = signSessionToken(
      {
        sub: "user_1",
        sid: "sess_1",
        role: "LEARNER",
        orgId: "org_1",
        exp: Math.floor(Date.now() / 1000) + 3600,
      },
      secret,
    );

    const parsed = verifySessionToken(token, secret);
    expect(parsed?.sub).toBe("user_1");
    expect(verifySessionToken(`${token}tampered`, secret)).toBeNull();

    const expired = signSessionToken(
      {
        sub: "user_1",
        sid: "sess_1",
        role: "LEARNER",
        orgId: null,
        exp: Math.floor(Date.now() / 1000) - 10,
      },
      secret,
    );
    expect(verifySessionToken(expired, secret)).toBeNull();
    expect(hashToken("abc")).toHaveLength(64);
  });
});
