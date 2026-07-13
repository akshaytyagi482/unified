"use client";

import { useRouter } from "next/navigation";
import ConfirmButton from "./ConfirmButton";

export default function ClearHistoryButton() {
  const router = useRouter();
  return (
    <ConfirmButton
      onConfirm={async () => {
        await fetch("/api/history", { method: "DELETE", credentials: "same-origin" }).catch(() => {});
        router.refresh();
      }}
      confirmLabel="Clear all?"
      className="rounded-full px-3 py-1.5 text-xs font-semibold"
      style={{ border: "1px solid var(--line-2)", color: "var(--coral)" }}
    >
      Clear history
    </ConfirmButton>
  );
}
