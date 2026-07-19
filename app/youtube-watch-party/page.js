import Link from "next/link";
import { Check, Copy, MessageCircle, Play, Radio, Send, Sparkles, Users, Zap } from "lucide-react";
import WelcomeMode from "@/components/WelcomeMode";
import MarketingHeader from "@/components/MarketingHeader";

export const metadata = {
  title: { absolute: "YouTube Watch Party — Watch YouTube Together Online | YouToo" },
  description: "Create a YouTube watch party in seconds. Watch in sync, invite friends with one link, and chat live — no extension required.",
  alternates: { canonical: "/youtube-watch-party" },
};

const faqs = [
  ["What is a YouTube watch party?", "A YouTube watch party is a shared room where one host controls a YouTube video and everyone sees the same moment together. YouToo adds live chat, reactions, and an invite link."],
  ["Do my friends need an account?", "No. Friends can open the invite link, choose a nickname, and join from their browser."],
  ["Do we need to install an extension?", "No. YouToo runs as a website on desktop and mobile browsers."],
  ["How does synchronization work?", "The host's play, pause, and seek actions update the shared playback anchor. Each viewer is brought back to that moment while keeping personal captions, quality, and volume."],
];

export default function YouTubeWatchPartyPage() {
  return (
    <div className="campaign-page mx-auto max-w-7xl pb-16">
      <WelcomeMode />
      <MarketingHeader />
      <section className="campaign-hero campaign-hero-party mt-4 overflow-hidden rounded-[2rem] px-6 py-14 sm:px-10 sm:py-20">
        <div className="campaign-noise" aria-hidden="true" /><div className="campaign-beam" aria-hidden="true" />
        <div className="relative grid items-center gap-12 lg:grid-cols-[1.05fr_.95fr]">
          <div>
            <div className="wyt-kicker"><Sparkles size={14} /> Your room is ready</div>
            <h1 className="mt-5 font-display text-5xl font-extrabold leading-[.98] tracking-tight sm:text-6xl">Your next <span style={{ color: "var(--brand)" }}>YouTube watch party</span> starts with one link.</h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed" style={{ color: "var(--muted)" }}>Pick a video, press start, and invite your people. The host drives the timeline; everyone gets the same moment, the same reactions, and the same conversation.</p>
            <div className="mt-8 flex flex-wrap gap-3"><Link href="/watch/aurora-from-orbit" className="btn-brand wyt-primary-cta inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm"><Play size={16} fill="currentColor" /> Create a YouTube watch party</Link><Link href="/parties" className="rounded-xl px-5 py-3 text-sm font-semibold" style={{ border: "1px solid var(--line-2)" }}>Explore live rooms</Link></div>
            <div className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-xs font-semibold" style={{ color: "var(--muted)" }}><span className="inline-flex items-center gap-1"><Check size={14} style={{ color: "var(--brand)" }} /> No extension</span><span className="inline-flex items-center gap-1"><Check size={14} style={{ color: "var(--brand)" }} /> Join on any device</span><span className="inline-flex items-center gap-1"><Check size={14} style={{ color: "var(--brand)" }} /> Free to start</span></div>
          </div>
          <div className="party-console" aria-hidden="true"><div className="party-console-head"><span><Radio size={12} /> LIVE ROOM</span><i>04:27</i></div><div className="party-screen"><span className="party-screen-play"><Play size={30} fill="currentColor" /></span><div className="party-progress"><i /></div></div><div className="party-console-bottom"><span className="party-person one">A</span><span className="party-person two">J</span><span className="party-person three">M</span><b>3 friends watching now</b><em>in sync</em></div><div className="party-chat-float"><MessageCircle size={15} /><span>That drop was perfect!</span><b>now</b></div></div>
        </div>
      </section>

      <section className="campaign-section mx-auto mt-20 max-w-5xl"><p className="campaign-eyebrow">The simple version</p><h2>What is a YouTube Watch Party?</h2><p className="campaign-lead">It is the distance-free version of pressing play together. A host creates a room around a YouTube video, shares one invite link, and the group watches in sync while chatting in the same space.</p><div className="campaign-pills"><span><Users size={16} /> One shared room</span><span><Radio size={16} /> One shared timeline</span><span><MessageCircle size={16} /> One live conversation</span></div></section>

      <section className="campaign-section mx-auto mt-20 max-w-6xl"><p className="campaign-eyebrow">From idea to room</p><h2>How to Create a YouTube Watch Party in 30 Seconds</h2><div className="launch-steps mt-8"><Step n="01" icon={<Play size={19} />} title="Choose a video" text="Open a YouTube video on YouToo, or paste a link your group wants to watch." /><Step n="02" icon={<Zap size={19} />} title="Start the party" text="Create the room in one tap. You become the host and set the pace." /><Step n="03" icon={<Copy size={19} />} title="Send the invite" text="Share one link. Friends open it in their usual browser and join the room." /></div></section>

      <section className="campaign-split mx-auto mt-20 max-w-6xl rounded-[2rem] p-6 sm:p-10"><div><p className="campaign-eyebrow">No setup ritual</p><h2>Watch Together Without Installing Extensions</h2><p className="campaign-lead">No toolbar icon, browser store, or compatibility checklist. YouToo is a web-first watch room: open the link, pick a name, and you are in.</p><Link href="/watch/aurora-from-orbit" className="mt-6 inline-flex items-center gap-2 text-sm font-bold" style={{ color: "var(--brand)" }}>Open a room now <Send size={15} /></Link></div><div className="browser-free" aria-hidden="true"><span>01</span><b>Open link</b><span>02</span><b>Pick a name</b><span>03</span><b>Watch together</b></div></section>

      <section className="campaign-section mx-auto mt-20 max-w-6xl"><p className="campaign-eyebrow">Make it a hangout</p><h2>Chat While Watching</h2><div className="mt-8 grid gap-4 md:grid-cols-3"><Benefit icon={<MessageCircle size={22} />} title="Live room chat" text="Keep the conversation next to the video instead of splitting it across apps." /><Benefit icon={<Sparkles size={22} />} title="Timeline reactions" text="Drop a reaction at the exact moment that made everyone laugh." /><Benefit icon={<Users size={22} />} title="Invite your people" text="A single link gets the group from group chat to watch room quickly." /></div></section>

      <section className="campaign-section mx-auto mt-20 max-w-5xl"><p className="campaign-eyebrow">Why YouToo</p><h2>More than a synchronized player</h2><p className="campaign-lead">YouToo is designed for repeat hangouts: friends, direct messages, channel clubs, public profiles, and live rooms all connect around the videos you care about.</p></section>

      <section className="campaign-section mx-auto mt-20 max-w-6xl"><p className="campaign-eyebrow">Answers before you start</p><h2>Frequently Asked Questions</h2><div className="mt-7 grid gap-3 md:grid-cols-2">{faqs.map(([q, a]) => <details key={q} className="wyt-faq"><summary>{q}</summary><p>{a}</p></details>)}</div></section>
    </div>
  );
}
function Step({ n, icon, title, text }) { return <article className="launch-step"><span>{n}</span><i>{icon}</i><h3>{title}</h3><p>{text}</p></article>; }
function Benefit({ icon, title, text }) { return <article className="wyt-card"><span>{icon}</span><h3>{title}</h3><p>{text}</p></article>; }
