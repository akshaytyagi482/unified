"use client";

import { useEffect, useState } from "react";
import { useSocket } from "@/lib/useSocket";

/**
 * Announces "I'm online" to the socket server as soon as the app loads —
 * on ANY page, not just watch parties. Re-announces on reconnect and on a
 * heartbeat so presence survives a socket-server restart. Renders nothing.
 */
export default function PresenceAnnouncer() {
  const socket = useSocket();
  const [me, setMe] = useState(null);

  useEffect(() => {
    fetch("/api/me", { credentials: "same-origin" })
      .then((r) => r.json())
      .then((d) => setMe(d?.user || null))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!socket || !me?.handle) return;
    const hello = () => socket.emit("presence:hello", { handle: me.handle, name: me.name || me.handle });
    hello();                       // announce now
    socket.on("connect", hello);   // and on every reconnect
    const iv = setInterval(hello, 30000); // heartbeat
    return () => { socket.off("connect", hello); clearInterval(iv); };
  }, [socket, me]);

  return null;
}