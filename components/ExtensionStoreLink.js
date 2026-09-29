"use client";

import { track } from "@vercel/analytics";

export default function ExtensionStoreLink({ href, extension, placement, className, children }) {
  return (
    <a
      className={className}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => track("extension_install_click", { extension, placement })}
    >
      {children}
    </a>
  );
}
