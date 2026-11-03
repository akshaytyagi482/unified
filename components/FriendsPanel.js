"use client";
import { UserPlus, Play, Users } from "lucide-react";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useSocket } from "@/lib/useSocket";
import posthog from "posthog-js";

const label = { watching: "watching now", party: "in a watch party", online: "online", idle: "away", offline: "offline" };

/**
 * Core friends UI: search + send request, incoming/sent requests, friends list.
 * Used both inside the desktop rail (FriendsRail) and the standalone /friends
 * page so mobile/tablet users have a way to reach it too.
 */
export default function FriendsPanel({ startOpen = false }) {
  const socket = useSocket();
  const [me, setMe] = useState(undefined);
  const [open, setOpen] = useState(startOpen);
  const [friends, setFriends] = useState([]);
  const [incoming, setIncoming] = useState([]);
  const [sent, setSent] = useState([]);
  const [q, setQ] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [note, setNote] = useState("");
  const [videoMeta, setVideoMeta] = useState({}); // slug -> {title, thumbnail}

  // The mockup's best idea: show WHAT each friend is watching, not just that
  // they are. Fetch metadata for the videos behind friends' presence.
  useEffect(() => {
    const slugs = [...new Set(friends.map((f) => f.watching).filter(Boolean))].filter((s) => !(s in videoMeta)).slice(0, 6);
    if (!slugs.length) return;
    let alive = true;
    (async () => {
      const entries = await Promise.all(slugs.map(async (slug) => {
        try {
          const d = await fetch("/api/videos?slug=" + encodeURIComponent(slug), { credentials: "same-origin" }).then((r) => r.json());
          return [slug, d?.video ? { title: d.video.title, thumbnail: d.video.thumbnail } : null];
        } catch { return [slug, null]; }
      }));
      if (alive) setVideoMeta((m) => ({ ...m, ...Object.fromEntries(entries) }));
    })();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [friends]);

  async function load() {
    const d = await fetch("/api/friends", { credentials: "same-origin" }).then((r) => r.json()).catch(() => ({}));
    if (d.ok) {
      setFriends(d.friends || []);
      setIncoming(d.incoming || []);
      setSent(d.sent || []);
    }
  }

  useEffect(() => {
    fetch("/api/me", { credentials: "same-origin" }).then((r) => r.json()).then((d) => setMe(d?.user || null)).catch(() => setMe(null));
  }, []);
  useEffect(() => { if (me) load(); }, [me]);

  // Explicit search: triggered by the Search button or the Enter key, not on every keystroke.
  async function runSearch() {
    const term = q.trim();
    if (!term) { setResults([]); return; }
    setSearching(true);
    try {
      const d = await fetch("/api/friends?action=search&q=" + encodeURIComponent(term), { credentials: "same-origin" }).then((r) => r.json());
      setResults(d.users || []);
    } catch {
      setResults([]);
    } finally {
      setSearching(false);
    }
  }

  async function copyInviteLink() {
    const url = `${window.location.origin}/login?invite=${encodeURIComponent(me.handle)}`;
    try {
      await navigator.clipboard.writeText(url);
      setNote("Invite link copied. Friends who sign up with it connect with you automatically.");
    } catch {
      setNote(`Copy this invite link: ${url}`);
    }
  }

  useEffect(() => {
    if (!socket) return;
    const onPresence = (list) => {
      setFriends((prev) => prev.map((p) => {
        const hit = Array.isArray(list) && list.find((x) => x.handle === p.handle);
        return hit ? { ...p, presence: hit.presence || "online", watching: hit.watching || null, party: hit.party || null } : p;
      }));
    };
    socket.on("presence:update", onPresence);
    socket.emit("presence:request");
    return () => socket.off("presence:update", onPresence);
  }, [socket]);

  async function act(action, handle) {
    setNote("");
    const d = await fetch("/api/friends", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ action, handle }) }).then((r) => r.json()).catch(() => ({}));
    if (!d.ok) { setNote(d.error || "Could not update friends."); return; }
    if (action === "request") { setNote("Request sent to @" + handle); posthog.capture("friend_request_sent", { toHandle: handle }); }
    if (action === "accept") { setNote("You are now friends with @" + handle); posthog.capture("friend_request_accepted", { friendHandle: handle }); }
    if (action === "remove") posthog.capture("friend_removed", { friendHandle: handle });
    await load();
    if (action === "request") {
      setResults((prev) => prev.filter((u) => u.handle !== handle));
    }
  }

  const online = useMemo(() => friends.filter((p) => (p.presence || "offline") !== "offline"), [friends]);
  const offline = useMemo(() => friends.filter((p) => (p.presence || "offline") === "offline"), [friends]);

  if (me === undefined) {
    return <p className="px-1 text-sm" style={{ color: "var(--muted)" }}>Loading...</p>;
  }

  if (!me) {
    return (
      <div className="card p-3 text-sm" style={{ color: "var(--muted)" }}>
        Sign up to get started.
        <Link href="/login" className="mt-2 block rounded-lg py-1.5 text-center text-xs font-semibold" style={{ border: "1px solid var(--line-2)", color: "var(--brand)" }}>Sign in</Link>
      </div>
    );
  }

  return (
    <>
      <div className="mb-3 flex items-center justify-between px-1">
        <h2 className="font-display text-sm font-bold">Friends</h2>
        <button onClick={() => setOpen((v) => !v)} className="rounded-full px-2 py-0.5 text-[11px] font-semibold" style={{ border: "1px solid var(--line-2)", color: "var(--brand)" }}>
          {open ? "Close" : "Add Friend"}
        </button>
      </div>

      {open && (
        <div className="card mb-3 space-y-3 p-3">
          <div className="flex items-center gap-2">
            <label className="field-label flex-1">Search people
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && runSearch()}
              placeholder="Search by username"
              className="w-full rounded-lg px-2.5 py-1.5 text-sm outline-none"
              style={{ background: "var(--panel-3)", border: "1px solid var(--line-2)", color: "var(--ink)" }}
            /></label>
            <button
              onClick={runSearch}
              disabled={!q.trim() || searching}
              className="shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold disabled:opacity-50"
              style={{ background: "var(--brand)", color: "#0b1310" }}
            >
              {searching ? "…" : "Search"}
            </button>
          </div>

          {results.map((u) => (
            <div key={u.handle} className="flex items-center gap-2">
              <UserMini user={u} />
              <button onClick={() => act("request", u.handle)} className="ml-auto rounded-full px-2 py-0.5 text-[11px]" style={{ border: "1px solid var(--line-2)", color: "var(--brand)" }}>Send</button>
            </div>
          ))}
          {q.trim() && !searching && results.length === 0 && (
            <div className="text-[11px]" style={{ color: "var(--muted)" }}>No users found for "{q.trim()}".</div>
          )}

          {incoming.length > 0 && <RequestList title="Incoming" rows={incoming} actions={[["accept", "Accept"], ["reject", "Reject"]]} onAct={act} />}
          {sent.length > 0 && <RequestList title="Sent" rows={sent} actions={[["revoke", "Revoke"]]} onAct={act} />}
          {friends.length > 0 && <button
            onClick={async () => {
              const url = `${window.location.origin}/login?invite=${encodeURIComponent(me.handle)}`;
              try { if (navigator.share) { await navigator.share({ title: "Join me on YouToo", url }); return; } await navigator.clipboard.writeText(url); setNote("Invite link copied — anyone who signs up with it becomes your friend."); } catch { setNote(url); }
            }}
            className="w-full rounded-lg py-1.5 text-xs font-semibold"
            style={{ border: "1px dashed var(--line-2)", color: "var(--brand)" }}
          >
            <span className="inline-flex items-center gap-1.5"><UserPlus size={13} aria-hidden /> Invite a friend to YouToo</span>
          </button>}
          {note && friends.length > 0 && <div className="text-[11px]" style={{ color: "var(--brand)" }}>{note}</div>}
        </div>
      )}

      {friends.length === 0 ? (
        <div className="friends-empty card">
          <div className="friends-empty-icon"><Users size={20} aria-hidden="true" /></div>
          <b>No friends yet</b>
          <p>Bring someone into your watch circle. You can invite them directly or meet people through a community.</p>
          <button type="button" onClick={copyInviteLink} className="friends-empty-primary">Copy your invite link</button>
          <div className="friends-empty-links">
            <Link href="/communities">Explore communities</Link>
            <Link href="/search" prefetch={false}>Find a video to watch together</Link>
          </div>
          {note && <div className="friends-empty-note" role="status">{note}</div>}
        </div>
      ) : (
        <div className="space-y-5">
          <FriendSection title="Online" rows={online} videoMeta={videoMeta} />
          <FriendSection title="Offline" rows={offline} videoMeta={videoMeta} />
        </div>
      )}
    </>
  );
}

