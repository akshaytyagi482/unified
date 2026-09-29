import "./globals.css";
import { Bricolage_Grotesque, Inter, Space_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import Script from "next/script";
import { Heart, MessageCircle } from "lucide-react";
import { ThemeProvider } from "@/components/ThemeProvider";
import Nav from "@/components/Nav";
import Sidebar from "@/components/Sidebar";
import FriendsRail from "@/components/FriendsRail";
import MobileNav from "@/components/MobileNav";
import PresenceAnnouncer from "@/components/PresenceAnnouncer";
import PartyDock from "@/components/PartyDock";

// Self-hosted via next/font — no layout shift, no render-blocking CDN request.
const display = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["500", "700", "800"],
  variable: "--font-display",
  display: "swap",
});
const ui = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-ui",
  display: "swap",
});
const mono = Space_Mono({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-mono",
  display: "swap",
});

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "YouToo — watch together",
    template: "%s · YouToo",
  },
  description:
    "YouToo is a social, friendship-first video platform: real-time presence, watch parties for up to 30, channel clubs, bounty boards and timestamp reactions. Watching, together.",
  keywords: [
    "YouToo", "watch party", "social video", "channel clubs",
    "bounty board", "timestamp reactions", "video streaming",
  ],
  applicationName: "YouToo",
  authors: [{ name: "YouToo" }],
  // og/twitter images come from app/opengraph-image.js (PNG — crawlers
  // don't render SVG share images).
  openGraph: {
    type: "website",
    siteName: "YouToo",
    title: "YouToo — watch together",
    description:
      "A social reimagining of video streaming. Presence, watch parties, clubs, bounties and timestamp reactions.",
    url: SITE_URL,
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "YouToo — watch together",
    description:
      "Presence, watch parties, clubs and bounties. Watching, together.",
  },
  alternates: { canonical: "/" },
  robots: { index: true, follow: true },
  manifest: "/manifest.webmanifest",
  verification: { google: "JI8vZEb2gBG0D3YtC-vNA59GGjesfNBS_WaIT_DBh0I" },
};

export const viewport = {
  themeColor: "#071310",
  width: "device-width",
  initialScale: 1,
};

// Site-level structured data: WebSite (with a SearchAction so Google can show
// a sitelinks search box) + Organization (name/logo for the knowledge panel).
const siteJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: "YouToo",
      alternateName: "YouToo — watch together",
      url: SITE_URL,
      potentialAction: {
        "@type": "SearchAction",
        target: { "@type": "EntryPoint", urlTemplate: `${SITE_URL}/search?q={search_term_string}` },
        "query-input": "required name=search_term_string",
      },
    },
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#org`,
      name: "YouToo",
      url: SITE_URL,
      logo: { "@type": "ImageObject", url: `${SITE_URL}/icon.svg` },
      sameAs: ["https://discord.gg/6G7anVXcm", "https://paypal.me/youtootech"],
    },
  ],
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${ui.variable} ${mono.variable}`}
    >
      <head>
        <Script id="microsoft-clarity" strategy="afterInteractive">
          {`(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window, document, "clarity", "script", "xn4nquspo5");`}
        </Script>
      </head>
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(siteJsonLd) }}
        />
        <ThemeProvider>
          <div className="min-h-screen">
            <PresenceAnnouncer />
            <Nav />
            <div className="mx-auto flex max-w-[1600px] gap-0">
              <Sidebar />
              <main className="min-w-0 flex-1 px-4 py-6 pb-24 md:px-7 lg:pb-8">
                {children}
                <footer className="mt-12 border-t pt-5 text-[11px]" style={{ borderColor: "var(--line)", color: "var(--muted)" }}>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    <span>© {new Date().getFullYear()} YouToo</span>
                    <a href="/terms" style={{ color: "var(--muted)" }}>Terms</a>
                    <a href="/privacy" style={{ color: "var(--muted)" }}>Privacy</a>
                    <a href="/welcome" style={{ color: "var(--muted)" }}>About YouToo</a>
                    <a href="/feedback" style={{ color: "var(--muted)" }}>Feedback</a>
                    <a href="/extensions" style={{ color: "var(--muted)" }}>Edge extensions</a>
                    <a href="https://discord.gg/6G7anVXcm" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1" style={{ color: "var(--muted)" }}><MessageCircle size={11} aria-hidden /> Discord</a>
                    <a href="https://paypal.me/youtootech" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1" style={{ color: "var(--muted)" }}><Heart size={11} aria-hidden /> Support us</a>
                    <span className="opacity-70">Videos are embedded from their original platforms.</span>
                  </div>
                </footer>
              </main>
              <FriendsRail />
            </div>
            <MobileNav />
            <PartyDock />
          </div>
        </ThemeProvider>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
