/**
 * Ephemeral in-process stores so the social features work end-to-end during
 * local development with NO database attached. They live only in the running
 * Node process. In production the same code paths read/write MongoDB instead.
 */
export const runtimeUploads = []; // added videos (newest first)

// Clubs created in dev, plus per-club membership/threads/fanArt overlays keyed by slug.
export const runtimeClubs = [];
export const runtimeClubState = new Map(); // slug -> { members:Set<handle>, threads:[], fanArt:[] }
export function clubState(slug) {
  if (!runtimeClubState.has(slug)) runtimeClubState.set(slug, { members: new Set(), threads: [], fanArt: [] });
  return runtimeClubState.get(slug);
}

// Chat conversations in dev. Seeded once so the UI isn't empty.
export const runtimeThreads = [];
let seeded = false;
export function seedThreadsOnce(myHandle = "you") {
  if (seeded) return;
  seeded = true;
  runtimeThreads.push(
    {
      id: "t_welcome", kind: "group", title: "Aurora crew", capacity: 30,
      memberHandles: [myHandle, "mara", "deshawn", "priya"],
      lines: [
        { id: "l1", authorName: "mara", body: "ok everyone hit play 🎬", kind: "text", at: Date.now() - 400000 },
        { id: "l2", authorName: "deshawn", body: "i'm on 480p, train wifi 😭", kind: "text", at: Date.now() - 300000 },
        { id: "l3", authorName: "priya", body: "the reef one is unreal", kind: "video", videoId: "aqz-KE-bpKQ", at: Date.now() - 200000 },
      ],
    },
    {
      id: "t_mara", kind: "dm", title: "mara", capacity: 2,
      memberHandles: [myHandle, "mara"],
      lines: [{ id: "l4", authorName: "mara", body: "starting a party tonight, in?", kind: "text", at: Date.now() - 100000 }],
    }
  );
}

// Timestamp reactions per video (dev persistence so pins survive navigation).
export const runtimeReactions = new Map(); // slug -> [reaction]

// Bounties created in dev (newest first).
export const runtimeBounties = [];

// Moderation (dev): blocks per handle + a flat report log.
export const runtimeBlocks = new Map(); // handle -> Set<handle>
export function blocksFor(handle) {
  if (!runtimeBlocks.has(handle)) runtimeBlocks.set(handle, new Set());
  return runtimeBlocks.get(handle);
}
export const runtimeReports = [];

// Notifications (dev): newest first.
export const runtimeNotifications = [];
