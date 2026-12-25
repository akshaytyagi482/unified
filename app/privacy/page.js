export const metadata = {
  title: "Privacy Policy",
  description: "Learn what account, content and activity data YouToo uses, how it is stored, and the privacy controls available to you.",
  alternates: { canonical: "/privacy" },
};

const P = ({ children }) => <p className="mt-3 text-sm leading-relaxed" style={{ color: "var(--muted)" }}>{children}</p>;
const H = ({ children }) => <h2 className="mt-7 font-display text-lg font-bold">{children}</h2>;

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="font-display text-2xl font-extrabold">Privacy Policy</h1>
      <div className="mt-1 font-mono text-[11px]" style={{ color: "var(--muted-2)" }}>Last updated: December 2026 · plain-language beta policy</div>

      <H>What we collect</H>
      <P>Account information you provide: your handle, display name, and — if you sign up with one — your email address. If you sign in with Google, we receive your basic Google profile (name, email, and account id) to create and link your account. Passwords are never stored in readable form; we keep only a salted scrypt hash.</P>
      <P>Content you create: comments, messages and group chats, club posts and fan-art links, bounties, playlists, timestamp reactions and notes, and your profile customization (theme, backdrop, avatar).</P>
      <P>Activity that powers features: your watch history (private to you, capped at the most recent 50 videos, clearable any time), achievement counters (hours watched, categories explored, parties hosted and joined, reactions left), subscriptions, friends, and your block list.</P>
      <P>Presence: while you're online, we keep a short-lived record (it expires within about a minute of disconnecting) of whether you're online and — only if you've left "Share what I'm watching" on — which video you're watching, so friends can join you.</P>

      <H>How we use it</H>
      <P>To operate YouToo: sign you in, show your content to the people you share it with, sync watch parties, power achievements and recommendations, understand aggregate site usage, keep the service secure, respond to reports and feedback, and comply with the law. We don't sell your personal information and we don't show ads.</P>
      <P>We use Vercel Web Analytics for page views and aggregate site traffic. We also record clicks on Microsoft Edge Add-ons links so we can see which extensions visitors choose. That click event contains the extension identifier and the page placement, not your search terms or account details.</P>

      <H>Advertising</H>
      <P>YouToo shows Adsterra ads on the home and search pages. Adsterra and its advertising partners may receive your IP address, browser details and ad interactions, and may use cookies or similar technologies to deliver and measure ads. Sponsored links take you to third-party sites.</P>
      <P>Extra offers are off by default. Enabling them in the home page ad panel allows overlays and popunders there. You can turn them off in the same panel. This does not close windows already opened.</P>

      <H>Cookies</H>
      <P>We use one essential session cookie to keep you signed in (httpOnly, so scripts can't read it). Embedded videos are served by YouTube, which may set its own cookies when a video loads — those are governed by Google's policies.</P>

      <H>Sharing</H>
      <P>We share data with the providers that run YouToo's infrastructure (database, email delivery, hosting and site analytics) under appropriate safeguards, and when required by law. Video content and search results come from the YouTube Data API; watching an embedded video connects your browser to YouTube.</P>

      <H>Your choices</H>
      <P>You control what's visible: turn "Share what I'm watching" off in Customize, block users to stop them contacting you, edit or delete anything you've posted, and clear your watch history from your profile. Deleting your account removes your profile, your videos, your bounties, and your club posts and memberships.</P>
      <P>Depending on where you live, you may also have legal rights to access, correct, export, or delete your personal data — contact us through the feedback form to exercise them.</P>

      <H>Retention &amp; security</H>
      <P>We keep your data while your account is active or as needed to provide the service, then delete or anonymize it. Live chats (watch parties, club hangouts) are never stored at all — they exist only while you're in the room. We protect data in transit with HTTPS and apply standard hardening, but no system is perfectly secure.</P>

      <H>Contact</H>
      <P>Questions about privacy? Reach us through the in-product <a href="/feedback" style={{ color: "var(--brand)" }}>feedback form</a>.</P>

      <p className="mt-8 text-[11px]" style={{ color: "var(--muted-2)" }}>This policy is written in plain language for the YouToo beta. If you operate this service commercially or in regulated jurisdictions (GDPR/CCPA), have counsel review it.</p>
    </div>
  );
}
