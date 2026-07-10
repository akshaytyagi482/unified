"use client";
 
import FriendsPanel from "./FriendsPanel";
 
/**
 * Desktop sidebar shell. All friends UI (header, add-friend, requests,
 * online/offline lists, empty + signed-out states) lives in FriendsPanel,
 * which is also used by the standalone page. This is only the rail wrapper.
 */
export default function FriendsRail() {
  return (
    <aside
      className="sticky top-[57px] hidden h-[calc(100vh-57px)] w-72 shrink-0 overflow-y-auto px-3 py-5 xl:block"
      style={{ borderLeft: "1px solid var(--line)" }}
    >
      <FriendsPanel />
    </aside>
  );
}
 