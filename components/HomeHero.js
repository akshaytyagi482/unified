"use client";

import { useRef } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Compass, Play, Radio, Users } from "lucide-react";

export default function HomeHero({ videos = [], liveParties = [], clubs = [], partyHref = "/parties" }) {
  const trackRef = useRef(null);
  const featured = videos[0];
  const liveParty = liveParties[0];
  const featuredClub = clubs[0];
  const cards = [
    {
      kind: "video",
      eyebrow: "Start watching",
      title: featured?.title || "Find your next video",
      description: featured?.channelTitle ? `A video from ${featured.channelTitle}` : "Pick a video and make it a shared moment.",
      image: featured?.thumbnail || "/home/hero-watch-together.png",
      imageAlt: featured?.title ? `Thumbnail for ${featured.title}` : "Friends watching videos together",
      href: featured?.slug ? `/watch/${encodeURIComponent(featured.slug)}` : "/search",
      action: "Watch this video",
      icon: Play,
    },
    liveParty
      ? {
          kind: "live",
          eyebrow: "Live now",
          title: liveParty.title || "Join a watch party",
          description: `${liveParty.members || 1} ${liveParty.members === 1 ? "person is" : "people are"} watching together. Come in.`,
          image: liveParty.thumbnail || "/home/hero-remote-together.png",
          imageAlt: "A live YouToo watch party",
          href: `/watch/${encodeURIComponent(liveParty.slug)}?party=${encodeURIComponent(liveParty.partyId)}`,
          action: "Join this party",
          icon: Radio,
        }
      : {
          kind: "party",
          eyebrow: "Make it social",
          title: "Watch with your friends",
          description: featured?.title ? `Start a room for “${featured.title}” and share the invite link.` : "Choose a YouTube video, open a room, and invite your friends.",
          image: "/home/hero-watch-together.png",
          imageAlt: "Friends sharing a video night",
          href: partyHref,
          action: "Start a watch party",
          icon: Users,
        },
    {
      kind: "demo",
      eyebrow: "New to YouToo?",
      title: "See how a room works",
      description: "Try shared playback, chat, and reactions in a demo room before inviting anyone.",
      image: "/home/hero-community.png",
      imageAlt: "A preview of the YouToo social watching experience",
      href: "/demo-room",
      action: "Try the demo room",
      icon: Compass,
    },
    {
      kind: "community",
      eyebrow: "Find your people",
      title: featuredClub?.name || "Explore communities",
      description: featuredClub?.description || "Find a group around the creators, topics, and videos you care about.",
      image: featuredClub?.banner || "/home/hero-community.png",
      imageAlt: featuredClub?.name ? `${featuredClub.name} community` : "Communities around shared interests",
      href: featuredClub?.slug ? `/communities/${encodeURIComponent(featuredClub.slug)}` : "/communities",
      action: featuredClub ? "Join this community" : "Browse communities",
      icon: Compass,
    },
  ];

  const move = (direction) => {
    if (!trackRef.current) return;
    const card = trackRef.current.querySelector("[data-action-card]");
    const distance = card ? card.getBoundingClientRect().width + 16 : trackRef.current.clientWidth * 0.8;
    trackRef.current.scrollBy({ left: direction * distance, behavior: "smooth" });
  };

  return (
    <section className="home-actions" aria-labelledby="home-actions-title">
      <div className="home-actions-heading">
        <div>
          <p className="home-actions-kicker">YouToo is better together</p>
          <h1 id="home-actions-title">What do you want to do?</h1>
          <p className="home-actions-intro">Pick a video, bring friends in, or take a quick look around.</p>
        </div>
        <div className="home-actions-controls" role="group" aria-label="Scroll actions">
          <button type="button" onClick={() => move(-1)} aria-label="Show previous actions"><ArrowLeft size={19} /></button>
          <button type="button" onClick={() => move(1)} aria-label="Show more actions"><ArrowRight size={19} /></button>
        </div>
      </div>

      <div className="home-actions-track" ref={trackRef} aria-label="Ways to use YouToo">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <article className={`home-action-card home-action-${card.kind}`} key={card.kind} data-action-card>
              <img className="home-action-image" src={card.image} alt={card.imageAlt} />
              <div className="home-action-overlay" aria-hidden="true" />
              <div className="home-action-content">
                <span className="home-action-eyebrow">{card.kind === "live" && <i aria-hidden="true" />} {card.eyebrow}</span>
                <h2>{card.title}</h2>
                <p>{card.description}</p>
                <Link href={card.href} className="home-action-link"><Icon size={17} aria-hidden="true" />{card.action}</Link>
              </div>
            </article>
          );
        })}
      </div>
      <p className="home-actions-hint"><span aria-hidden="true">←</span> Swipe or use the arrows to explore <span aria-hidden="true">→</span></p>
    </section>
  );
}
