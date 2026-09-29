import Link from "next/link";
import "../extensions.css";

const listings = [
  {
    name: "Broken Link Checker",
    href: "https://microsoftedge.microsoft.com/addons/detail/broken-link-checker/ianjgadiiiljcobbchhnpcdbcjbjellg",
    detail: "Microsoft’s listing says the extension does not collect personal data. It says report samples are stored locally, and link checks are sent directly from the browser to destination websites. Those websites may log requests, including the visitor’s IP address.",
  },
  {
    name: "Focus Zen",
    href: "https://microsoftedge.microsoft.com/addons/detail/focus-zen/oogbmgaoefhlblecnonjleilbhmeaebb",
    detail: "Microsoft’s listing says the extension does not collect personal data. The developer’s listing description says settings, focus statistics and custom rules are stored in browser storage, with no account, analytics or tracking.",
  },
  {
    name: "Tab Screen Recorder — Smooth Cursor & Zoom",
    href: "https://microsoftedge.microsoft.com/addons/detail/tab-screen-recorder-%E2%80%94-smo/bopjcmpmcabmlicplhihkdnacogkkdec",
    detail: "Microsoft’s listing says the extension does not collect personal data. Its description says recordings can be saved locally as WebM files. Review the current listing for its complete permissions and data declaration.",
  },
  {
    name: "Stilltime — Screen Time & Focus",
    href: "https://microsoftedge.microsoft.com/addons/detail/stilltime-%E2%80%94-screen-time-/mkobmcdjbomccbppnfcpjfhpniipbifn",
    detail: "Microsoft’s listing says no personal data is collected. The developer says browsing activity and settings stay in Edge local storage, with no account or cloud sync. Blocking top-level navigation on a selected site requires granting the extension access to that domain.",
  },
];

export const metadata = {
  title: "Extension Privacy & Data Use",
  description: "Privacy information for mojomo’s Microsoft Edge extensions, based on their current Microsoft Edge Add-ons disclosures.",
  alternates: { canonical: "/extensions/privacy" },
  openGraph: {
    title: "Privacy & Data Use for mojomo Edge Extensions",
    description: "Review Microsoft Edge Add-ons privacy disclosures for Broken Link Checker, Focus Zen, Tab Screen Recorder and Stilltime.",
    url: "/extensions/privacy",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Privacy & Data Use for mojomo Edge Extensions",
    description: "Review the current Edge Add-ons privacy disclosures for all four mojomo extensions.",
  },
};

export default function ExtensionPrivacyPage() {
  return (
    <main className="extension-privacy-page">
      <Link href="/extensions" className="extension-privacy-back">← All extensions</Link>
      <p className="extension-section-kicker">MOJOMO TOOLS · PRIVACY</p>
      <h1>Privacy & data use</h1>
      <p className="extension-privacy-lead">This page summarizes the privacy disclosures visible on each extension’s Microsoft Edge Add-ons listing. Microsoft’s listing is the source of truth for its current declaration, requested permissions and changes over time.</p>
      <div className="extension-privacy-callout"><strong>What “no personal data collected” means here</strong><p>Microsoft currently displays a “No personal data collected” disclosure on each of the four listings. That is the developer’s store declaration. It does not mean websites visited or checked by a browser extension cannot independently receive or log ordinary network requests.</p></div>
      <div className="extension-privacy-list">
        {listings.map((item, index) => <article key={item.name}><span>0{index + 1}</span><div><h2>{item.name}</h2><p>{item.detail}</p><a href={item.href} target="_blank" rel="noopener noreferrer">Read the current Microsoft listing ↗</a></div></article>)}
      </div>
      <p className="extension-privacy-updated">Prepared September 29, 2026 from the public Microsoft Edge Add-ons product listings. For a privacy question about an extension, contact its developer through the listing.</p>
    </main>
  );
}
