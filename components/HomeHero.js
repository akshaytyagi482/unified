"use client";

import { useRef } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Compass, Play, Users } from "lucide-react";

export default function HomeHero({ videos = [], recentlyWatched = [], isSignedIn = false, friendsCount = 0, clubs = [], partyHref = "/parties" }) {
  const trackRef = useRef(null);
  const resumeVideo = recentlyWatched[0];
  const featured = isSignedIn ? (resumeVideo || videos[0]) : videos[0];
  const featuredClub = clubs[0];
  const featuredClubDescription = cleanCommunityDescription(featuredClub?.description);
  const resumePosition = Number(resumeVideo?.position || 0);
  const resumeHref = resumeVideo?.slug
    ? `/watch/${encodeURIComponent(resumeVideo.slug)}${resumePosition > 0 ? `?t=${Math.floor(resumePosition)}` : ""}`
    : "/history";
  const cards = [
    isSignedIn && resumeVideo
      ? {
          kind: "resume",
          eyebrow: "Pick up where you left off",
          title: resumeVideo.title || "Continue watching",
          description: "Your watch history is private to you. Jump back into this video whenever you’re ready.",
          image: resumeVideo.thumbnail || "/home/hero-watch-together.png",
          imageAlt: `Resume ${resumeVideo.title || "a recently watched video"}`,
          href: resumeHref,
          action: "Resume watching",
          icon: Play,
        }
      : {
      kind: "video",
      eyebrow: isSignedIn ? "Choose something to watch" : "Start watching",
      title: featured?.title || "Find your next video",
      description: featured?.channelTitle ? `A video from ${featured.channelTitle}` : "Pick a video and make it a shared moment.",
      image: featured?.thumbnail || "/home/hero-watch-together.png",
      imageAlt: featured?.title ? `Thumbnail for ${featured.title}` : "Friends watching videos together",
      href: featured?.slug ? `/watch/${encodeURIComponent(featured.slug)}` : "/search",
      action: featured?.slug ? "Watch this video" : "Browse videos",
      icon: Play,
    },
    {
          kind: "party",
          eyebrow: "Make it social",
          title: "Start a watch party",
          description: featured?.title ? `Start a room for “${featured.title}” and share the invite link.` : "Choose a YouTube video, open a room, and invite your friends.",
          image: "/home/hero-watch-together.png",
          imageAlt: "Friends sharing a video night",
          href: partyHref,
          action: "Start a room",
          icon: Users,
        },
    {
      kind: isSignedIn ? "friends" : "demo",
      eyebrow: isSignedIn ? "Your watch circle" : "New to YouToo?",
      title: isSignedIn ? (friendsCount > 0 ? "See who’s around" : "Invite someone to watch") : "See how a room works",
      description: isSignedIn ? (friendsCount > 0 ? "Check friend activity, send an invite, or find someone to watch with." : "Send your invite link and make your next watch a shared one.") : "Try shared playback, chat, and reactions in a demo room before inviting anyone.",
      image: isSignedIn ? "/home/hero-remote-together.png" : "/home/hero-community.png",
      imageAlt: isSignedIn ? "Friends watching the same video from different places" : "A preview of the YouToo social watching experience",
      href: isSignedIn ? "/friends" : "/demo-room",
      action: isSignedIn ? (friendsCount > 0 ? "Open friends" : "Invite a friend") : "Try the demo room",
      icon: isSignedIn ? Users : Compass,
    },
    {
      kind: "community",
      eyebrow: "Find your people",
      title: featuredClub?.name || "Explore communities",
      description: featuredClubDescription,
      image: featuredClub?.banner || "/home/hero-community.png",
      imageAlt: featuredClub?.name ? `${featuredClub.name} community` : "Communities around shared interests",
      href: featuredClub?.slug ? `/communities/${encodeURIComponent(featuredClub.slug)}` : "/communities",
      action: featuredClub ? "View community" : "Browse communities",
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
          <h2 id="home-actions-title">What do you want to do?</h2>
          <p className="home-actions-intro">Pick a video, bring friends in, or take a quick look around.</p>
        </div>
        <div className="home-actions-controls" role="group" aria-label="Scroll actions">
          <button type="button" onClick={() => move(-1)} aria-label="Show previous actions"><ArrowLeft size={19} /></button>
          <button type="button" onClick={() => move(1)} aria-label="Show more actions"><ArrowRight size={19} /></button>
        </div>
      </div>

      <div className="home-actions-viewport">
        <div className="home-actions-track" ref={trackRef} aria-label="Ways to use YouToo">
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <article className={`home-action-card home-action-${card.kind}`} key={card.kind} data-action-card>
                <img className="home-action-image" src={card.image} alt={card.imageAlt} />
                <div className="home-action-overlay" aria-hidden="true" />
                <div className="home-action-content">
                  <span className="home-action-eyebrow">{card.eyebrow}</span>
                  <h3>{card.title}</h3>
                  <p>{card.description}</p>
                  <Link href={card.href} prefetch={card.href.startsWith("/search") ? false : undefined} className="home-action-link"><Icon size={17} aria-hidden="true" />{card.action}</Link>
                </div>
              </article>
            );
          })}
        </div>
        <div className="home-actions-edge-fade" aria-hidden="true" />
      </div>
      <p className="home-actions-hint"><span aria-hidden="true">←</span> Swipe or use the arrows to explore <span aria-hidden="true">→</span></p>
    </section>
  );
}

function cleanCommunityDescription(description) {
  const text = String(description || "").trim();
  if (/first channel club on this page/i.test(text)) {
    return "A place for YouToo viewers to share videos and talk about what they’re watching.";
  }
  return text || "Find a group around the creators, topics, and videos you care about.";
}
