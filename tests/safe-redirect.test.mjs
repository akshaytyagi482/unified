import { describe, expect, it } from "vitest";
import { safeNextPath } from "../lib/safeRedirect.js";

describe("safeNextPath", () => {
  it("keeps local paths with query strings and hashes", () => {
    expect(safeNextPath("/history?filter=week#recent")).toBe("/history?filter=week#recent");
  });

  it.each([
    "https://evil.example",
    "//evil.example/path",
    "/\\evil.example",
    "/login",
    "/api/auth/logout",
    "not-a-path",
  ])("falls back for unsafe destinations (%s)", (candidate) => {
    expect(safeNextPath(candidate, "/home")).toBe("/home");
  });
});
