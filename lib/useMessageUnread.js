"use client";

import { useEffect, useState } from "react";
import { useSocket } from "@/lib/useSocket";

export function useMessageUnread(isMessagesPage) {
  const socket = useSocket();
  const [unread, setUnread] = useState(false);
  useEffect(() => { if (isMessagesPage) setUnread(false); }, [isMessagesPage]);
  useEffect(() => {
    if (!socket) return;
    const onInbox = () => { if (!isMessagesPage) setUnread(true); };
    socket.on("dm:inbox", onInbox);
    return () => socket.off("dm:inbox", onInbox);
  }, [socket, isMessagesPage]);
  return unread;
}
