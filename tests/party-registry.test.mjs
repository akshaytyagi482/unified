import { describe, expect, it } from "vitest";
import { filterPublicPartyEntries } from "../lib/redis.js";

describe("public party registry filtering", () => {
  it("keeps fresh rooms with members and orders the most populated first", () => {
    const now = 1_800_000_000_000;
    const parties = filterPublicPartyEntries([
      JSON.stringify({ partyId: "a", members: 2, updatedAt: now - 1000 }),
      { partyId: "b", members: 5, updatedAt: now - 2000 },
      { partyId: "c", members: 0, updatedAt: now - 500 },
      { partyId: "d", members: 4, updatedAt: now - 700_000 },
      "not-json",
    ], { now, maxAgeMs: 600_000 });

    expect(parties.map(({ partyId }) => partyId)).toEqual(["b", "a"]);
  });

  it("honors the result limit", () => {
    const now = 1_800_000_000_000;
    const entries = [1, 2, 3].map((members) => ({ members, updatedAt: now }));
    expect(filterPublicPartyEntries(entries, { now, limit: 2 })).toHaveLength(2);
  });
});
