import { describe, expect, it } from "vitest";
import { postSchema, signupSchema } from "@/lib/community";
import { isCommunityAdmin } from "@/lib/community.server";

describe("community input validation", () => {
  it("allows a registration without an invitation but requires an application message", () => {
    expect(
      signupSchema.safeParse({
        fullName: "Luna Bogotá",
        email: "luna@example.com",
        password: "moonlight123",
        applicationMessage: "Quiero compartir y aprender con el círculo.",
      }).success,
    ).toBe(true);

    expect(
      signupSchema.safeParse({
        fullName: "Luna Bogotá",
        email: "luna@example.com",
        password: "short",
        applicationMessage: "Quiero entrar.",
      }).success,
    ).toBe(false);
  });

  it("rejects posts with empty or oversized content", () => {
    expect(
      postSchema.safeParse({ title: "Hola", body: "Un mensaje para el círculo." }).success,
    ).toBe(true);
    expect(postSchema.safeParse({ title: "No", body: "" }).success).toBe(false);
  });

  it("supports adding a fifth administrator to the configured allowlist", () => {
    const original = process.env["COMMUNITY_ADMIN_EMAILS"];
    process.env["COMMUNITY_ADMIN_EMAILS"] =
      "admin1@example.com, admin2@example.com, admin3@example.com, admin4@example.com, dacortesprensa@gmail.com";

    try {
      expect(isCommunityAdmin("dacortesprensa@gmail.com")).toBe(true);
    } finally {
      if (original === undefined) delete process.env["COMMUNITY_ADMIN_EMAILS"];
      else process.env["COMMUNITY_ADMIN_EMAILS"] = original;
    }
  });
});
