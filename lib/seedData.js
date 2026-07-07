/**
 * Bundled demo data. Two jobs:
 *  1) Fallback content so every page renders with no MongoDB attached.
 *  2) Source rows for `npm run seed` to populate a real database.
 *
 * Thumbnails use Unsplash (allow-listed in next.config.mjs).
 */

const img = (id, w = 640) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=70`;

// Real, public sample media so the app streams out of the box.
// The exclusive hero uses a multi-rendition HLS manifest -> genuine quality
// levels. Everything else uses progressive MP4 (Google's public sample bucket).
// Swap these for your own Mux/Cloudflare Stream playback URLs in production.
const HLS_MULTI = "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8";
const GB = "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/";
const SOURCES = {
  "aurora-from-orbit": { hlsUrl: HLS_MULTI, mp4Url: GB + "BigBuckBunny.mp4" },
  "one-pan-miso-salmon": { mp4Url: GB + "ForBiggerBlazes.mp4" },
  "ridgeline-at-dawn": { mp4Url: GB + "ForBiggerEscapes.mp4" },
  "deep-reef-creatures": { mp4Url: GB + "ForBiggerFun.mp4" },
  "lofi-study-session": { mp4Url: GB + "ForBiggerJoyrides.mp4" },
  "restoring-a-1970s-radio": { mp4Url: GB + "ForBiggerMeltdowns.mp4" },
  "city-in-motion": { mp4Url: GB + "ElephantsDream.mp4" },
  "midnight-ramen-tour": { mp4Url: GB + "Sintel.mp4" },
};

export const users = [
  { handle: "mara", name: "Mara Vance", avatar: img("photo-1494790108377-be9c29b29330", 160), presence: "watching", isVip: true, hoursWatched: 812, bio: "Sound designer. Lo-fi hoarder. Will start a watch party at 2am." },
  { handle: "deshawn", name: "DeShawn Ellis", avatar: img("photo-1500648767791-00dcc994a43e", 160), presence: "online", hoursWatched: 431, bio: "Runner, ramen critic, occasional streamer." },
  { handle: "priya", name: "Priya Nair", avatar: img("photo-1534528741775-53994a69daeb", 160), presence: "watching", hoursWatched: 655, bio: "Illustrator drawing every creature in the sea." },
  { handle: "iris", name: "Iris Okonkwo", avatar: img("photo-1544005313-94ddf0286df2", 160), presence: "idle", hoursWatched: 208, bio: "Astro nerd. Timelapse enjoyer." },
  { handle: "leo", name: "Leo Marchetti", avatar: img("photo-1507003211169-0a1dd7228f2d", 160), presence: "offline", hoursWatched: 90, bio: "Woodworker. Measures twice." },
  // Creators
  { handle: "orbitlab", name: "Orbit Lab", avatar: img("photo-1451187580459-43490279c0fa", 160), isCreator: true, subscriberCount: 2140000, bio: "Space, simulated and real." },
  { handle: "tastebud", name: "Tastebud", avatar: img("photo-1556909212-d5b604d0c90d", 160), isCreator: true, subscriberCount: 980000, bio: "45-minute recipes in 6 minutes." },
  { handle: "trailhead", name: "Trailhead", avatar: img("photo-1551632811-561732d1e306", 160), isCreator: true, subscriberCount: 1520000, bio: "Long walks, short talks." },
];

export const videos = [
  { slug: "aurora-from-orbit", title: "Aurora From Orbit — 4K Timelapse", channelHandle: "orbitlab", channelName: "Orbit Lab", thumbnail: img("photo-1444703686981-a3abbc4d4fe3"), durationSeconds: 754, views: 4820000, category: "Science", exclusive: true, live: false, description: "Six months of aurora captured from the ISS, stabilized and graded. A YouToo exclusive cut with an extended finale." },
  { slug: "one-pan-miso-salmon", title: "One-Pan Miso Salmon (Weeknight)", channelHandle: "tastebud", channelName: "Tastebud", thumbnail: img("photo-1467003909585-2f8a72700288"), durationSeconds: 383, views: 1220000, category: "Food", description: "Sheet-pan dinner, ten ingredients, one bowl to wash." },
  { slug: "ridgeline-at-dawn", title: "Ridgeline at Dawn — Full Ascent", channelHandle: "trailhead", channelName: "Trailhead", thumbnail: img("photo-1454496522488-7a8e488e8606"), durationSeconds: 1980, views: 640000, category: "Outdoors", live: true, description: "The complete unedited climb with trail notes pinned along the way." },
  { slug: "deep-reef-creatures", title: "Deep Reef Creatures You’ve Never Seen", channelHandle: "orbitlab", channelName: "Orbit Lab", thumbnail: img("photo-1518831959646-742c3a14ebf7"), durationSeconds: 921, views: 2010000, category: "Science", description: "Bioluminescence at 800m, filmed on a modified ROV." },
  { slug: "lofi-study-session", title: "Lo-fi Study Session — 2 Hours", channelHandle: "tastebud", channelName: "Tastebud", thumbnail: img("photo-1470225620780-dba8ba36b745"), durationSeconds: 7200, views: 8800000, category: "Music", description: "Beats to render Next.js builds to." },
  { slug: "restoring-a-1970s-radio", title: "Restoring a 1970s Radio", channelHandle: "trailhead", channelName: "Trailhead", thumbnail: img("photo-1516280440614-37939bbacd81"), durationSeconds: 1440, views: 320000, category: "Making", description: "Recapping, refinishing, and a satisfying first power-on." },
  { slug: "city-in-motion", title: "City in Motion — Hyperlapse", channelHandle: "orbitlab", channelName: "Orbit Lab", thumbnail: img("photo-1477959858617-67f85cf4f1df"), durationSeconds: 512, views: 1540000, category: "Travel", exclusive: true, description: "A YouToo-exclusive hyperlapse across five cities in one night." },
  { slug: "midnight-ramen-tour", title: "Midnight Ramen Tour", channelHandle: "tastebud", channelName: "Tastebud", thumbnail: img("photo-1569718212165-3a8278d5f624"), durationSeconds: 968, views: 770000, category: "Food", description: "Six counters, one very full reporter." },
];

export const clubs = [
  { slug: "orbit-lab-club", name: "Orbit Lab Club", creatorHandle: "orbitlab", banner: img("photo-1462331940025-496dfbfc7564", 1200), accent: "#06E7C4", memberCount: 48210, description: "For people who pause timelapses to read the star charts." },
  { slug: "tastebud-kitchen", name: "Tastebud Kitchen", creatorHandle: "tastebud", banner: img("photo-1490645935967-10de6ba17061", 1200), accent: "#FFC94A", memberCount: 31980, description: "Post your plating. Steal our mise en place." },
  { slug: "trailhead-basecamp", name: "Trailhead Basecamp", creatorHandle: "trailhead", banner: img("photo-1500534623283-312aade485b7", 1200), accent: "#FF5D73", memberCount: 22740, description: "Trip reports, gear talk, and sunrise photos." },
];

export const bounties = [
  { title: "A honest teardown of budget star trackers", detail: "Which sub-$300 tracker actually holds alignment?", creatorHandle: "orbitlab", submittedBy: "iris", votes: 1284, status: "in-production", creatorNote: "Filming next week — three units on the bench." },
  { title: "Miso everything — a full pantry episode", detail: "Soups, dressings, marinades, desserts?", creatorHandle: "tastebud", submittedBy: "mara", votes: 942, status: "open" },
  { title: "Winter ascent gear, head to toe", detail: "What actually stays in the pack above the treeline.", creatorHandle: "trailhead", submittedBy: "deshawn", votes: 771, status: "open" },
  { title: "The ISS aurora cut, but scored live", detail: "Collab with a composer, one take.", creatorHandle: "orbitlab", submittedBy: "priya", votes: 2210, status: "fulfilled", creatorNote: "Done! It’s the exclusive Aurora From Orbit cut." },
];

export const achievements = [
  { key: "first-party", audience: "viewer", title: "Better Together", description: "Hosted your first watch party.", icon: "🎉", tier: "teal", threshold: 1 },
  { key: "hours-100", audience: "viewer", title: "Century Viewer", description: "100 hours watched.", icon: "⏱️", tier: "bronze", threshold: 100 },
  { key: "hours-500", audience: "viewer", title: "Marathoner", description: "500 hours watched.", icon: "🔥", tier: "silver", threshold: 500 },
  { key: "reactor", audience: "viewer", title: "Moment Marker", description: "Left 50 timestamp reactions.", icon: "📍", tier: "gold", threshold: 50 },
  { key: "subs-1m", audience: "creator", title: "Seven Figures", description: "Reached 1,000,000 subscribers.", icon: "🏆", tier: "gold", threshold: 1000000 },
  { key: "bounty-hero", audience: "creator", title: "Bounty Hero", description: "Fulfilled 10 fan bounties.", icon: "🎯", tier: "teal", threshold: 10 },
];

// Convenience joins used by fallback rendering.
export function withChannel(video) {
  const ch = users.find((u) => u.handle === video.channelHandle);
  const src = SOURCES[video.slug] || {};
  return {
    ...video,
    channelAvatar: ch?.avatar,
    channelSubs: ch?.subscriberCount,
    hlsUrl: video.hlsUrl || src.hlsUrl || null,
    mp4Url: video.mp4Url || src.mp4Url || null,
  };
}

// Live streams (Twitch pillar). Demo uses sample MP4 as the "broadcast";
// in production hlsUrl points at a low-latency HLS live playlist.
export const lives = [
  { slug: "orbitlab-live-build", title: "Building the aurora rig — LIVE", streamerHandle: "orbitlab", streamerName: "Orbit Lab", thumbnail: img("photo-1451187580459-43490279c0fa"), category: "Science & Tech", viewers: 2140, mp4Url: GB + "SubaruOutbackOnStreetAndDirt.mp4" },
  { slug: "tastebud-live-cook", title: "Live cook-along • miso night 🍜", streamerHandle: "tastebud", streamerName: "Tastebud", thumbnail: img("photo-1569718212165-3a8278d5f624"), category: "Food & Drink", viewers: 840, mp4Url: GB + "ForBiggerFun.mp4" },
  { slug: "trailhead-live-summit", title: "Summit push — live from the ridge", streamerHandle: "trailhead", streamerName: "Trailhead", thumbnail: img("photo-1454496522488-7a8e488e8606"), category: "Outdoors", viewers: 1290, mp4Url: GB + "WeAreGoingOnBullrun.mp4" },
];

export function withStreamer(live) {
  const ch = users.find((u) => u.handle === live.streamerHandle);
  return { ...live, streamerAvatar: live.streamerAvatar || ch?.avatar, live: true };
}
