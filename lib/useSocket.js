"use client";

import { useEffect, useState } from "react";

/**
 * Realtime is optional. If NEXT_PUBLIC_SOCKET_URL is set (and `npm run socket`
 * is running server/socket.js), this returns a shared socket.io connection
 * that powers presence, watch-party sync and chat. If it's not set, this
 * returns null and every consumer degrades gracefully to local behaviour.
 *
 * The socket is a module-level singleton so the whole app shares one link.
 */
let _socket = null;

export function useSocket() {
  const [socket, setSocket] = useState(_socket);

  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SOCKET_URL;
    if (!url) return; // realtime not configured — stay in local mode
    if (_socket) {
      setSocket(_socket);
      return;
    }
    let cancelled = false;
    import("socket.io-client")
      .then(({ io }) => {
        if (cancelled) return;
        _socket = io(url, { transports: ["websocket"], autoConnect: true });
        setSocket(_socket);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  return socket;
}
