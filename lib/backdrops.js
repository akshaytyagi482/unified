/**
 * Home-backdrop presets, shared by the Customize page (picker) and
 * ThemeProvider (applies the saved choice on every page). Only these keys are
 * accepted by PATCH /api/me, so no free-form CSS ever reaches <body>.
 */
export const BACKDROPS = [
  { key: "reef", name: "Reef", css: "linear-gradient(135deg,#071310,#0b2b26)" },
  { key: "dusk", name: "Dusk", css: "linear-gradient(135deg,#0a0f1e,#241033)" },
  { key: "ember", name: "Ember", css: "linear-gradient(135deg,#160b07,#2b1305)" },
  { key: "mono", name: "Mono", css: "linear-gradient(135deg,#0a0a0a,#1a1a1a)" },
  { key: "ocean", name: "Ocean", css: "linear-gradient(135deg,#04121e,#052b3a)" },
];

export const BACKDROP_KEYS = BACKDROPS.map((b) => b.key);

export function backdropCss(key) {
  return BACKDROPS.find((b) => b.key === key)?.css || "";
}
