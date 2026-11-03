"use client";
import { CalendarDays, Play } from "lucide-react";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import posthog from "posthog-js";
import { useTheme } from "./ThemeProvider";
import ConfirmButton from "./ConfirmButton";
import { achievementProgress } from "@/lib/achievements";
import { fileToResizedDataUrl } from "@/lib/clientImage";

const TABS = ["Playlists", "Subscriptions", "Achievements"];

function fmt(n) {
  if (n >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, "") + "M";
  if (n >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, "") + "K";
  return String(n || 0);
}

export default function ProfileView({ user, achievements, videos = [], presence = null }) {
  const { isVip } = useTheme();
  const [tab, setTab] = useState("Overview");
  const [pubFriends, setPubFriends] = useState([]);
  const [me, setMe] = useState(null);
  const [profile, setProfile] = useState(user);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: user.name || "", bio: user.bio || "", avatar: user.avatar || "", handle: user.handle || "" });
  const [note, setNote] = useState("");
  const [playlists, setPlaylists] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [newPlaylist, setNewPlaylist] = useState("");
  const [friendStatus, setFriendStatus] = useState("none");
  const [pwOpen, setPwOpen] = useState(false);
  const [pwForm, setPwForm] = useState({ current: "", next: "" });
  const viewerAchievements = achievements.filter((a) => a.audience === "viewer");

  useEffect(() => { fetch("/api/me", { credentials: "same-origin" }).then((r) => r.json()).then((d) => setMe(d?.user || null)).catch(() => {}); }, []);
  useEffect(() => {
    fetch("/api/friends?owner=" + encodeURIComponent(profile.handle), { credentials: "same-origin" })
      .then((r) => r.json()).then((d) => { if (d.ok) setPubFriends(d.friends || []); }).catch(() => {});
  }, [profile.handle]);
  const isMe = !!(me && me.handle === profile.handle);
  const userVideos = videos.filter((v) => v.channelHandle === profile.handle);
  const tabs = ["Overview", "Friends", ...TABS, ...(userVideos.length ? ["Videos"] : []), ...(isMe ? ["History"] : [])];

  const presenceState = presence?.presence === "watching" ? "watching" : presence ? "online" : "offline";
  const inParty = presenceState === "watching" && Boolean(presence?.party);
  const presenceLabel = inParty ? "In a watch party" : presenceState === "watching" ? "Watching now" : presenceState === "online" ? "Online" : "Offline";
  const joined = user.createdAt ? new Date(user.createdAt).toLocaleDateString(undefined, { month: "long", year: "numeric" }) : null;

  const [history, setHistory] = useState([]);
  useEffect(() => {
    if (!isMe) return;
    fetch("/api/history", { credentials: "same-origin" }).then((r) => r.json()).then((d) => { if (d.ok) setHistory(d.history || []); }).catch(() => {});
  }, [isMe]);
  async function clearHistory() {
    await fetch("/api/history", { method: "DELETE", credentials: "same-origin" }).catch(() => {});
    setHistory([]);
  }

  useEffect(() => {
    fetch("/api/playlists?owner=" + encodeURIComponent(profile.handle), { credentials: "same-origin" }).then((r) => r.json()).then((d) => { if (d.ok) setPlaylists(d.playlists || []); }).catch(() => {});
    fetch("/api/subscribe?owner=" + encodeURIComponent(profile.handle), { credentials: "same-origin" }).then((r) => r.json()).then((d) => { if (d.ok) setSubscriptions(d.subscriptions || []); }).catch(() => {});
  }, [profile.handle]);

  async function loadFriendStatus() {
    if (!me || me.handle === profile.handle) { setFriendStatus("none"); return; }
    const d = await fetch("/api/friends", { credentials: "same-origin" }).then((r) => r.json()).catch(() => ({}));
    if (!d.ok) return;
    const h = profile.handle;
    if ((d.friends || []).some((u) => u.handle === h)) setFriendStatus("friends");
    else if ((d.sent || []).some((u) => u.handle === h)) setFriendStatus("sent");
    else if ((d.incoming || []).some((u) => u.handle === h)) setFriendStatus("incoming");
    else setFriendStatus("none");
  }
  const capturedProfile = useRef(false);
  useEffect(() => { loadFriendStatus(); }, [me, profile.handle]);

  useEffect(() => {
    if (capturedProfile.current || !profile.handle) return;
    capturedProfile.current = true;
    posthog.capture("profile_opened", { profileHandle: profile.handle, isOwnProfile: isMe });
  }, [profile.handle, isMe]);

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
    const changed = [];
    if (form.name !== (user.name || "")) changed.push("name");
    if (form.bio !== (user.bio || "")) changed.push("bio");
    if (form.avatar !== (user.avatar || "")) changed.push("avatar");
    if (form.handle !== (user.handle || "")) changed.push("handle");
    changed.forEach((field) => posthog.capture("profile_customized", { field }));
    setNote(d.dev ? "Saved for this session." : "Profile updated."); setTimeout(() => setNote(""), 3000);
  }
  async function deleteAccount() {
    const d = await fetch("/api/account", { method: "DELETE", credentials: "same-origin" }).then((r) => r.json()).catch(() => ({}));
    if (d.ok) window.location.href = "/";
    else setNote(d.error || "Could not delete account.");
  }
  async function changePassword() {
    const d = await fetch("/api/auth/password", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify(pwForm) }).then((r) => r.json()).catch(() => ({}));
    if (!d.ok) { setNote(d.error || "Could not change password."); return; }
    setPwForm({ current: "", next: "" }); setPwOpen(false);
    setNote("Password updated."); setTimeout(() => setNote(""), 3000);
  }
  async function createPlaylist() {
    const title = newPlaylist.trim();
    if (!title) return;
    const d = await fetch("/api/playlists", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ title }) }).then((r) => r.json()).catch(() => ({}));
    if (d.ok) { setPlaylists((p) => [d.playlist, ...p]); setNewPlaylist(""); posthog.capture("playlist_created", { playlistId: d.playlist._id, videoCount: 0 }); }
    else setNote(d.error || "Could not create playlist.");
  }
  async function renamePlaylist(p, title) {
    if (!title?.trim()) return;
    const d = await fetch("/api/playlists/" + p._id, { method: "PATCH", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ title: title.trim() }) }).then((r) => r.json()).catch(() => ({}));
    if (d.ok) setPlaylists((rows) => rows.map((x) => x._id === p._id ? d.playlist : x));
  }
  async function deletePlaylist(p) {
    await fetch("/api/playlists/" + p._id, { method: "DELETE", credentials: "same-origin" });
    setPlaylists((rows) => rows.filter((x) => x._id !== p._id));
    posthog.capture("playlist_deleted", { playlistId: p._id });
  }
  async function unsubscribe(s) {
    const d = await fetch("/api/subscribe", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ channelId: s.channelId, channelTitle: s.channelTitle, channelAvatar: s.channelAvatar, subscriberCount: s.subscriberCount }) }).then((r) => r.json()).catch(() => ({}));
    if (d.ok && !d.subscribed) setSubscriptions((rows) => rows.filter((x) => x.channelId !== s.channelId));
  }
  async function friendAction(action) {
    if (!me) { window.location.href = "/login"; return; }
    const d = await fetch("/api/friends", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ action, handle: profile.handle }) }).then((r) => r.json()).catch(() => ({}));
    if (!d.ok) { setNote(d.error || "Could not update friend."); return; }
    if (action === "request") { setNote("Friend request sent."); posthog.capture("friend_request_sent", { toHandle: profile.handle }); }
    else if (action === "accept") { setNote("You are now friends."); posthog.capture("friend_request_accepted", { friendHandle: profile.handle }); }
    else if (action === "remove") posthog.capture("friend_removed", { friendHandle: profile.handle });
    else setNote("");
    await loadFriendStatus();
  }
  async function resendVerification() {
    const d = await fetch("/api/auth/verify", { method: "POST", credentials: "same-origin" }).then((r) => r.json()).catch(() => ({}));
    setNote(d.ok ? (d.alreadyVerified ? "Already verified." : "Verification email sent — check your inbox.") : d.error || "Could not send.");
    setTimeout(() => setNote(""), 4000);
  }
  async function messageFriend() {
    if (!me) { window.location.href = "/login"; return; }
    const d = await fetch("/api/messages", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ kind: "dm", toHandle: profile.handle }) }).then((r) => r.json()).catch(() => ({}));
    if (d.ok && d.id) window.location.href = "/messages?c=" + d.id;
    else setNote(d.error || "Could not open chat.");
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl px-3 py-2 text-xs" style={{ background: "var(--panel-2)", border: "1px solid var(--line)", color: "var(--muted)" }}>
        This is a <b style={{ color: "var(--ink)" }}>viewer profile</b>. Channel management lives separately in <Link href="/studio" style={{ color: "var(--brand)" }}>Creator Studio</Link>.
      </div>

      <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
        <span className="relative shrink-0">
          {profile.avatar ? <img src={profile.avatar} alt={profile.name} className="h-24 w-24 rounded-full object-cover" style={{ border: `3px solid ${isVip || user.isVip ? "var(--amber)" : "var(--brand)"}` }} /> : <span className="grid h-24 w-24 place-items-center rounded-full text-3xl font-bold" style={{ background: "var(--panel-3)", color: "var(--brand)", border: "3px solid var(--brand)" }}>{(profile.name || profile.handle).charAt(0).toUpperCase()}</span>}
          <span className={`presence-dot presence-${presenceState} absolute bottom-1 right-1 h-4 w-4`} style={{ outline: "3px solid var(--bg)" }} aria-label={presenceLabel} />
        </span>
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-2xl font-extrabold">{profile.name}</h1>
            {(isVip || user.isVip) && <span className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase" style={{ background: "var(--amber)", color: "#1a1204" }}>VIP</span>}
            {isMe && !editing && <button onClick={() => { setForm({ name: profile.name || "", bio: profile.bio || "", avatar: profile.avatar || "", handle: profile.handle || "" }); setEditing(true); }} className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold" style={{ border: "1px solid var(--line-2)", color: "var(--brand)" }}>Edit profile</button>}
            {!isMe && <button onClick={messageFriend} className="rounded-full px-3 py-1 text-xs font-semibold" style={{ border: "1px solid var(--line-2)", color: "var(--brand)" }}>Message</button>}
            {!isMe && (
              friendStatus === "friends" ? (
                <button onClick={() => friendAction("remove")} className="rounded-full px-3 py-1 text-xs font-semibold" style={{ border: "1px solid var(--line-2)", color: "var(--muted)" }}>Remove friend</button>
              ) : friendStatus === "sent" ? (
                <button onClick={() => friendAction("revoke")} className="rounded-full px-3 py-1 text-xs font-semibold" style={{ border: "1px solid var(--line-2)", color: "var(--muted)" }}>Cancel request</button>
              ) : friendStatus === "incoming" ? (
                <button onClick={() => friendAction("accept")} className="btn-brand rounded-full px-3 py-1 text-xs">Accept request</button>
              ) : (
                <button onClick={() => friendAction("request")} className="btn-brand rounded-full px-3 py-1 text-xs">Add friend</button>
              )
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2.5 font-mono text-xs" style={{ color: "var(--muted)" }}>
            <span>@{profile.handle}</span>
            <span className="flex items-center gap-1.5" style={{ color: presenceState === "offline" ? "var(--muted)" : "var(--online, #4ade80)" }}>
              <span className={`presence-dot presence-${presenceState}`} /> {presenceLabel}
            </span>
            {presenceState === "watching" && presence?.watching && !isMe && (
              inParty
                ? <Link href={`/watch/${encodeURIComponent(presence.watching)}?party=${encodeURIComponent(presence.party)}`} className="rounded-full px-2 py-0.5 text-[10px] font-bold" style={{ background: "var(--brand)", color: "var(--brand-ink)" }}>Join</Link>
                : <Link href={`/watch/${encodeURIComponent(presence.watching)}`} className="rounded-full px-2 py-0.5 text-[10px] font-bold" style={{ border: "1px solid var(--brand)", color: "var(--brand)" }}>Watch</Link>
            )}
            {joined && <span className="inline-flex items-center gap-1">· <CalendarDays size={12} aria-hidden /> Joined {joined}</span>}
          </div>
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
          ) : null}
          {note && <div className="mt-1 text-[11px]" style={{ color: "var(--brand)" }}>{note}</div>}
          {isMe && me?.hasEmail && !me.emailVerified && (
            <div className="mt-2 flex items-center gap-2 rounded-lg px-3 py-2 text-[11px]" style={{ background: "var(--panel-2)", border: "1px solid var(--line)", color: "var(--muted)" }}>
              <span>Your email isn&apos;t verified yet.</span>
              <button onClick={resendVerification} className="font-semibold" style={{ color: "var(--brand)" }}>Resend verification email</button>
            </div>
          )}
          {isMe && me?.hasEmail && me.emailVerified && (
            <div className="mt-2 text-[11px]" style={{ color: "var(--online, var(--brand))" }}>✓ Email verified</div>
          )}
          <div className="mt-3 flex gap-5">
            <Stat label="Friends" value={pubFriends.length} />
            <Stat label="Hours watched" value={(user.hoursWatched || 0).toLocaleString()} />
            <Stat label="Achievements" value={viewerAchievements.length} />
            <Stat label="Playlists" value={playlists.length} />
          </div>
          {isMe && (
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button onClick={() => setPwOpen((v) => !v)} className="text-[11px]" style={{ color: "var(--brand)" }}>Change password</button>
              <ConfirmButton onConfirm={deleteAccount} confirmLabel="Erase everything — confirm" className="rounded-full px-2 py-0.5 text-[11px]" style={{ color: "var(--coral)" }}>Delete account</ConfirmButton>
            </div>
          )}
          {isMe && pwOpen && (
            <div className="mt-2 flex max-w-md flex-col items-end gap-2 sm:flex-row">
              <label className="field-label flex-1">Current password<input type="password" value={pwForm.current} onChange={(e) => setPwForm({ ...pwForm, current: e.target.value })} placeholder="Current password" autoComplete="current-password" className="field" /></label>
              <label className="field-label flex-1">New password<input type="password" value={pwForm.next} onChange={(e) => setPwForm({ ...pwForm, next: e.target.value })} onKeyDown={(e) => e.key === "Enter" && changePassword()} placeholder="New password (8+ chars)" autoComplete="new-password" className="field" /></label>
              <button onClick={changePassword} className="btn-brand shrink-0 rounded-lg px-3 py-1.5 text-xs">Update</button>
            </div>
          )}
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto border-b pb-2" style={{ borderColor: "var(--line)" }}>
        {tabs.map((t) => <button key={t} onClick={() => { setTab(t); if (t === "History") posthog.capture("history_opened"); }} className="shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm" style={{ background: tab === t ? "var(--panel-2)" : "transparent", color: tab === t ? "var(--ink)" : "var(--muted)", fontWeight: tab === t ? 600 : 400 }}>{t}</button>)}
      </div>

      {tab === "Overview" && (
        <div className="space-y-5">
          <div className="card p-5">
            <h2 className="font-display text-base font-bold" style={{ color: "var(--brand)" }}>About me</h2>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
              {profile.bio || (isMe ? "No bio yet — hit Edit profile and tell people what you're into." : "No bio yet.")}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="card p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold" style={{ color: "var(--brand)" }}>Friends</h2>
                <button onClick={() => setTab("Friends")} className="text-xs" style={{ color: "var(--muted)" }}>See all ({pubFriends.length})</button>
              </div>
              {pubFriends.length === 0 ? (
                <p className="mt-3 text-xs" style={{ color: "var(--muted)" }}>No friends to show yet.</p>
              ) : (
                <div className="mt-3 flex gap-4 overflow-x-auto pb-1">
                  {pubFriends.slice(0, 5).map((f) => (
                    <Link key={f.handle} href={`/u/${f.handle}`} className="w-16 shrink-0 text-center">
                      {f.avatar
                        ? <img src={f.avatar} alt="" className="mx-auto h-14 w-14 rounded-full object-cover" style={{ border: "2px solid var(--line-2)" }} />
                        : <span className="mx-auto grid h-14 w-14 place-items-center rounded-full text-lg font-bold" style={{ background: "var(--panel-3)", color: "var(--brand)" }}>{(f.name || f.handle).charAt(0).toUpperCase()}</span>}
                      <div className="mt-1 truncate text-[11px] font-semibold">{f.name || f.handle}</div>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div className="card p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold" style={{ color: "var(--brand)" }}>Subscriptions</h2>
                <button onClick={() => setTab("Subscriptions")} className="text-xs" style={{ color: "var(--muted)" }}>See all ({subscriptions.length})</button>
              </div>
              {subscriptions.length === 0 ? (
                <p className="mt-3 text-xs" style={{ color: "var(--muted)" }}>No public subscriptions yet.</p>
              ) : (
                <div className="mt-3 flex gap-4 overflow-x-auto pb-1">
                  {subscriptions.slice(0, 5).map((s) => (
                    <Link key={s.channelId} href={`/channel/${s.channelId}`} className="w-16 shrink-0 text-center">
                      {s.channelAvatar
                        ? <img src={s.channelAvatar} alt="" className="mx-auto h-14 w-14 rounded-full object-cover" style={{ border: "2px solid var(--line-2)" }} />
                        : <span className="mx-auto grid h-14 w-14 place-items-center rounded-full text-lg font-bold" style={{ background: "var(--panel-3)", color: "var(--brand)" }}>{(s.channelTitle || "?").charAt(0).toUpperCase()}</span>}
                      <div className="mt-1 truncate text-[11px] font-semibold">{s.channelTitle}</div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="card p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold" style={{ color: "var(--brand)" }}>Public Playlists</h2>
              <button onClick={() => setTab("Playlists")} className="text-xs" style={{ color: "var(--muted)" }}>See all ({playlists.length})</button>
            </div>
            {playlists.length === 0 ? (
              <p className="mt-3 text-xs" style={{ color: "var(--muted)" }}>{isMe ? "No playlists yet — create one from the Playlists tab." : "No public playlists yet."}</p>
            ) : (
              <div className="mt-3 flex gap-4 overflow-x-auto pb-1">
                {playlists.slice(0, 4).map((p) => (
                  <button key={p._id} onClick={() => setTab("Playlists")} className="w-48 shrink-0 text-left">
                    <div className="relative aspect-video w-full overflow-hidden rounded-xl" style={{ background: "var(--panel-3)", border: "1px solid var(--line)" }}>
                      {p.videos?.[0]?.thumbnail && <img src={p.videos[0].thumbnail} alt="" className="h-full w-full object-cover" />}
                      <span className="absolute bottom-1.5 right-1.5 rounded px-1.5 py-0.5 font-mono text-[10px]" style={{ background: "rgba(0,0,0,.75)", color: "#fff" }}>{p.videos?.length || 0} videos</span>
                    </div>
                    <div className="mt-1.5 truncate text-xs font-semibold">{p.title}</div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "Friends" && (
        pubFriends.length === 0 ? <Empty text={isMe ? "No friends yet — invite someone from the friends panel." : "No friends to show yet."} /> : (
          <div className="grid grid-cols-3 gap-4 sm:grid-cols-5 lg:grid-cols-7">
            {pubFriends.map((f) => (
              <Link key={f.handle} href={`/u/${f.handle}`} className="text-center" onClick={() => posthog.capture("friend_profile_viewed", { profileHandle: f.handle })}>
                {f.avatar
                  ? <img src={f.avatar} alt="" className="mx-auto h-16 w-16 rounded-full object-cover" style={{ border: "2px solid var(--line-2)" }} />
                  : <span className="mx-auto grid h-16 w-16 place-items-center rounded-full text-xl font-bold" style={{ background: "var(--panel-3)", color: "var(--brand)" }}>{(f.name || f.handle).charAt(0).toUpperCase()}</span>}
                <div className="mt-1.5 truncate text-xs font-semibold">{f.name || f.handle}</div>
                <div className="truncate font-mono text-[10px]" style={{ color: "var(--muted)" }}>@{f.handle}</div>
              </Link>
            ))}
          </div>
        )
      )}

      {tab === "Videos" && (
        <div className="grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2 xl:grid-cols-3">
          {userVideos.map((v) => (
            <Link key={v.slug} href={`/watch/${v.slug}`} className="group">
              <div className="overflow-hidden rounded-xl" style={{ border: "1px solid var(--line)" }}>
                <div className="relative aspect-video w-full" style={{ background: "var(--panel-3)" }}>
                  {v.thumbnail && <img src={v.thumbnail} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />}
                </div>
              </div>
              <div className="mt-2 line-clamp-2 text-sm font-semibold">{v.title}</div>
              <div className="font-mono text-[11px]" style={{ color: "var(--muted)" }}>{(v.views || 0).toLocaleString()} views</div>
            </Link>
          ))}
        </div>
      )}

      {tab === "Playlists" && (
        <section className="space-y-4">
          {isMe && (
            <div className="card flex max-w-xl items-end gap-2 p-3">
              <label className="field-label flex-1">Playlist name<input value={newPlaylist} onChange={(e) => setNewPlaylist(e.target.value)} onKeyDown={(e) => e.key === "Enter" && createPlaylist()} placeholder="Create playlist" className="field" /></label>
              <button onClick={createPlaylist} className="btn-brand shrink-0 rounded-lg px-3 text-sm">Create</button>
            </div>
          )}
          {playlists.length === 0 ? <Empty text={isMe ? "No playlists yet. Create one to start saving videos." : "No public playlists yet."} /> : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {playlists.map((p) => <PlaylistCard key={p._id} p={p} isMe={isMe} onRename={renamePlaylist} onDelete={deletePlaylist} />)}
            </div>
          )}
        </section>
      )}

      {tab === "Subscriptions" && (
        subscriptions.length === 0 ? <Empty text={isMe ? "No subscriptions yet." : "No public subscriptions yet."} /> : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {subscriptions.map((s) => (
              <div key={s.channelId} className="card flex items-center gap-3 p-4">
                <Link href={`/channel/${s.channelId}`} className="shrink-0">{s.channelAvatar ? <img src={s.channelAvatar} alt="" className="h-14 w-14 rounded-full object-cover" /> : <span className="grid h-14 w-14 place-items-center rounded-full text-lg font-bold" style={{ background: "var(--panel-3)", color: "var(--brand)" }}>{(s.channelTitle || "?").charAt(0).toUpperCase()}</span>}</Link>
                <div className="min-w-0 flex-1">
                  <Link href={`/channel/${s.channelId}`} className="truncate text-sm font-semibold">{s.channelTitle}</Link>
                  <div className="font-mono text-[11px]" style={{ color: "var(--muted)" }}>{fmt(s.subscriberCount)} subscribers</div>
                </div>
                {isMe && <button onClick={() => unsubscribe(s)} className="rounded-full px-3 py-1 text-xs" style={{ border: "1px solid var(--line-2)", color: "var(--muted)" }}>Unsubscribe</button>}
              </div>
            ))}
          </div>
        )
      )}

      {tab === "History" && isMe && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs" style={{ color: "var(--muted)" }}>Only you can see your history. It records videos you actually watched.</p>
            {history.length > 0 && <ConfirmButton onConfirm={clearHistory} confirmLabel="Clear all?" className="rounded-full px-2.5 py-1 text-[11px]" style={{ border: "1px solid var(--line-2)", color: "var(--coral)" }}>Clear history</ConfirmButton>}
          </div>
          {history.length === 0 ? <Empty text="Nothing here yet — watch something!" /> : (
            <div className="space-y-2">
              {history.map((h) => (
                <Link key={h.slug + h.at} href={`/watch/${h.slug}`} className="card flex items-center gap-3 p-2.5 hover:bg-white/5">
                  {h.thumbnail ? <img src={h.thumbnail} alt="" className="h-12 w-20 shrink-0 rounded-lg object-cover" /> : <span className="grid h-12 w-20 shrink-0 place-items-center rounded-lg" style={{ background: "var(--panel-3)", color: "var(--muted)" }}><Play size={16} aria-hidden /></span>}
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold">{h.title || h.slug}</div>
                    <div className="font-mono text-[11px]" style={{ color: "var(--muted)" }}>{h.at ? new Date(h.at).toLocaleString() : ""}</div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === "Achievements" && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {viewerAchievements.map((a) => {
            const { pct, unlocked } = achievementProgress(user, a);
            return (
              <div key={a.key} className="card flex items-center gap-4 p-4" style={{ opacity: unlocked ? 1 : 0.75 }}>
                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl text-2xl" style={{ background: "var(--panel-3)" }}>{a.icon}</div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2"><h3 className="font-semibold">{a.title}</h3><span className="rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase" style={{ background: "var(--panel-3)", color: "var(--brand)" }}>{a.tier}</span></div>
                  <p className="text-xs" style={{ color: "var(--muted)" }}>{a.description}</p>
                  {!unlocked && a.threshold ? <div className="mt-2 h-1.5 overflow-hidden rounded-full" style={{ background: "var(--panel-3)" }}><div className="h-full rounded-full" style={{ width: `${pct}%`, background: "var(--brand)" }} /></div> : <div className="mt-1 font-mono text-[10px]" style={{ color: "var(--brand)" }}>unlocked</div>}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function PlaylistCard({ p, isMe, onRename, onDelete }) {
  const cover = p.videos?.[0]?.thumbnail;
  const [renaming, setRenaming] = useState(false);
  const [title, setTitle] = useState(p.title);
  const commit = () => { onRename(p, title); setRenaming(false); };
  return (
    <div className="overflow-hidden rounded-xl2" style={{ border: "1px solid var(--line)" }}>
      <div className="relative aspect-video w-full" style={{ background: "var(--panel-3)" }}>
        {cover ? <img src={cover} alt="" className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center text-sm" style={{ color: "var(--muted)" }}>Empty playlist</div>}
        <span className="absolute bottom-2 right-2 rounded px-1.5 py-0.5 font-mono text-[11px]" style={{ background: "rgba(0,0,0,.75)", color: "#fff" }}>{p.videos?.length || 0} videos</span>
      </div>
      <div className="p-3">
        {renaming ? (
          <div className="flex gap-2">
            <input value={title} onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") commit(); if (e.key === "Escape") { setTitle(p.title); setRenaming(false); } }} className="field text-sm" autoFocus aria-label="Playlist name" />
            <button onClick={commit} className="btn-brand shrink-0 rounded-lg px-2.5 text-xs">Save</button>
          </div>
        ) : (
          <div className="text-sm font-semibold">{p.title}</div>
        )}
        {isMe && !renaming && <div className="mt-2 flex gap-3 text-[11px]"><button onClick={() => { setTitle(p.title); setRenaming(true); }} style={{ color: "var(--brand)" }}>Rename</button><ConfirmButton onConfirm={() => onDelete(p)} confirmLabel="Delete?" className="rounded px-1 text-[11px]" style={{ color: "var(--coral)" }}>Delete</ConfirmButton></div>}
      </div>
    </div>
  );
}

function Empty({ text }) {
  return <div className="rounded-xl px-4 py-6 text-sm" style={{ border: "1px solid var(--line)", color: "var(--muted)" }}>{text}</div>;
}

function Stat({ label, value }) {
  return (
    <div>
      <div className="font-display text-xl font-extrabold" style={{ color: "var(--brand)" }}>{value}</div>
      <div className="text-[11px]" style={{ color: "var(--muted)" }}>{label}</div>
    </div>
  );
}
