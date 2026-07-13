/**
 * Ephemeral in-process stores so social features work during local development
 * with no database attached. They start empty so the UI does not surface fake
 * users, friends, bounties, playlists, subscriptions, or conversations.
 */
export const runtimeUploads = [];

export const runtimeClubs = [];
export const runtimeClubState = new Map();
export function clubState(slug) {
  if (!runtimeClubState.has(slug)) runtimeClubState.set(slug, { members: new Set(), threads: [], fanArt: [] });
  return runtimeClubState.get(slug);
}

export const runtimeThreads = [];
export const runtimeReactions = new Map();
export const runtimeComments = new Map(); // videoSlug -> [{id, ...comment}]
export function commentsFor(slug) {
  if (!runtimeComments.has(slug)) runtimeComments.set(slug, []);
  return runtimeComments.get(slug);
}
export const runtimeBounties = [];
export const runtimeFriendships = [];
export const runtimePlaylists = [];
export const runtimeSubscriptions = [];
export const runtimeUsers = [];

export const runtimeBlocks = new Map();
export function blocksFor(handle) {
  if (!runtimeBlocks.has(handle)) runtimeBlocks.set(handle, new Set());
  return runtimeBlocks.get(handle);
}
export const runtimeReports = [];
export const runtimeNotifications = [];
export const runtimeBans = new Set(); // handles suspended by moderation (dev)
export const runtimeRatings = new Map(); // slug -> {title, thumbnail, likedBy:Set, dislikedBy:Set}
export function ratingFor(slug) {
  if (!runtimeRatings.has(slug)) runtimeRatings.set(slug, { title: "", thumbnail: "", likedBy: new Set(), dislikedBy: new Set() });
  return runtimeRatings.get(slug);
}
