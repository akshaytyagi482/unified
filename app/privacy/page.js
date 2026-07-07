export const metadata = { title: "Privacy Policy", description: "How YouToo handles your data." };

const P = ({ children }) => <p className="mt-3 text-sm leading-relaxed" style={{ color: "var(--muted)" }}>{children}</p>;
const H = ({ children }) => <h2 className="mt-7 font-display text-lg font-bold">{children}</h2>;

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="font-display text-2xl font-extrabold">Privacy Policy</h1>
      <div className="mt-1 font-mono text-[11px]" style={{ color: "var(--muted-2)" }}>Last updated: template — review with counsel before launch.</div>

      <div className="mt-4 rounded-xl px-3 py-2 text-xs" style={{ background: "var(--panel-2)", border: "1px solid var(--line)", color: "var(--amber)" }}>
        This is a starting template, not legal advice. Adapt it to your actual data practices and jurisdiction (e.g. GDPR/CCPA) before launch.
      </div>

      <H>What we collect</H>
      <P>Account information you provide (handle, display name, and — if you sign up that way — email address). If you sign in with Google, we receive basic profile information from Google to create your account. We also store the content you create on YouToo (messages, club posts, fan-art links, bounties, reactions) and basic technical data needed to run the service (such as session cookies).</P>

      <H>How we use it</H>
      <P>To operate YouToo: to sign you in, show your content to the people you share it with, keep the service secure, respond to reports and feedback, and comply with the law. We don’t sell your personal information.</P>

      <H>Cookies</H>
      <P>We use a session cookie to keep you signed in. It’s essential to the service. We don’t use advertising cookies.</P>

      <H>Sharing</H>
      <P>We share data with service providers that help us run YouToo (for example, our database and email providers) under appropriate safeguards, and when required by law. Embedded videos are served by their original platforms, which may set their own cookies when a video loads.</P>

      <H>Your choices</H>
      <P>You can edit or delete content you’ve posted, and request deletion of your account. Depending on where you live, you may have rights to access, correct, export, or delete your personal data; contact us through the feedback form to exercise them.</P>

      <H>Retention & security</H>
      <P>We keep your data for as long as your account is active or as needed to provide the service, then delete or anonymize it. We use reasonable technical measures to protect your data, but no system is perfectly secure.</P>

      <H>Contact</H>
      <P>Questions about privacy? Reach us through the in-product feedback form.</P>
    </div>
  );
}
