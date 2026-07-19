import Link from "next/link";
import { ArrowRight, Check, Copy, MessageCircle, MonitorSmartphone, Play, Radio, Smartphone, Sparkles, Users, Wifi, Wrench } from "lucide-react";
import WelcomeMode from "@/components/WelcomeMode";

export const dynamic = "force-dynamic";

export const metadata = {
  title: { absolute: "How to Watch YouTube Together with Friends (Step by Step) | YouToo" },
  description:
    "The simplest way to watch YouTube with friends in sync: pick a video, start a room, share one link. No app to install, no account needed to join. Works on phone and desktop.",
  keywords: [
    "how to watch youtube with friends",
    "watch youtube together",
    "watch youtube with friends online",
    "sync youtube watch party",
    "youtube watch party with friends",
    "watch youtube together on phone",
    "free youtube watch party",
  ],
  alternates: { canonical: "/watch-youtube-together" },
  openGraph: {
    title: "How to Watch YouTube Together with Friends",
    description: "Pick a video, start a room, share one link. Everyone watches in sync and chats while they watch.",
    url: "/watch-youtube-together",
  },
};

const faqs = [
  [
    "How do I watch YouTube with friends who are far away?",
    "Open a watch party, paste or pick a YouTube video, and send the invite link to your friends. Everyone who opens it watches the same video in sync — play, pause and seeking stay aligned — and you can chat while you watch. It works across phones and computers, so nobody needs to be in the same room.",
  ],
  [
    "Do my friends need to download an app or extension?",
    "No. YouToo is a website. You send a link, they open it in their normal browser and start watching. There's nothing to install and no browser extension to manage.",
  ],
  [
    "Do friends need an account to watch with me?",
    "No. Anyone with the link can join and watch right away — they just pick a nickname. Creating a free account unlocks extras like friends, chat history and clubs, but it's optional for watching together.",
  ],
  [
    "Does it work on my phone?",
    "Yes. YouToo is built for the web and works on phones and desktops. You can start a room on your laptop and your friend can join from their phone, or the other way around.",
  ],
  [
    "Will we actually stay in sync?",
    "Yes. One person controls the video (play, pause, seek) and everyone else follows automatically, so you're always on the same frame. Each viewer keeps their own captions, speed and quality — only the playback position is shared.",
  ],
  [
    "Is it free?",
    "Yes. Watching together on YouToo is free, and there are no extra ads added on top of the video.",
  ],
  [
    "Can we talk while watching?",
    "Yes. There's a live chat in every room, plus quick reactions you can drop on the timeline. You can also send direct messages outside the room.",
  ],
  [
    "What if someone can't hear the video or the sound is off?",
    "YouTube plays the audio in each person's own browser, so everyone hears it through their own speaker or headphones. If a friend has no sound, check that their device isn't muted and that YouTube's player volume isn't at zero — the room only syncs the picture, not the audio output.",
  ],
];

const methods = [
  {
    name: "Start a room on YouToo",
    tag: "Easiest",
    tagBg: "var(--brand)",
    tagInk: "var(--brand-ink)",
    points: [
      "One link invites everyone — no app, no setup.",
      "Video stays in sync automatically.",
      "Live chat + reactions while you watch.",
      "Free, and works on phone or computer.",
    ],
  },
  {
    name: "Share a YouTube link in a call",
    nameNote: "(Zoom, Discord, FaceTimeâ€¦)",
    tag: "Familiar",
    tagBg: "var(--panel-3)",
    tagInk: "var(--ink)",
    points: [
      "You both open the same video.",
      "You have to call out \"play now\" out loud.",
      "Easy to drift out of sync.",
      "No shared chat tied to the video.",
    ],
  },
  {
    name: "Use a shared-screen stream",
    nameNote: "(watch your screen)",
    tag: "Laggy",
    tagBg: "var(--panel-3)",
    tagInk: "var(--ink)",
    points: [
      "They watch your screen, not the real player.",
      "Often lower quality and a few seconds behind.",
      "Hard on your internet connection.",
      "Their controls are disabled.",
    ],
  },
];

export default function WatchYouTubeTogetherPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "HowTo",
        name: "How to watch YouTube together with friends",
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
    <div className="wyt-page mx-auto max-w-7xl space-y-16 pb-16">
      <WelcomeMode />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <header className="wyt-header">
        <Link href="/welcome" className="flex items-center gap-2.5" aria-label="YouToo home"><span className="wyt-logo-mark"><Play size={15} fill="currentColor" /></span><span className="font-display text-[22px] font-extrabold tracking-tight">You<span style={{ color: "var(--brand)" }}>too</span></span></Link>
        <div className="flex items-center gap-2"><Link href="/welcome" className="hidden rounded-full px-3 py-1.5 text-xs font-semibold sm:inline-flex" style={{ color: "var(--ink)" }}>How it works</Link><Link href="/watch/aurora-from-orbit" className="btn-brand rounded-full px-4 py-2 text-xs">Start watching</Link></div>
      </header>

      {/* 1. The direct answer, up top — what a person with the problem needs first. */}
      <section className="wyt-hero wyt-reveal relative overflow-hidden rounded-[2rem] px-6 py-14 sm:px-10 sm:py-20">
        <div className="wyt-grid" aria-hidden="true" /><div className="wyt-orb wyt-orb-one" aria-hidden="true" /><div className="wyt-orb wyt-orb-two" aria-hidden="true" />
        <div className="wyt-kicker"><Users size={14} /> Watching together, made simple</div>
        <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl">
          How to watch YouTube with friends
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed" style={{ color: "var(--muted)" }}>
          The easiest way: open a <b style={{ color: "var(--ink)" }}>watch party</b>, pick a YouTube video, and send your friends one link. You all watch the same video in sync and chat while it plays — no app to install, no account needed to join.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link href="/watch/aurora-from-orbit" className="btn-brand inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm"><Play size={16} fill="currentColor" /> Start a watch party</Link>
          <Link href="/parties" className="inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold" style={{ border: "1px solid var(--line-2)", color: "var(--ink)" }}>See parties live now <ArrowRight size={16} /></Link>
        </div>
      </section>

      {/* 2. A short, honest "here's exactly what to do" box. */}
      <section className="wyt-answer rounded-2xl p-5 sm:p-6">
        <h2 className="font-display text-lg font-bold">In three steps</h2>
        <ol className="wyt-steps mt-2">
          <li className="wyt-step"><div><b>Pick a video.</b><p>Open YouToo and choose any YouTube video, or paste a YouTube link.</p></div></li>
          <li className="wyt-step"><div><b>Start a room.</b><p>Tap <i>Start a watch party</i>. Your synchronized room is ready in one tap.</p></div></li>
          <li className="wyt-step"><div><b>Share the link.</b><p>Send the invite to your friends. They open it and watch with you — in sync, with chat.</p></div></li>
        </ol>
      </section>

      {/* 3. Why this is the best way vs the alternatives they might try. */}
      <section>
        <h2 className="font-display text-2xl font-bold">Three ways to do it â€” and which actually works</h2>
        <p className="mt-2 max-w-2xl text-sm" style={{ color: "var(--muted)" }}>
          You can technically watch together a few ways. Here's the honest difference.
        </p>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {methods.map((m) => (
            <div key={m.name} className="wyt-method">
              <h3>{m.name}</h3>
              {m.nameNote && <div className="mt-1 text-xs" style={{ color: "var(--muted)" }}>{m.nameNote}</div>}
              <span className="tag" style={{ background: m.tagBg, color: m.tagInk }}>{m.tag}</span>
              <ul>{m.points.map((p, i) => <li key={i}>{p}</li>)}</ul>
            </div>
          ))}
        </div>
      </section>

      {/* 4. What you actually get once you're in the room. */}
      <section>
        <h2 className="font-display text-2xl font-bold">What you can do in a room</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <Feature icon={<Play size={22} />} title="Watch in sync" text="One person drives play, pause and seek; everyone stays on the same frame automatically." />
          <Feature icon={<MessageCircle size={22} />} title="Chat while watching" text="Talk in the room, drop reactions on the timeline, or send direct messages." />
          <Feature icon={<MonitorSmartphone size={22} />} title="Any device" text="Start on a laptop, join from a phone. It's a website — nothing to install." />
          <Feature icon={<Smartphone size={22} />} title="Your settings stay yours" text="Captions, speed and quality are personal. Only the playback position is shared." />
        </div>
      </section>

      {/* 5. Real troubleshooting for the things that go wrong. */}
      <section>
        <h2 className="font-display text-2xl font-bold">When something goes wrong</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <Trouble icon={<Wifi size={20} />} title="We're out of sync">
            Refresh the page or re-open the invite link. The room re-syncs to the host the moment you're back in.
          </Trouble>
          <Trouble icon={<Wrench size={20} />} title="My friend has no sound">
            The audio plays in each person's own browser. Have them un-mute their device and check YouTube's volume isn't at zero.
          </Trouble>
          <Trouble icon={<Copy size={20} />} title="The link won't open for them">
            Make sure you sent the full link (it includes <span className="font-mono text-[11px]">?party=â€¦</span>). A copied half-link loses the room.
          </Trouble>
          <Trouble icon={<Users size={20} />} title="Someone can't join">
            If the room is private, only people with the link can get in. Share the same invite link, or list the party publicly from the host's settings.
          </Trouble>
        </div>
      </section>

      {/* 6. Answers before they leave. */}
      <section>
        <h2 className="font-display text-2xl font-bold">Questions people ask</h2>
        <div className="mt-6 grid gap-3 md:grid-cols-2">
          {faqs.map(([q, a]) => (
            <details key={q} className="wyt-faq"><summary>{q}</summary><p>{a}</p></details>
          ))}
        </div>
      </section>

      {/* 7. One clear next step, into the product. */}
      <section className="wyt-cta rounded-3xl px-6 py-12 text-center sm:px-10">
        <p className="font-mono text-xs uppercase tracking-[0.18em]" style={{ color: "var(--brand)" }}>Ready in under a minute</p>
        <h2 className="mx-auto mt-3 max-w-xl font-display text-3xl font-bold sm:text-4xl">Pick a video. Send the link. Watch it together.</h2>
        <p className="mx-auto mt-3 max-w-lg text-sm" style={{ color: "var(--muted)" }}>
          No app to install, no account needed to join. Start a free room and bring your friends in.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link href="/watch/aurora-from-orbit" className="btn-brand rounded-xl px-5 py-3 text-sm">Start watching free</Link>
          <Link href="/welcome" className="rounded-xl px-5 py-3 text-sm font-semibold" style={{ border: "1px solid var(--line-2)", color: "var(--ink)" }}>How YouToo works</Link>
        </div>
      </section>
    </div>
  );
}

function Feature({ icon, title, text }) {
  return (
    <article className="wyt-card">
      <span>{icon}</span>
      <h3>{title}</h3>
      <p>{text}</p>
    </article>
  );
}

function Trouble({ icon, title, children }) {
  return (
    <div className="wyt-card">
      <span>{icon}</span>
      <h3>{title}</h3>
      <p>{children}</p>
    </div>
  );
}
