import { describe, expect, it } from "vitest";
import { achievementMetric, achievementProgress } from "../lib/achievements.js";
import { achievements } from "../lib/seedData.js";
import { CATEGORIES, categoryByKey } from "../lib/categories.js";

const user = {
  hoursWatched: 50,
  partiesHosted: 1,
  partiesJoined: 4,
  partyHours: 1.5,
  friendsCount: 5,
  categoriesWatched: ["music", "gaming", "coding"],
  reactionsCount: 51,
  subscriberCount: 12000,
  uploadsCount: 3,
  totalViews: 250000,
  bountiesFulfilled: 0,
};

describe("achievementMetric", () => {
  it("maps every catalog key to the stat it measures", () => {
    const byKey = Object.fromEntries(achievements.map((a) => [a.key, a]));
    expect(achievementMetric(user, byKey["hours-100"])).toBe(50);
    expect(achievementMetric(user, byKey["first-party"])).toBe(1);
    expect(achievementMetric(user, byKey["party-joiner"])).toBe(4);
    expect(achievementMetric(user, byKey["party-marathon"])).toBe(1.5);
    expect(achievementMetric(user, byKey["friends-5"])).toBe(5);
    expect(achievementMetric(user, byKey["explorer"])).toBe(3);
    expect(achievementMetric(user, byKey["reactor"])).toBe(51);
    expect(achievementMetric(user, byKey["subs-1m"])).toBe(12000);
    expect(achievementMetric(user, byKey["uploads-10"])).toBe(3);
    expect(achievementMetric(user, byKey["views-100k"])).toBe(250000);
  });

  it("is 0 for a missing user", () => {
    expect(achievementMetric(null, { key: "hours-100" })).toBe(0);
  });
});

describe("achievementProgress", () => {
  it("unlocks at the threshold and caps pct at 100", () => {
    const a = { key: "reactor", threshold: 50 };
    const { pct, unlocked } = achievementProgress(user, a);
    expect(unlocked).toBe(true);
    expect(pct).toBe(100);
  });

  it("reports partial progress below the threshold", () => {
    const a = { key: "hours-100", threshold: 100 };
    const { pct, unlocked } = achievementProgress(user, a);
    expect(unlocked).toBe(false);
    expect(pct).toBe(50);
  });

  it("every seed achievement has a usable threshold", () => {
    for (const a of achievements) expect(a.threshold).toBeGreaterThan(0);
  });
});

describe("categoryByKey", () => {
  it("matches keys, labels and label-style values", () => {
    expect(categoryByKey("music")?.key).toBe("music");
    expect(categoryByKey("Music")?.key).toBe("music");
    expect(categoryByKey("Science & Tech")?.key).toBe("science");
    expect(categoryByKey("nonsense-category")).toBeNull();
    expect(categoryByKey("")).toBeNull();
  });

  it("has unique keys", () => {
    const keys = CATEGORIES.map((c) => c.key);
    expect(new Set(keys).size).toBe(keys.length);
  });
});
