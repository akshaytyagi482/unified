/**
 * Video categories — creators pick one; viewers now SEE it as an icon badge on
 * every video (the "categories are finally visible" feature from the concept).
 * Pure data so both server routes and client components can import it.
 */
export const CATEGORIES = [
  { key: "gaming", label: "Gaming", icon: "🎮" },
  { key: "music", label: "Music", icon: "🎵" },
  { key: "science", label: "Science & Tech", icon: "🔬" },
  { key: "coding", label: "Coding", icon: "💻" },
  { key: "food", label: "Food & Drink", icon: "🍜" },
  { key: "outdoors", label: "Outdoors", icon: "⛰️" },
  { key: "travel", label: "Travel", icon: "✈️" },
  { key: "making", label: "Making & DIY", icon: "🔧" },
  { key: "lofi", label: "Lo-fi & Chill", icon: "🌙" },
  { key: "education", label: "Education", icon: "📚" },
  { key: "podcasts", label: "Podcasts", icon: "🎙️" },
  { key: "irl", label: "Just Chatting", icon: "💬" },
];

/** Tolerant lookup — matches key, label, or a leading word (seed data uses
 *  label-style values like "Science & Tech" / "Food"). */
export function categoryByKey(k) {
  if (!k) return null;
  const n = String(k).toLowerCase().trim();
  return (
    CATEGORIES.find((c) => c.key === n || c.label.toLowerCase() === n) ||
    CATEGORIES.find((c) => n.startsWith(c.key) || c.key.startsWith(n.split(/[\s&]+/)[0])) ||
    null
  );
}
