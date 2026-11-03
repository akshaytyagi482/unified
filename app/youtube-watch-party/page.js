import Link from "next/link";
import { Check, Heart, MessageCircle, Play, Radio, Send, Users, Zap } from "lucide-react";
import WelcomeMode from "@/components/WelcomeMode";
import MarketingHeader from "@/components/MarketingHeader";

export const metadata = {
  title: { absolute: "YouTube Watch Party: Sync Videos with Friends | YouToo" },
  description: "Start a YouTube watch party, share one room link, and watch the same video with friends. Guests join from a browser without installing an extension.",
  alternates: { canonical: "/youtube-watch-party" },
  openGraph: { title: "Start a YouTube Watch Party with YouToo", description: "Share a room link, keep YouTube playback together, and chat while you watch.", url: "/youtube-watch-party" },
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
            <div className="wyt-kicker"><Radio size={14} /> Shared YouTube room with chat</div>
            <h1 className="mt-5 font-display text-5xl font-extrabold leading-[.98] tracking-tight sm:text-6xl">Share one link to start a <span style={{ color: "var(--brand)" }}>YouTube watch party.</span></h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed" style={{ color: "var(--muted)" }}>Pick a video, press start, and invite your people. The host drives the timeline; everyone gets the same moment, the same reactions, and the same conversation.</p>
            <div className="mt-8 flex flex-wrap gap-3"><Link href="/watch/aurora-from-orbit" className="btn-brand wyt-primary-cta inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm"><Play size={16} fill="currentColor" /> Create a YouTube watch party</Link><Link href="/parties" className="rounded-xl px-5 py-3 text-sm font-semibold" style={{ border: "1px solid var(--line-2)" }}>Browse public watch parties</Link></div>
            <div className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-xs font-semibold" style={{ color: "var(--muted)" }}><span className="inline-flex items-center gap-1"><Check size={14} style={{ color: "var(--brand)" }} /> No extension</span><span className="inline-flex items-center gap-1"><Check size={14} style={{ color: "var(--brand)" }} /> Join on any device</span><span className="inline-flex items-center gap-1"><Check size={14} style={{ color: "var(--brand)" }} /> Free to start</span></div>
          </div>
          <div className="party-console" aria-hidden="true"><div className="party-console-head"><span><Radio size={12} /> ILLUSTRATIVE PREVIEW</span><i>Room controls</i></div><div className="party-screen"><span className="party-screen-play"><Play size={30} fill="currentColor" /></span><div className="party-progress"><i /></div></div><div className="party-console-bottom"><span className="party-person one">Y</span><span className="party-person two">T</span><span className="party-person three">+</span><b>Invite friends with one link</b><em>playback sync</em></div><div className="party-chat-float"><MessageCircle size={15} /><span>Chat beside the video</span><b>example</b></div></div>
        </div>
      </section>

      <section className="campaign-section mx-auto mt-20 max-w-5xl"><p className="campaign-eyebrow">The simple version</p><h2>What is a YouTube watch party?</h2><p className="campaign-lead">It is a shared browser room for a YouTube video. A host controls play, pause, and seeking; friends open the invite link to watch at the same point and chat alongside the video.</p><div className="campaign-pills"><span><Users size={16} /> One shared room</span><span><Radio size={16} /> Host-led playback</span><span><MessageCircle size={16} /> Live room chat</span></div></section>

      <section className="campaign-section mx-auto mt-20 max-w-6xl"><p className="campaign-eyebrow">How playback stays aligned</p><h2>The host moves the shared timeline</h2><div className="launch-steps mt-8"><Step n="01" icon={<Play size={19} />} title="Host plays or pauses" text="The room sends each viewer the host’s current playback state." /><Step n="02" icon={<Zap size={19} />} title="Host seeks to a moment" text="Guests are brought to the same position in the YouTube video." /><Step n="03" icon={<Users size={19} />} title="Each person keeps local settings" text="Captions, volume, and video quality remain under each viewer’s control." /></div><p className="mt-5 text-sm" style={{ color: "var(--muted)" }}>Playback still depends on the video being available and embeddable in each viewer’s region and browser.</p></section>

      <section className="campaign-split mx-auto mt-20 max-w-6xl rounded-[2rem] p-6 sm:p-10"><div><p className="campaign-eyebrow">Join from a browser</p><h2>Guests can join without installing an extension</h2><p className="campaign-lead">Open the shared room link, choose a nickname, and join from a desktop or mobile browser. An account is optional for watching.</p><Link href="/watch-youtube-together" className="mt-6 inline-flex items-center gap-2 text-sm font-bold" style={{ color: "var(--brand)" }}>Read the full joining guide <Send size={15} /></Link></div><div className="browser-free" aria-hidden="true"><span>01</span><b>Open link</b><span>02</span><b>Pick a name</b><span>03</span><b>Watch together</b></div></section>

      <section className="campaign-section mx-auto mt-20 max-w-6xl"><p className="campaign-eyebrow">While the video plays</p><h2>Chat and react without leaving the room</h2><div className="mt-8 grid gap-4 md:grid-cols-3"><Benefit icon={<MessageCircle size={22} />} title="Live room chat" text="Keep the conversation next to the video instead of splitting it across apps." /><Benefit icon={<Heart size={22} />} title="Timeline reactions" text="Mark the moments your group wants to react to." /><Benefit icon={<Users size={22} />} title="Invite by link" text="Copy the room invite and send it to friends on any device." /></div></section>

      <section className="campaign-section mx-auto mt-20 max-w-5xl"><p className="campaign-eyebrow">Two ways to use a room</p><h2>Keep it private or open it to the community</h2><p className="campaign-lead">Share an invite link with people you know, or list a party publicly so people browsing YouToo can join. A signed-in account adds friends, direct messages, profiles, and communities for groups that want to stay connected after the video ends.</p><Link href="/watch2gether-alternative" className="mt-5 inline-flex items-center gap-2 text-sm font-bold" style={{ color: "var(--brand)" }}>See how rooms connect to communities <Users size={15} /></Link></section>

      <section className="campaign-section mx-auto mt-20 max-w-6xl"><p className="campaign-eyebrow">Answers before you start</p><h2>Frequently Asked Questions</h2><div className="mt-7 grid gap-3 md:grid-cols-2">{faqs.map(([q, a]) => <details key={q} className="wyt-faq"><summary>{q}</summary><p>{a}</p></details>)}</div></section>
    </div>
  );
}
function Step({ n, icon, title, text }) { return <article className="launch-step"><span>{n}</span><i>{icon}</i><h3>{title}</h3><p>{text}</p></article>; }
function Benefit({ icon, title, text }) { return <article className="wyt-card"><span>{icon}</span><h3>{title}</h3><p>{text}</p></article>; }