function RequestList({ title, rows, actions, onAct }) {
  return (
    <div>
      <div className="mb-1 text-[11px] font-semibold" style={{ color: "var(--muted)" }}>{title}</div>
      <div className="space-y-1.5">
        {rows.map((u) => (
          <div key={u.handle} className="flex items-center gap-2">
            <UserMini user={u} />
            <div className="ml-auto flex gap-1">
              {actions.map(([action, text]) => <button key={action} onClick={() => onAct(action, u.handle)} className="rounded-full px-2 py-0.5 text-[11px]" style={{ border: "1px solid var(--line-2)", color: action === "reject" || action === "revoke" ? "var(--muted)" : "var(--brand)" }}>{text}</button>)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function FriendSection({ title, rows, videoMeta }) {
  if (!rows.length) return null;
  return (
    <section>
      <div className="mb-2 px-1 font-mono text-[11px]" style={{ color: "var(--brand)" }}>{title}</div>
      <div className="space-y-1.5">
        {rows.map((p) => <FriendRow key={p.handle} person={p} videoMeta={videoMeta} />)}
      </div>
    </section>
  );
}

function FriendRow({ person, videoMeta }) {
  const presence = person.presence || "offline";
  const watching = presence === "watching" && person.watching;
  // In a real party -> "Join" enters it. Just watching -> "Watch" opens the
  // same video alongside them, no party is created.
  const inParty = Boolean(watching && person.party);
  const href = !watching ? null
    : inParty
      ? `/watch/${encodeURIComponent(person.watching)}?party=${encodeURIComponent(person.party)}`
      : `/watch/${encodeURIComponent(person.watching)}`;
  const meta = watching ? videoMeta?.[person.watching] : null;
  return (
    <div className="rounded-xl px-2 py-2" style={{ background: watching ? "var(--panel-2)" : "transparent" }}>
      <div className="flex items-center gap-3">
        <Link href={`/u/${person.handle}`} className="relative" onClick={() => posthog.capture("friend_profile_viewed", { profileHandle: person.handle })}>
          <Avatar user={person} className="h-9 w-9" />
          <span className={`presence-dot presence-${presence} absolute -bottom-0.5 -right-0.5`} style={{ outline: "2px solid var(--bg)" }} />
        </Link>
        <div className="min-w-0 flex-1">
          <Link href={`/u/${person.handle}`} className="block truncate text-sm font-medium">{person.name || person.handle}</Link>
          <div className="truncate text-[11px]" style={{ color: inParty ? "var(--brand)" : "var(--muted)" }}>{inParty ? label.party : label[presence]}</div>
        </div>
        {href && <Link href={href} className="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold" style={inParty ? { background: "var(--brand)", color: "var(--brand-ink)" } : { border: "1px solid var(--brand)", color: "var(--brand)" }}>{inParty ? "Join" : "Watch"}</Link>}
      </div>
      {href && meta && (
        <Link href={href} className="mt-2 flex items-center gap-2 rounded-lg p-1.5 hover:bg-white/5" style={{ background: "var(--panel-3)" }}>
          {meta.thumbnail ? <img src={meta.thumbnail} alt="" className="h-9 w-16 shrink-0 rounded object-cover" /> : <span className="grid h-9 w-16 shrink-0 place-items-center rounded" style={{ background: "var(--panel-2)", color: "var(--muted)" }}><Play size={12} aria-hidden /></span>}
          <span className="line-clamp-2 min-w-0 flex-1 text-[11px] leading-tight" style={{ color: "var(--ink)" }}>{meta.title}</span>
        </Link>
      )}
    </div>
  );
}

function UserMini({ user }) {
  return (
    <Link href={`/u/${user.handle}`} className="flex min-w-0 flex-1 items-center gap-2" onClick={() => posthog.capture("friend_profile_viewed", { profileHandle: user.handle })}>
      <Avatar user={user} className="h-7 w-7" />
      <span className="truncate text-xs">@{user.handle}</span>
    </Link>
  );
}

function Avatar({ user, className }) {
  return user.avatar ? <img src={user.avatar} alt="" className={`${className} rounded-full object-cover`} /> : <span className={`grid ${className} place-items-center rounded-full text-xs font-bold`} style={{ background: "var(--panel-3)", color: "var(--brand)" }}>{(user.name || user.handle || "?").charAt(0).toUpperCase()}</span>;
}
