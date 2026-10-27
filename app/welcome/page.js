import Link from "next/link";
import { ArrowRight, Check, Clapperboard, Globe2, Lock, MessageCircle, Play, Radio, ShieldCheck, Smartphone, Sparkles, Users, Zap } from "lucide-react";
import WelcomeMode from "@/components/WelcomeMode";
import TourLink from "@/components/TourLink";
import { getVideos } from "@/lib/data";

export const metadata = {
  title: { absolute: "Watch YouTube Together Free | YouToo" },
  description: "Create a free YouTube watch party, invite friends with one link, and chat in sync. Join from phone or desktop—no app or account needed.",
  keywords: [
    "watch YouTube together",
    "watch YouTube videos together",
    "watch party",
    "free watch party",
    "watch videos with friends",
    "watch YouTube together online free",
    "sync YouTube watch party",
    "watch YouTube together on phone",
    "online movie night",
    "Watch2Gether alternative",
    "Teleparty alternative",
  ],
  alternates: { canonical: "/welcome" },
  openGraph: {
    title: "Watch YouTube Together with Friends (Free) | YouToo",
    description: "Create a free, in-sync YouTube watch party. Invite friends with one link, chat while you watch, and start in seconds.",
    url: "/welcome",
  },
};

const faqs = [
  ["Can I watch YouTube with friends online?", "Yes. Create a free watch party on YouToo, paste or pick a YouTube video, and share the invite link. Everyone who opens it watches the same video in sync — play, pause, and seek stay aligned across the whole room."],
  ["Is it free?", "Yes. YouToo is free to use and does not add ads on top of the video experience."],
  ["Do friends need an account?", "No. Anyone with the invite link can open the room and start watching without signing up — they just pick a nickname. Creating a YouToo account unlocks extras like friends, chat history, notifications, and communities."],
  ["Does it work on mobile?", "Yes. YouToo is built for the web and works on phones and desktops alike. Friends join from the same link on whatever device they are using — no app to install and no browser extension."],
  ["How does synchronized playback work?", "One person hosts the room and controls the video. When the host plays, pauses, or seeks, YouToo broadcasts that same position to everyone in the party so you all stay on the same frame. Each viewer keeps their own captions, speed, quality, and filters."],
  ["Are watch parties public or private?", "Both. You can keep a party invite-only by sharing the link with just your friends, or list it publicly so anyone browsing live parties can drop in. You control who can join."],
  ["What video platforms does YouToo support?", "YouToo is built for YouTube videos and YouTube links. Everyone gets their own playback controls while the party keeps play, pause, and seeking in sync."],
];

