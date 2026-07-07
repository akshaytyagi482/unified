"use client";

import { useEffect, useState } from "react";
import { useTheme } from "./ThemeProvider";
import { fileToResizedDataUrl } from "@/lib/clientImage";

const TABS = ["Playlists", "Subscriptions", "Achievements"];

export default function ProfileView({ user, achievements, videos }) {
  const { isVip } = useTheme();
  const [tab, setTab] = useState("Playlists");
  const [me, setMe] = useState(null);
  const [profile, setProfile] = useState(user);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: user.name || "", bio: user.bio || "", avatar: user.avatar || "", handle: user.handle || "" });
  const [note, setNote] = useState("");
  const viewerAchievements = achievements.filter((a) => a.audience === "viewer");

  useEffect(() => { fetch("/api/me", { credentials: "same-origin" }).then((r) => r.json()).then((d) => setMe(d?.user || null)).catch(() => {}); }, []);
  const isMe = !!(me && me.handle === profile.handle);

  async function onPickAvatar(e) {
    const file = e.target.files?.[0]; if (!file) return;
    setNote("");
    try { const dataUrl = await fileToResizedDataUrl(file, { maxDim: 256, maxBytes: 90000 }); setForm((f) => ({ ...f, avatar: dataUrl })); }
    catch (err) { setNote(err.message || "Could not read that image."); }
  }
  async function saveProfile() {
    const d = await fetch("/api/me", { method: "PATCH", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify(form) }).then((r) => r.json()).catch(() => ({}));
    if (!d.ok) { setNote(d.error || "Could not save."); return; }
    if (d.handleChanged) { window.location.href = "/u/" + form.handle; return; }
    setProfile((p) => ({ ...p, ...form })); setEditing(false);
    setNote(d.dev ? "Saved (note: not persisted without a database)." : "Profile updated."); setTimeout(() => setNote(""), 3000);
  }
  async function deleteAccount() {
    if (typeof window !== "undefined" && !window.confirm("Delete your account permanently? This removes your profile, videos and posts. This can't be undone.")) return;
    const d = await fetch("/api/account", { method: "DELETE", credentials: "same-origin" }).then((r) => r.json()).catch(() => ({}));
    if (d.ok) window.location.href = "/";
    else setNote(d.error || "Could not delete account.");
  }

  const playlists = [
    { title: "Late-night lo-fi", count: 42, cover: videos[4]?.thumbnail },
    { title: "Ocean stuff", count: 18, cover: videos[3]?.thumbnail },
    { title: "Rewatch forever", count: 9, cover: videos[0]?.thumbnail },
  ];
  const subs = videos.slice(0, 3);

  return (
    <div className="space-y-6">
      {/* Separation note */}
      <div className="rounded-xl px-3 py-2 text-xs" style={{ background: "var(--panel-2)", border: "1px solid var(--line)", color: "var(--muted)" }}>
        This is a <b style={{ color: "var(--ink)" }}>viewer profile</b> — bio, playlists, subscriptions and achievements.
        Channel management lives separately in <a href="/studio" style={{ color: "var(--brand)" }}>Creator Studio</a>.
      </div>

      {/* Header */}
      <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
        <img src={profile.avatar} alt={profile.name}
          className="h-24 w-24 rounded-full object-cover"
          style={{ border: `3px solid ${isVip || user.isVip ? "var(--amber)" : "var(--brand)"}` }} />
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h1 className="font-display text-2xl font-extrabold">{profile.name}</h1>
            {(isVip || user.isVip) && (
              <span className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase"
                style={{ background: "var(--amber)", color: "#1a1204" }}>VIP</span>
            )}
            {isMe && !editing && <button onClick={() => { setForm({ name: profile.name || "", bio: profile.bio || "", avatar: profile.avatar || "", handle: profile.handle || "" }); setEditing(true); }} className="ml-2 rounded-full px-2.5 py-0.5 text-[11px] font-semibold" style={{ border: "1px solid var(--line-2)", color: "var(--brand)" }}>Edit profile</button>}
          </div>
          <div className="font-mono text-xs" style={{ color: "var(--muted)" }}>@{profile.handle}</div>
          {editing ? (
            <div className="mt-2 max-w-lg space-y-3">
              <div className="flex items-center gap-3">
                {form.avatar ? <img src={form.avatar} alt="" className="h-16 w-16 rounded-full object-cover" style={{ border: "1px solid var(--line-2)" }} /> : <span className="grid h-16 w-16 place-items-center rounded-full text-lg font-bold" style={{ background: "var(--panel-3)", color: "var(--brand)" }}>{(form.name || form.handle || "?").charAt(0).toUpperCase()}</span>}
                <label className="cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold" style={{ border: "1px solid var(--line-2)", color: "var(--brand)" }}>
                  Upload photo
                  <input type="file" accept="image/*" onChange={onPickAvatar} className="hidden" />
                </label>
              </div>
              <label className="block"><span className="mb-1 block text-[11px] font-semibold" style={{ color: "var(--muted)" }}>Username</span><div className="flex items-center gap-1 rounded-lg px-2" style={{ background: "var(--panel)", border: "1px solid var(--line-2)" }}><span style={{ color: "var(--muted)" }}>@</span><input value={form.handle} onChange={(e) => setForm({ ...form, handle: e.target.value.toLowerCase() })} placeholder="handle" className="w-full bg-transparent py-2 text-sm outline-none" style={{ color: "var(--ink)" }} /></div></label>
              <label className="block"><span className="mb-1 block text-[11px] font-semibold" style={{ color: "var(--muted)" }}>Display name</span><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Display name" className="field" /></label>
              <label className="block"><span className="mb-1 block text-[11px] font-semibold" style={{ color: "var(--muted)" }}>Description</span><textarea value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} rows={2} placeholder="Tell people about you" className="field resize-y" /></label>
              <div className="flex gap-2"><button onClick={saveProfile} className="btn-brand rounded-lg px-4 py-1.5 text-sm">Save</button><button onClick={() => setEditing(false)} className="rounded-lg px-4 py-1.5 text-sm" style={{ border: "1px solid var(--line-2)", color: "var(--muted)" }}>Cancel</button></div>
            </div>
          ) : (
            <p className="mt-2 max-w-lg text-sm" style={{ color: "var(--muted)" }}>{profile.bio}</p>
          )}
          {note && <div className="mt-1 text-[11px]" style={{ color: "var(--brand)" }}>{note}</div>}
          <div className="mt-3 flex gap-5">
            <Stat label="Hours watched" value={(user.hoursWatched || 0).toLocaleString()} />
            <Stat label="Achievements" value={viewerAchievements.length} />
            <Stat label="Playlists" value={playlists.length} />
          </div>
          {isMe && <button onClick={deleteAccount} className="mt-3 text-[11px]" style={{ color: "var(--coral)" }}>Delete account</button>}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b pb-2" style={{ borderColor: "var(--line)" }}>
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)} className="rounded-lg px-3 py-1.5 text-sm"
            style={{
              background: tab === t ? "var(--panel-2)" : "transparent",
              color: tab === t ? "var(--ink)" : "var(--muted)",
              fontWeight: tab === t ? 600 : 400,
            }}>
            {t}
          </button>
        ))}
      </div>

      {tab === "Playlists" && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {playlists.map((p) => (
            <div key={p.title} className="overflow-hidden rounded-xl2" style={{ border: "1px solid var(--line)" }}>
              <div className="relative">
                <img src={p.cover} alt="" className="aspect-video w-full object-cover" />
                <span className="absolute bottom-2 right-2 rounded px-1.5 py-0.5 font-mono text-[11px]" style={{ background: "rgba(0,0,0,.75)", color: "#fff" }}>
                  {p.count} videos
                </span>
              </div>
              <div className="p-3 text-sm font-semibold">{p.title}</div>
            </div>
          ))}
        </div>
      )}

      {tab === "Subscriptions" && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {subs.map((s) => (
            <div key={s.slug} className="card flex items-center gap-3 p-3">
              <img src={s.channelAvatar} alt="" className="h-11 w-11 rounded-full object-cover" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold">{s.channelName}</div>
                <div className="font-mono text-[11px]" style={{ color: "var(--muted)" }}>subscribed</div>
              </div>
              <button className="rounded-full px-3 py-1 text-xs" style={{ border: "1px solid var(--line-2)", color: "var(--muted)" }}>
                Subscribed
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === "Achievements" && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {viewerAchievements.map((a) => {
            const pct = Math.min(100, Math.round(((user.hoursWatched || 0) / (a.threshold || 1)) * 100));
            const unlocked = (user.hoursWatched || 0) >= (a.threshold || 0) || a.tier === "teal";
            return (
              <div key={a.key} className="card flex items-center gap-4 p-4"
                style={{ opacity: unlocked ? 1 : 0.75 }}>
                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl text-2xl"
                  style={{ background: "var(--panel-3)" }}>{a.icon}</div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold">{a.title}</h3>
                    <span className="rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase"
                      style={{ background: "var(--panel-3)", color: "var(--brand)" }}>{a.tier}</span>
                  </div>
                  <p className="text-xs" style={{ color: "var(--muted)" }}>{a.description}</p>
                  {!unlocked && a.threshold ? (
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full" style={{ background: "var(--panel-3)" }}>
                      <div className="h-full rounded-full" style={{ width: `${pct}%`, background: "var(--brand)" }} />
                    </div>
                  ) : (
                    <div className="mt-1 font-mono text-[10px]" style={{ color: "var(--brand)" }}>unlocked ✓</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div>
      <div className="font-display text-xl font-extrabold" style={{ color: "var(--brand)" }}>{value}</div>
      <div className="text-[11px]" style={{ color: "var(--muted)" }}>{label}</div>
    </div>
  );
}
