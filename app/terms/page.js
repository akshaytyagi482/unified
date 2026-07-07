export const metadata = { title: "Terms of Service", description: "The terms for using YouToo." };

const P = ({ children }) => <p className="mt-3 text-sm leading-relaxed" style={{ color: "var(--muted)" }}>{children}</p>;
const H = ({ children }) => <h2 className="mt-7 font-display text-lg font-bold">{children}</h2>;

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="font-display text-2xl font-extrabold">Terms of Service</h1>
      <div className="mt-1 font-mono text-[11px]" style={{ color: "var(--muted-2)" }}>Last updated: template — review with counsel before launch.</div>

      <div className="mt-4 rounded-xl px-3 py-2 text-xs" style={{ background: "var(--panel-2)", border: "1px solid var(--line)", color: "var(--amber)" }}>
        This is a starting template, not legal advice. Have a lawyer adapt it to your jurisdiction before you launch publicly.
      </div>

      <H>1. Accepting these terms</H>
      <P>By creating an account or using YouToo, you agree to these terms. If you don’t agree, please don’t use the service. You must be at least 13 (or the minimum digital-consent age in your country) to use YouToo.</P>

      <H>2. Your account</H>
      <P>You’re responsible for your account and for keeping your credentials secure. You agree to provide accurate information and to let us know promptly of any unauthorized use. We may suspend or remove accounts that violate these terms.</P>

      <H>3. Content and conduct</H>
      <P>You own the content you post, and you grant YouToo a licence to host and display it so the service can function. You’re responsible for what you post. You agree not to post unlawful, hateful, harassing, infringing, or sexually exploitative content, spam, or malware, and not to abuse, harass, or impersonate others.</P>
      <P>Videos on YouToo are embedded from their original platforms (for example, YouTube) and remain subject to those platforms’ terms. You agree not to use YouToo to infringe anyone’s intellectual property.</P>

      <H>4. Moderation</H>
      <P>We may remove content or restrict accounts that violate these terms or that we reasonably believe are harmful. You can report content in-product; we review reports but don’t guarantee any particular outcome or timeframe.</P>

      <H>5. Disclaimers and liability</H>
      <P>YouToo is provided “as is,” without warranties of any kind. To the fullest extent permitted by law, we’re not liable for indirect, incidental, or consequential damages, and our total liability is limited as permitted by applicable law.</P>

      <H>6. Changes</H>
      <P>We may update these terms; material changes will be posted here with a new date. Continued use after changes means you accept the updated terms.</P>

      <H>7. Contact</H>
      <P>Questions about these terms? Reach us through the in-product feedback form.</P>
    </div>
  );
}
