import Link from "next/link";
import { notFound } from "next/navigation";
import "../extensions.css";
import { extensions, extensionBySlug } from "@/lib/extensions";
import { SITE_URL } from "@/lib/seo";
import ExtensionStoreLink from "@/components/ExtensionStoreLink";

export function generateStaticParams() {
  return extensions.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const product = extensionBySlug[slug];
  if (!product) return {};
  const title = product.metaTitle || `${product.name} for Microsoft Edge`;
  return {
    title,
    description: product.metaDescription,
    alternates: { canonical: `/extensions/${product.slug}` },
    openGraph: {
      title: `${title} | YouToo`,
      description: product.metaDescription,
      url: `/extensions/${product.slug}`,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: product.metaDescription,
    },
  };
}

function productJsonLd(product) {
  const graph = [
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "YouToo", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "Edge Extensions", item: `${SITE_URL}/extensions` },
        { "@type": "ListItem", position: 3, name: product.name, item: `${SITE_URL}/extensions/${product.slug}` },
      ],
    },
  ];
  if (product.privacyVerified) {
    graph.push({
      "@type": "SoftwareApplication",
      "@id": `${SITE_URL}/extensions/${product.slug}#software`,
      name: product.name,
      applicationCategory: "BrowserApplication",
      operatingSystem: "Microsoft Edge",
      description: product.description,
      url: `${SITE_URL}/extensions/${product.slug}`,
      sameAs: product.href,
      author: { "@type": "Organization", name: "mojomo" },
    });
  }
  graph.push({
    "@type": "FAQPage",
    mainEntity: product.faqs.map(([question, answer]) => ({
      "@type": "Question", name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  });
  return { "@context": "https://schema.org", "@graph": graph };
}

function ArrowIcon() {
  return <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4" fill="none"><path d="M5 15 15 5M6 5h9v9" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

export default async function ExtensionDetailPage({ params }) {
  const { slug } = await params;
  const product = extensionBySlug[slug];
  if (!product) notFound();
  const related = extensions.filter((item) => item.slug !== slug && item.privacyVerified);

  return (
    <div className="extension-detail-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd(product)) }} />
      <nav className="extension-detail-breadcrumb" aria-label="Breadcrumb"><Link href="/">YouToo</Link><span>/</span><Link href="/extensions">Edge extensions</Link><span>/</span><span aria-current="page">{product.name}</span></nav>
      <header className={`extension-detail-hero extension-${product.accent}`}>
        <div className="extension-detail-copy">
          <p className="extension-category">MICROSOFT EDGE · {product.category}</p>
          <h1>{product.name}</h1>
          <p className="extension-detail-tagline">{product.tagline}</p>
          <p className="extension-detail-description">{product.description}</p>
          <div className="extension-detail-actions">
            <ExtensionStoreLink className="extension-detail-store" href={product.href} extension={product.slug} placement="extension_detail">{product.privacyVerified ? "Get it from Microsoft Edge Add-ons" : "Open Microsoft Edge Add-ons listing"}<ArrowIcon /></ExtensionStoreLink>
            {product.chromeHref && <ExtensionStoreLink className="extension-detail-chrome-store" href={product.chromeHref} extension={product.slug} placement="extension_detail_chrome">Add to Chrome <ArrowIcon /></ExtensionStoreLink>}
            <Link className="extension-detail-back" href="/extensions">Browse all extensions</Link>
          </div>
        </div>
        <div className="extension-detail-symbol" aria-hidden="true"><span>{product.icon}</span><i /><i /><i /></div>
      </header>

      <section className="extension-detail-audience"><span>MADE FOR</span><p>{product.audience}</p></section>

      {product.features.length > 0 ? (
        <section className="extension-detail-section">
          <p className="extension-section-kicker">WHAT IT CAN DO</p>
          <h2>Useful features, built around the task.</h2>
          <div className="extension-detail-features">
            {product.features.map((feature, index) => <article key={feature}><span>0{index + 1}</span><p>{feature}</p><b aria-hidden="true">↗</b></article>)}
          </div>
        </section>
      ) : (
        <section className="extension-detail-section extension-unverified"><p className="extension-section-kicker">LISTING STATUS</p><h2>We can’t confirm the product details yet.</h2><p>The Microsoft Add-ons URL supplied for this extension currently resolves without a product listing. Its product name, features, compatibility, permissions and privacy statement are not available for us to describe accurately. Check Microsoft’s page for the latest information.</p><a href={product.href} target="_blank" rel="noopener noreferrer">Check the Microsoft listing <ArrowIcon /></a></section>
      )}

      {product.workflow.length > 0 && <section className="extension-detail-workflow"><div><p className="extension-section-kicker">HOW TO USE IT</p><h2>How {product.name}<br />fits your workflow.</h2></div><ol>{product.workflow.map((step, index) => <li key={step}><span>0{index + 1}</span><p>{step}</p></li>)}</ol></section>}

      <section className="extension-detail-privacy" id="privacy">
        <div className="extension-detail-privacy-icon" aria-hidden="true">◈</div>
        <div><p className="extension-section-kicker">PRIVACY & DATA USE</p><h2>{product.privacyVerified ? "What the store says" : "Privacy disclosure unavailable"}</h2><p>{product.privacy}</p><Link href="/extensions/privacy">Read the collection privacy summary →</Link></div>
      </section>

      <section className="extension-detail-faq">
        <p className="extension-section-kicker">COMMON QUESTIONS</p>
        <h2>Before you install.</h2>
        <div>{product.faqs.map(([question, answer]) => <details key={question}><summary>{question}<span aria-hidden="true">+</span></summary><p>{answer}</p></details>)}</div>
      </section>

      {related.length > 0 && <section className="extension-related"><div><p className="extension-section-kicker">MORE BY MOJOMO</p><h2>Another tool for your browser.</h2></div><div>{related.map((item) => <Link key={item.slug} href={`/extensions/${item.slug}`}><span>{item.category}</span><strong>{item.name}</strong><b aria-hidden="true">↗</b></Link>)}</div></section>}
      <footer className="extensions-footer"><span>MOJOMO TOOLS · FOR MICROSOFT EDGE</span><Link href="/extensions">All extensions</Link><Link href="/extensions/privacy">Privacy & data use</Link></footer>
    </div>
  );
}
