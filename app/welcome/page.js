import Link from "next/link";
import { ArrowRight, Check, Clapperboard, Globe2, MessageCircle, Play, ShieldCheck, Sparkles, Users, Zap } from "lucide-react";
import WelcomeMode from "@/components/WelcomeMode";

export const metadata = {
  title: { absolute: "YouToo | Watch YouTube Together with Friends (100% Free & No Signup)" },
  description: "YouToo is a free watch party platform to sync YouTube videos with friends. Start a room, share a link, and watch together with live chat and no ads.",
  keywords: ["watch YouTube together", "free watch party", "watch videos with friends", "Watch2Gether alternative", "virtual movie night", "watch YouTube together on phone"],
  alternates: { canonical: "/welcome" },
  openGraph: {
    title: "YouToo | Watch YouTube Together with Friends",
    description: "A free, low-lag way to start a YouTube watch party with friends.",
    url: "/welcome",
  },
};

const faqs = [
  ["How do I watch YouTube together on my phone?", "Open YouToo, choose a video, start a watch party, then send the invite link. Friends can join from the link on mobile or desktop."],
  ["Do my friends need to sign up?", "They can open an invite and watch the video without a complicated setup. An account unlocks social features such as friends, chat history, and notifications."],
  ["What video platforms does YouToo support?", "YouToo is built for YouTube videos and YouTube links. Everyone gets their own playback controls while the party keeps play, pause, and seeking in sync."],
  ["Is YouToo free?", "Yes. YouToo is free to use and does not add ads on top of the video experience."],
];

