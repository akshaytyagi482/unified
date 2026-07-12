import { describe, expect, it } from "vitest";
import { isBlockedBetween, isBanned } from "../lib/blocks.js";
import { blocksFor, runtimeBans } from "../lib/runtimeStore.js";

// With no MONGODB_URI, connectDB() returns null and the runtime fallback is
// exercised — the same code path dev mode uses.

describe("isBlockedBetween (runtime fallback)", () => {
  it("is false for strangers", async () => {
    expect(await isBlockedBetween("alice", "bob")).toBe(false);
  });

  it("blocks in the direction set", async () => {
    blocksFor("alice").add("bob");
    expect(await isBlockedBetween("alice", "bob")).toBe(true);
  });

  it("blocks in the reverse direction too", async () => {
    expect(await isBlockedBetween("bob", "alice")).toBe(true);
  });

  it("never blocks self or empty handles", async () => {
    expect(await isBlockedBetween("alice", "alice")).toBe(false);
    expect(await isBlockedBetween("", "bob")).toBe(false);
    expect(await isBlockedBetween("alice", null)).toBe(false);
  });
});

describe("isBanned (runtime fallback)", () => {
  it("is false by default and true once suspended", async () => {
    expect(await isBanned("mallory")).toBe(false);
    runtimeBans.add("mallory");
    expect(await isBanned("mallory")).toBe(true);
    runtimeBans.delete("mallory");
    expect(await isBanned("mallory")).toBe(false);
  });

  it("is false for empty handles", async () => {
    expect(await isBanned("")).toBe(false);
    expect(await isBanned(null)).toBe(false);
  });
});
