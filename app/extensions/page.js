import Link from "next/link";
import "./extensions.css";
import { extensions } from "@/lib/extensions";
import { SITE_URL } from "@/lib/seo";
import ExtensionStoreLink from "@/components/ExtensionStoreLink";

export const metadata = {
  title: { absolute: "Microsoft Edge Extensions for Focus, Recording & Link Checks" },
  description: "Browse four Microsoft Edge extensions by mojomo: check website links, reduce distractions, record browser tutorials, and manage screen time.",
  alternates: { canonical: "/extensions" },
  openGraph: {
    title: "Useful Microsoft Edge Extensions by mojomo",
    description: "Browser tools for website link audits, focused work, screen time management and smooth screen recordings.",
    url: "/extensions",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Useful Microsoft Edge Extensions by mojomo",
    description: "Browser tools for website link audits, focused work, screen time management and smooth screen recordings.",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "CollectionPage",
      "@id": `${SITE_URL}/extensions#webpage`,
      url: `${SITE_URL}/extensions`,
      name: "Microsoft Edge Extensions by mojomo",
      description: metadata.description,
      mainEntity: { "@id": `${SITE_URL}/extensions#extension-list` },
    },
    {
      "@type": "ItemList",
      "@id": `${SITE_URL}/extensions#extension-list`,
      name: "mojomo Microsoft Edge extensions",
      numberOfItems: extensions.length,
      itemListElement: extensions.map((product, index) => ({
        "@type": "ListItem",
        position: index + 1,
        item: {
          "@type": "SoftwareApplication",
          name: product.name,
          applicationCategory: "BrowserApplication",
          operatingSystem: "Microsoft Edge",
          description: product.description,
          url: `${SITE_URL}/extensions/${product.slug}`,
          sameAs: product.href,
          author: { "@type": "Organization", name: "mojomo" },
        },
      })),
    },
  ],
};

function ArrowIcon() {
  return <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4" fill="none"><path d="M5 15 15 5M6 5h9v9" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

function ExtensionCard({ product }) {
  return (
    <article id={product.slug} className={`extension-card extension-${product.accent}`}>
      <div className="extension-card-top">
        <div className="extension-mark" aria-hidden="true">{product.icon}</div>
        <span className="extension-number">{product.number} / 04</span>
      </div>
      <p className="extension-category">{product.category}</p>
      <h2>{product.name}</h2>
      <p className="extension-description">{product.description}</p>
      <ul className="extension-feature-list">
        {product.features.map((feature) => <li key={feature}><span aria-hidden="true">↗</span>{feature}</li>)}
      </ul>
      <div className="extension-privacy-note"><span>PRIVACY</span><p>{product.privacy}</p></div>
      <div className="extension-card-actions">
        <ExtensionStoreLink className="extension-store-button" href={product.href} extension={product.slug} placement="extension_hub">View in Microsoft Edge Add-ons <ArrowIcon /></ExtensionStoreLink>
        {product.chromeHref && <ExtensionStoreLink className="extension-store-button extension-chrome-store-button" href={product.chromeHref} extension={product.slug} placement="extension_hub_chrome">Add to Chrome <ArrowIcon /></ExtensionStoreLink>}
        <Link className="extension-privacy-link" href={`/extensions/${product.slug}`}>Extension details →</Link>
        <Link className="extension-privacy-link" href="/extensions/privacy">Privacy details</Link>
      </div>
    </article>
  );
}

export default function ExtensionsPage() {
  return (
    <div className="extensions-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <header className="extensions-hero">
        <div className="extensions-orbit extensions-orbit-one" aria-hidden="true" />
        <div className="extensions-orbit extensions-orbit-two" aria-hidden="true" />
        <div className="extensions-hero-content">
          <Link href="/" className="extensions-brand"><span className="extensions-brand-mark">Y</span> YouToo <span className="extensions-brand-divider">/</span> <span>MOJOMO TOOLS</span></Link>
          <p className="extensions-eyebrow"><span /> LINK CHECKS · FOCUS · RECORDING · SCREEN TIME</p>
          <h1>Microsoft Edge tools<br />that <em>work for you.</em></h1>
          <p className="extensions-hero-copy">Four Microsoft Edge extensions for checking links, protecting focus, recording clear walkthroughs and managing screen time. Made by mojomo.</p>
          <a className="extensions-hero-cta" href="#the-extensions">Browse the four tools <span aria-hidden="true">↓</span></a>
          <div className="extensions-hero-stats"><span><b>04</b> Edge add-ons</span><i /><span>Published by <b>mojomo</b></span></div>
        </div>
        <div className="extensions-hero-art" aria-label="Illustration of browser tools for focus, web checks and screen recording" role="img">
          <div className="extension-window extension-window-back"><div className="extension-window-bar"><span /><span /><span /></div><div className="extension-line long" /><div className="extension-line" /><div className="extension-line medium" /><div className="extension-check"><b>✓</b><span>All links checked</span><strong>248</strong></div></div>
          <div className="extension-window extension-window-front"><div className="extension-window-bar"><span /><span /><span /><label>Focus Zen</label></div><div className="extension-focus-label">FOCUS SESSION</div><div className="extension-timer">24<span>:</span>08</div><div className="extension-focus-ring"><span>DEEP<br />WORK</span></div><div className="extension-sound-bars"><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /></div></div>
          <div className="extension-record-chip"><span /> REC <b>00:42</b></div>
          <span className="extension-spark extension-spark-a" aria-hidden="true">✳</span><span className="extension-spark extension-spark-b" aria-hidden="true">✳</span>
        </div>
      </header>

      <section className="extensions-intro" id="the-extensions">
        <div><p className="extension-section-kicker">THE COLLECTION · MICROSOFT EDGE</p><h2>Different jobs.<br /><span>One better browser.</span></h2></div>
        <p>Pick a tool for the task in front of you. Each extension has its own purpose, controls and privacy disclosure on its Microsoft Add-ons listing.</p>
      </section>

      <section className="extensions-grid" aria-label="Mojomo Microsoft Edge extensions">
        {extensions.map((product) => <ExtensionCard key={product.number} product={product} />)}
      </section>

      <section className="extensions-bottom-cta">
        <div><p className="extension-section-kicker">MICROSOFT EDGE ADD-ONS</p><h2>Choose a tool for the browser task<br />you want to handle.</h2></div>
        <ExtensionStoreLink href={extensions[0].href} extension={extensions[0].slug} placement="hub_bottom_cta">Install Broken Link Checker <ArrowIcon /></ExtensionStoreLink>
      </section>
      <footer className="extensions-footer"><span>MOJOMO TOOLS · FOR MICROSOFT EDGE</span><Link href="/extensions/privacy">Privacy & data use</Link><a href="https://microsoftedge.microsoft.com/addons/search/mojomo" target="_blank" rel="noopener noreferrer">More from mojomo on Edge Add-ons <ArrowIcon /></a></footer>
    </div>
  );
}