export default async function WelcomePage() {
  const videos = await getVideos();
  const watchHref = videos[0]?.slug ? `/watch/${encodeURIComponent(videos[0].slug)}` : "/search";
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        name: "YouToo",
        applicationCategory: "EntertainmentApplication",
        operatingSystem: "Web",
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        description: "A free watch party platform to sync YouTube videos with friends in perfect sync.",
      },
      {
        "@type": "HowTo",
        name: "How to watch YouTube together on YouToo",
        totalTime: "PT1M",
        step: [
          { "@type": "HowToStep", name: "Open YouToo and pick a YouTube video", text: "Choose any YouTube video or paste a link to start your room." },
          { "@type": "HowToStep", name: "Start a watch party", text: "Your synchronized room opens in one tap — no downloads or extensions." },
          { "@type": "HowToStep", name: "Share the invite link", text: "Send one link to friends on phone or desktop and everyone watches in sync." },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: faqs.map(([name, text]) => ({ "@type": "Question", name, acceptedAnswer: { "@type": "Answer", text } })),
      },
    ],
  };

  return (
    <div className="welcome-page pb-10">
      <WelcomeMode />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <header className="welcome-header"><div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6"><Link href="/welcome" className="flex items-center gap-2.5" aria-label="YouToo welcome page"><span className="relative inline-flex h-9 w-9 items-center justify-center"><svg viewBox="0 0 40 40" className="h-9 w-9"><path d="M7 8 L27 20 L7 32 Z" fill="var(--brand-2)" opacity=".55" /><path d="M14 8 L34 20 L14 32 Z" fill="var(--brand)" /></svg></span><span className="font-display text-[22px] font-extrabold tracking-tight">You<span style={{ color: "var(--brand)" }}>too</span></span></Link><div className="flex items-center gap-2"><Link href="/parties" className="hidden rounded-full px-3 py-1.5 text-xs font-semibold sm:inline-flex" style={{ color: "var(--ink)" }}>Live parties</Link><Link href="/demo-room" className="hidden rounded-full px-4 py-2 text-xs font-bold sm:inline-flex" style={{ border: "1px solid var(--line-2)", color: "var(--ink)" }}>Try the demo</Link><Link href={watchHref} className="btn-brand rounded-full px-4 py-2 text-xs">Watch a video</Link></div></div></header>

      <section className="welcome-hero relative overflow-hidden rounded-3xl px-5 py-12 sm:px-10 sm:py-16 lg:px-14 lg:py-20">
        <div className="welcome-orb welcome-orb-one" />
        <div className="welcome-orb welcome-orb-two" />
        <div className="welcome-starfield" aria-hidden="true"><i /><i /><i /><i /><i /><i /></div>
        <div className="relative max-w-3xl">
          <div className="welcome-kicker"><Sparkles size={14} /> The better way to watch together</div>
          <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.02] tracking-tight sm:text-6xl lg:text-7xl">
            Watch YouTube videos together <span style={{ color: "var(--brand)" }}>in perfect sync.</span>
          </h1>
          <p className="mt-6 max-w-2xl text-base leading-relaxed sm:text-lg" style={{ color: "var(--muted)" }}>
            Create a free room, send one link, and watch the same video with friends while you chat — no app to install, no account needed to start.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <TourLink href="/demo-room" className="btn-brand inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm"><Users size={16} /> Step into a demo room <ArrowRight size={15} /></TourLink>
            <TourLink href={watchHref} className="inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold" style={{ border: "1px solid var(--line-2)", color: "var(--ink)" }}><Play size={16} fill="currentColor" /> Watch a video now</TourLink>
            <Link href="/parties" className="inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold" style={{ border: "1px solid var(--line-2)", color: "var(--ink)" }}>Explore live parties <ArrowRight size={16} /></Link>
          </div>
          <div className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-xs font-semibold" style={{ color: "var(--muted)" }}>
            <span className="inline-flex items-center gap-1.5"><Check size={14} style={{ color: "var(--brand)" }} /> Free to use</span>
            <span className="inline-flex items-center gap-1.5"><Check size={14} style={{ color: "var(--brand)" }} /> No sign-up to start</span>
            <span className="inline-flex items-center gap-1.5"><Check size={14} style={{ color: "var(--brand)" }} /> Works on phone and desktop</span>
          </div>
        </div>
        <div className="welcome-preview welcome-preview-float" aria-hidden="true">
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
          <Feature icon={<Users size={22} />} title="Join communities" text="Find people who care about the same creators, videos, and interests." />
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
          <TourLink href={watchHref} className="mt-6 inline-flex items-center gap-2 text-sm font-bold" style={{ color: "var(--brand)" }}>Try a video now <ArrowRight size={16} /></TourLink>
        </div>
      </section>

      <section className="mt-20">
        <div className="max-w-2xl">
          <p className="font-mono text-xs uppercase tracking-[0.18em]" style={{ color: "var(--brand)" }}>How synchronized playback works</p>
          <h2 className="mt-3 font-display text-3xl font-bold sm:text-4xl">Everyone stays on the same frame — without the usual friction.</h2>
          <p className="mt-4 leading-relaxed" style={{ color: "var(--muted)" }}>YouToo keeps the room in sync while leaving each viewer in control. Here is what that means in practice.</p>
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <Explain icon={<Radio size={21} />} title="One shared playback anchor" text="The host controls the video. When they play, pause, or seek, YouToo broadcasts that exact position to everyone in the room, so you all watch the same moment together." />
          <Explain icon={<Check size={21} />} title="No sign-up to start" text="Open an invite and watch the video right away — guests just pick a nickname. An account is optional and only unlocks social extras like friends and chat history." />
          <Explain icon={<MessageCircle size={21} />} title="Chat while watching" text="Talk in the party chat, drop timestamp reactions, and send DMs without leaving the video. The conversation stays in the moment." />
          <Explain icon={<Lock size={21} />} title="Public or private rooms" text="Keep a party invite-only by sharing the link with friends, or list it publicly so anyone browsing live parties can join. You decide who's in." />
          <Explain icon={<Smartphone size={21} />} title="Works on phone and desktop" text="YouToo is web-first and responsive. Friends join from the same link on any device — no app to install and no browser extension." />
          <Explain icon={<ShieldCheck size={21} />} title="Your controls stay yours" text="Sync is shared, but your experience is personal: each viewer keeps their own captions, speed, quality, and visual settings." />
        </div>
      </section>

      <section className="mt-20 rounded-3xl p-6 sm:p-10" style={{ background: "var(--panel)", border: "1px solid var(--line)" }}>
        <div className="grid gap-7 md:grid-cols-3">
          <Info icon={<Globe2 size={21} />} title="Supported video platform" text="YouToo is made for YouTube — paste a link or choose a video and watch it together." />
          <Info icon={<ShieldCheck size={21} />} title="Your controls stay yours" text="Each viewer keeps personal captions, speed, quality, and visual settings." />
          <Info icon={<Clapperboard size={21} />} title="More than a player" text="Discover live parties, make friends, send DMs, create communities, and share reactions." />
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
        <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed" style={{ color: "var(--muted)" }}>Open a room, send the link, and watch YouTube together in perfect sync — free, on any device.</p>
        <div className="mt-7 flex flex-wrap justify-center gap-3"><TourLink href={watchHref} className="btn-brand rounded-xl px-5 py-3 text-sm">Try a video now</TourLink><Link href="/parties" className="rounded-xl px-5 py-3 text-sm font-semibold" style={{ border: "1px solid var(--line-2)", color: "var(--ink)" }}>See parties happening now</Link></div>
      </section>
    </div>
  );
}

function Feature({ icon, title, text }) { return <article className="welcome-feature"><span>{icon}</span><h3>{title}</h3><p>{text}</p></article>; }
function Info({ icon, title, text }) { return <div className="flex gap-3"><span className="shrink-0" style={{ color: "var(--brand)" }}>{icon}</span><div><h3 className="text-sm font-bold">{title}</h3><p className="mt-1 text-sm leading-relaxed" style={{ color: "var(--muted)" }}>{text}</p></div></div>; }
function Explain({ icon, title, text }) { return <div className="welcome-feature"><span>{icon}</span><h3>{title}</h3><p>{text}</p></div>; }
