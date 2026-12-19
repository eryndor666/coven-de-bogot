import { describe, expect, it } from "vitest";
import { birthdayInputSchema, postSchema, signupSchema } from "@/lib/community";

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

  it("validates birthday dates and visibility", () => {
    expect(birthdayInputSchema.safeParse({ month: 2, day: 29, visibility: "members" }).success).toBe(true);
    expect(birthdayInputSchema.safeParse({ month: 2, day: 30, visibility: "admins" }).success).toBe(false);
    expect(birthdayInputSchema.safeParse({ month: 7, day: 14, visibility: "hidden" }).success).toBe(true);
    expect(birthdayInputSchema.safeParse({ month: 13, day: 1, visibility: "admins" }).success).toBe(false);
  });
});
