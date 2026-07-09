"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useSocket } from "@/lib/useSocket";
import FriendsPanel from "./FriendsPanel";

const label = { watching: "watching now", online: "online", idle: "away", offline: "offline" };

export default function FriendsRail() {
  const socket = useSocket();
  const [me, setMe] = useState(undefined);
  const [open, setOpen] = useState(false);
  const [friends, setFriends] = useState([]);
  const [incoming, setIncoming] = useState([]);
  const [sent, setSent] = useState([]);
  const [q, setQ] = useState("");
  const [results, setResults] = useState([]);
  const [note, setNote] = useState("");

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

  useEffect(() => {
    if (!me || !q.trim()) { setResults([]); return; }
    const id = setTimeout(() => {
      fetch("/api/friends?action=search&q=" + encodeURIComponent(q.trim()), { credentials: "same-origin" })
        .then((r) => r.json()).then((d) => setResults(d.users || [])).catch(() => {});
    }, 250);
    return () => clearTimeout(id);
  }, [q, me]);

  useEffect(() => {
    if (!socket) return;
    const onPresence = (list) => {
      setFriends((prev) => prev.map((p) => {
        const hit = Array.isArray(list) && list.find((x) => x.handle === p.handle);
        return hit ? { ...p, presence: hit.presence || "online" } : p;
      }));
    };
    socket.on("presence:update", onPresence);
    return () => socket.off("presence:update", onPresence);
  }, [socket]);

  async function act(action, handle) {
    setNote("");
    const d = await fetch("/api/friends", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ action, handle }) }).then((r) => r.json()).catch(() => ({}));
    if (!d.ok) { setNote(d.error || "Could not update friends."); return; }
    if (action === "request") setNote("Request sent to @" + handle);
    await load();
  }

  const online = useMemo(() => friends.filter((p) => (p.presence || "offline") !== "offline"), [friends]);
  const offline = useMemo(() => friends.filter((p) => (p.presence || "offline") === "offline"), [friends]);

  return (
    <aside className="sticky top-[57px] hidden h-[calc(100vh-57px)] w-72 shrink-0 overflow-y-auto px-3 py-5 xl:block" style={{ borderLeft: "1px solid var(--line)" }}>
      <div className="mb-3 flex items-center justify-between px-1">
        <h2 className="font-display text-sm font-bold">Friends</h2>
        {me && <button onClick={() => setOpen((v) => !v)} className="rounded-full px-2 py-0.5 text-[11px] font-semibold" style={{ border: "1px solid var(--line-2)", color: "var(--brand)" }}>Add Friend</button>}
      </div>
      <aside className="sticky top-[57px] hidden h-[calc(100vh-57px)] w-72 shrink-0 overflow-y-auto px-3 py-5 xl:block" style={{ borderLeft: "1px solid var(--line)" }}>
      <FriendsPanel />
    </aside>
      {me === undefined ? (
        <p className="px-1 text-sm" style={{ color: "var(--muted)" }}>Loading...</p>
      ) : !me ? (
        <div className="card p-3 text-sm" style={{ color: "var(--muted)" }}>
          Sign up to get started.
          <Link href="/login" className="mt-2 block rounded-lg py-1.5 text-center text-xs font-semibold" style={{ border: "1px solid var(--line-2)", color: "var(--brand)" }}>Sign in</Link>
        </div>
      ) : (
        <>
          {open && (
            <div className="card mb-3 space-y-3 p-3">
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by username" className="w-full rounded-lg px-2.5 py-1.5 text-sm outline-none" style={{ background: "var(--panel-3)", border: "1px solid var(--line-2)", color: "var(--ink)" }} />
              {results.map((u) => (
                <div key={u.handle} className="flex items-center gap-2">
                  <UserMini user={u} />
                  <button onClick={() => act("request", u.handle)} className="ml-auto rounded-full px-2 py-0.5 text-[11px]" style={{ border: "1px solid var(--line-2)", color: "var(--brand)" }}>Send</button>
                </div>
              ))}
              {incoming.length > 0 && <RequestList title="Incoming" rows={incoming} actions={[["accept", "Accept"], ["reject", "Reject"]]} onAct={act} />}
              {sent.length > 0 && <RequestList title="Sent" rows={sent} actions={[["revoke", "Revoke"]]} onAct={act} />}
              {note && <div className="text-[11px]" style={{ color: "var(--brand)" }}>{note}</div>}
            </div>
          )}

          {friends.length === 0 ? (
            <p className="px-1 text-sm" style={{ color: "var(--muted)" }}>No friends yet.</p>
          ) : (
            <div className="space-y-5">
              <FriendSection title="Online" rows={online} />
              <FriendSection title="Offline" rows={offline} />
            </div>
          )}
        </>
      )}
    </aside>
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

function FriendSection({ title, rows }) {
  if (!rows.length) return null;
  return (
    <section>
      <div className="mb-2 px-1 font-mono text-[11px]" style={{ color: "var(--brand)" }}>{title}</div>
      <div className="space-y-1.5">
        {rows.map((p) => <FriendRow key={p.handle} person={p} />)}
      </div>
    </section>
  );
}

function FriendRow({ person }) {
  const presence = person.presence || "offline";
  return (
    <div className="flex items-center gap-3 rounded-xl px-2 py-2" style={{ background: presence === "watching" ? "var(--panel-2)" : "transparent" }}>
      <Link href={`/u/${person.handle}`} className="relative">
        <Avatar user={person} className="h-9 w-9" />
        <span className={`presence-dot presence-${presence} absolute -bottom-0.5 -right-0.5`} style={{ outline: "2px solid var(--bg)" }} />
      </Link>
      <div className="min-w-0 flex-1">
        <Link href={`/u/${person.handle}`} className="block truncate text-sm font-medium">{person.name || person.handle}</Link>
        <div className="truncate text-[11px]" style={{ color: "var(--muted)" }}>{label[presence]}</div>
      </div>
    </div>
  );
}

function UserMini({ user }) {
  return (
    <Link href={`/u/${user.handle}`} className="flex min-w-0 flex-1 items-center gap-2">
      <Avatar user={user} className="h-7 w-7" />
      <span className="truncate text-xs">@{user.handle}</span>
    </Link>
  );
}

function Avatar({ user, className }) {
  return user.avatar ? <img src={user.avatar} alt="" className={`${className} rounded-full object-cover`} /> : <span className={`grid ${className} place-items-center rounded-full text-xs font-bold`} style={{ background: "var(--panel-3)", color: "var(--brand)" }}>{(user.name || user.handle || "?").charAt(0).toUpperCase()}</span>;
}