export default function WelcomePage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "SoftwareApplication", name: "YouToo", applicationCategory: "EntertainmentApplication", operatingSystem: "Web", offers: { "@type": "Offer", price: "0", priceCurrency: "USD" }, description: "A free watch party platform to sync YouTube videos with friends." },
      { "@type": "FAQPage", mainEntity: faqs.map(([name, text]) => ({ "@type": "Question", name, acceptedAnswer: { "@type": "Answer", text } })) },
    ],
  };

  return (
    <div className="welcome-page pb-10">
      <WelcomeMode />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <header className="welcome-header"><div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6"><Link href="/welcome" className="flex items-center gap-2.5" aria-label="YouToo welcome page"><span className="relative inline-flex h-9 w-9 items-center justify-center"><svg viewBox="0 0 40 40" className="h-9 w-9"><path d="M7 8 L27 20 L7 32 Z" fill="var(--brand-2)" opacity=".55" /><path d="M14 8 L34 20 L14 32 Z" fill="var(--brand)" /></svg></span><span className="font-display text-[22px] font-extrabold tracking-tight">You<span style={{ color: "var(--brand)" }}>too</span></span></Link><div className="flex items-center gap-2"><Link href="/parties" className="hidden rounded-full px-3 py-1.5 text-xs font-semibold sm:inline-flex" style={{ color: "var(--ink)" }}>Live parties</Link><Link href="/login" className="btn-brand rounded-full px-4 py-2 text-xs">Get started</Link></div></div></header>

      <section className="welcome-hero relative overflow-hidden rounded-3xl px-5 py-12 sm:px-10 sm:py-16 lg:px-14 lg:py-20">
        <div className="welcome-orb welcome-orb-one" />
        <div className="welcome-orb welcome-orb-two" />
        <div className="relative max-w-3xl">
          <div className="welcome-kicker"><Sparkles size={14} /> The better way to watch together</div>
          <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.02] tracking-tight sm:text-6xl lg:text-7xl">
            Watch together. Chat together. <span style={{ color: "var(--brand)" }}>Belong together.</span>
          </h1>
          <p className="mt-6 max-w-2xl text-base leading-relaxed sm:text-lg" style={{ color: "var(--muted)" }}>
            YouToo is a free social video platform. Watch YouTube together, chat while you watch, see what friends are watching, join clubs, and build a community around what you love.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/watch/aurora-from-orbit" className="btn-brand inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm"><Play size={16} fill="currentColor" /> Start a watch party</Link>
            <Link href="/parties" className="inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold" style={{ border: "1px solid var(--line-2)", color: "var(--ink)" }}>Explore live parties <ArrowRight size={16} /></Link>
          </div>
          <div className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-xs font-semibold" style={{ color: "var(--muted)" }}>
            <span className="inline-flex items-center gap-1.5"><Check size={14} style={{ color: "var(--brand)" }} /> Free to use</span>
            <span className="inline-flex items-center gap-1.5"><Check size={14} style={{ color: "var(--brand)" }} /> No extra ads</span>
            <span className="inline-flex items-center gap-1.5"><Check size={14} style={{ color: "var(--brand)" }} /> Works on phone and desktop</span>
          </div>
        </div>
        <div className="welcome-preview" aria-hidden="true">
          <div className="welcome-preview-bar"><span /><span /><span /></div>
          <div className="welcome-preview-video"><div className="welcome-preview-play"><Play size={23} fill="currentColor" /></div><div className="welcome-preview-live">LIVE PARTY · 3 FRIENDS</div></div>
          <div className="welcome-preview-chat"><span>Alex joined the party</span><b>Ready when you are ✨</b><span className="self">Let&apos;s go</span></div>
        </div>
      </section>

      <section className="mt-16">
        <div className="max-w-2xl">
          <p className="font-mono text-xs uppercase tracking-[0.18em]" style={{ color: "var(--brand)" }}>What YouToo is</p>
          <h2 className="mt-3 font-display text-3xl font-bold sm:text-4xl">A place to watch, talk, discover, and build community around video.</h2>
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <Feature icon={<Play size={22} />} title="Watch videos together" text="Sync play, pause, and seeking with the people you invited." />
          <Feature icon={<MessageCircle size={22} />} title="Chat while watching" text="Send party chat, DMs, reactions, and invitations in the moment." />
          <Feature icon={<Zap size={22} />} title="See friends watching" text="Know when friends are online and what they are watching alongside." />
          <Feature icon={<Users size={22} />} title="Join channel clubs" text="Find people who care about the same creators, videos, and interests." />
          <Feature icon={<Clapperboard size={22} />} title="Build communities" text="Create groups, start conversations, and turn viewers into regulars." />
        </div>
      </section>

      <section className="mt-20 grid items-center gap-10 lg:grid-cols-[.9fr_1.1fr]">
        <div className="welcome-step-card order-2 lg:order-1">
          <div className="welcome-step-line" />
          {[["1", "Pick a YouTube video"], ["2", "Start your watch party"], ["3", "Send your friends one link"]].map(([number, text], index) => <div key={number} className="welcome-step"><span>{number}</span><div><b>{text}</b><p>{index === 0 ? "Find a video your group wants to watch." : index === 1 ? "Your party starts in a tap — no complicated room setup." : "Friends join on their phone or desktop and you are ready."}</p></div></div>)}
        </div>
        <div className="order-1 lg:order-2">
          <p className="font-mono text-xs uppercase tracking-[0.18em]" style={{ color: "var(--brand)" }}>How to start a YouToo watch party</p>
          <h2 className="mt-3 font-display text-3xl font-bold sm:text-4xl">From &ldquo;want to watch this?&rdquo; to everyone watching in seconds.</h2>
          <p className="mt-4 leading-relaxed" style={{ color: "var(--muted)" }}>No downloads, no browser extensions, and no complicated invite flow. YouToo keeps the setup small so the hangout can be the main thing.</p>
          <Link href="/watch/aurora-from-orbit" className="mt-6 inline-flex items-center gap-2 text-sm font-bold" style={{ color: "var(--brand)" }}>Try a watch party <ArrowRight size={16} /></Link>
        </div>
      </section>

      <section className="mt-20 rounded-3xl p-6 sm:p-10" style={{ background: "var(--panel)", border: "1px solid var(--line)" }}>
        <div className="grid gap-7 md:grid-cols-3">
          <Info icon={<Globe2 size={21} />} title="Supported video platform" text="YouToo is made for YouTube — paste a link or choose a video and watch it together." />
          <Info icon={<ShieldCheck size={21} />} title="Your controls stay yours" text="Each viewer keeps personal captions, speed, quality, and visual settings." />
          <Info icon={<Clapperboard size={21} />} title="More than a player" text="Discover live parties, make friends, send DMs, create clubs, and share reactions." />
        </div>
      </section>

      <section className="mt-20">
        <p className="font-mono text-xs uppercase tracking-[0.18em]" style={{ color: "var(--brand)" }}>Answers before you join</p>
        <h2 className="mt-3 font-display text-3xl font-bold sm:text-4xl">Watch together without the usual friction.</h2>
        <div className="mt-8 grid gap-3 md:grid-cols-2">
          {faqs.map(([question, answer]) => <details key={question} className="welcome-faq"><summary>{question}</summary><p>{answer}</p></details>)}
        </div>
      </section>

      <section className="welcome-cta mt-20 rounded-3xl px-6 py-12 text-center sm:px-10">
        <p className="font-mono text-xs uppercase tracking-[0.18em]" style={{ color: "var(--brand)" }}>Your next hangout is one link away</p>
        <h2 className="mx-auto mt-3 max-w-2xl font-display text-3xl font-bold sm:text-5xl">Bring the video. We&apos;ll bring everyone together.</h2>
        <div className="mt-7 flex flex-wrap justify-center gap-3"><Link href="/watch/aurora-from-orbit" className="btn-brand rounded-xl px-5 py-3 text-sm">Start watching free</Link><Link href="/parties" className="rounded-xl px-5 py-3 text-sm font-semibold" style={{ border: "1px solid var(--line-2)", color: "var(--ink)" }}>See parties happening now</Link></div>
      </section>
    </div>
  );
}

function Feature({ icon, title, text }) { return <article className="welcome-feature"><span>{icon}</span><h3>{title}</h3><p>{text}</p></article>; }
function Info({ icon, title, text }) { return <div className="flex gap-3"><span className="shrink-0" style={{ color: "var(--brand)" }}>{icon}</span><div><h3 className="text-sm font-bold">{title}</h3><p className="mt-1 text-sm leading-relaxed" style={{ color: "var(--muted)" }}>{text}</p></div></div>; }
