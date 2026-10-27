"use client";

import { useEffect, useState } from "react";

// Realtime is optional: playback and browsing stay available when the socket
// service is down. One shared client and retry timer serve every consumer.
let _socket = null;
let _socketStatus = "idle";
let _retryTimer = null;
let _retryAttempt = 0;
let _socketUrl = "";
let _socketLoad = null;
const subscribers = new Set();

function publishStatus(status) {
  _socketStatus = status;
  for (const subscriber of subscribers) subscriber();
}

function scheduleRetry() {
  if (_retryTimer || !_socket) return;
  const delay = Math.min(5 * 60_000, 10_000 * (2 ** Math.min(_retryAttempt, 5)));
  _retryAttempt += 1;
  _retryTimer = setTimeout(() => {
    _retryTimer = null;
    if (!_socket) return;
    publishStatus("reconnecting");
    _socket.connect();
  }, delay);
}

function ensureSocket() {
  const url = process.env.NEXT_PUBLIC_SOCKET_URL;
  if (!url) {
    if (_socketStatus !== "disabled") publishStatus("disabled");
    return;
  }
  if (_socket && _socketUrl === url) return;
  if (_socketLoad) return;

  _socketUrl = url;
  publishStatus("connecting");
  _socketLoad = import("socket.io-client").then(({ io }) => {
    _socket = io(url, {
      transports: ["websocket"],
      autoConnect: false,
      reconnection: false, // the shared retry schedule below is intentionally slower
      // Fetch a fresh short-lived identity on each connect/reconnect.
      auth: (cb) => {
        fetch("/api/auth/socket-token", { credentials: "same-origin" })
          .then((r) => r.json())
          .then((d) => cb(d?.token ? { token: d.token } : {}))
          .catch(() => cb({}));
      },
    });
    _socket.on("connect", () => {
      if (_retryTimer) clearTimeout(_retryTimer);
      _retryTimer = null;
      _retryAttempt = 0;
      publishStatus("connected");
    });
    _socket.on("connect_error", () => {
      publishStatus("offline");
      scheduleRetry();
    });
    _socket.on("disconnect", () => {
      publishStatus("offline");
      scheduleRetry();
    });
    _socket.connect();
  }).catch(() => {
    _socketLoad = null;
    publishStatus("offline");
  });
}

const selectConnectedSocket = () => _socketStatus === "connected" ? _socket : null;
const selectStatus = () => _socketStatus;

function useRealtimeState(select) {
  const [value, setValue] = useState(() => select());
  useEffect(() => {
    const sync = () => setValue(select());
    subscribers.add(sync);
    ensureSocket();
    sync();
    return () => subscribers.delete(sync);
  }, [select]);
  return value;
}

export function useSocket() {
  return useRealtimeState(selectConnectedSocket);
}

export function useRealtimeStatus() {
  return useRealtimeState(selectStatus);
}
