"use client";

import Link from "next/link";
import { Compass, Play, Users } from "lucide-react";
import { useEffect, useState } from "react";

const slides = [
  { title: <>Watch together.<br /><span>Be together.</span></>, description: "Create synchronized watch parties, chat with friends, and enjoy YouTube together from anywhere.", primary: "Start a Watch Party", primaryHref: "/watch/aurora-from-orbit", secondary: "Browse Videos", secondaryHref: "#recommended", image: "/home/hero-watch-together.png", alt: "Friends watching a movie together at home", icon: Play },
  { title: <>Every video is better <span>together.</span></>, description: "Invite friends, chat while watching, react to moments together, and never watch alone again.", primary: "Invite Friends", primaryHref: "/friends", secondary: "Learn More", secondaryHref: "/welcome", image: "/home/hero-remote-together.png", alt: "Friends in separate homes watching the same video", icon: Users },
  { title: <>Find your <span>community.</span></>, description: "Join clubs built around football, anime, gaming, movies, music, and discover people who love what you love.", primary: "Explore Clubs", primaryHref: "/clubs", secondary: "Browse Communities", secondaryHref: "/clubs", image: "/home/hero-community.png", alt: "Communities enjoying football, anime, gaming, and movies together", icon: Compass },
];

export default function HomeHero() {
  const [active, setActive] = useState(0);
  useEffect(() => { const timer = window.setInterval(() => setActive((value) => (value + 1) % slides.length), 7000); return () => window.clearInterval(timer); }, []);
  const slide = slides[active];
  const Icon = slide.icon;
  return <section className="home-hero hidden lg:grid" aria-roledescription="carousel" aria-label="Explore YouToo">
    <div className="home-hero-copy" key={active}><p className="home-hero-kicker">YouTube, made social</p><h1>{slide.title}</h1><p className="home-hero-description">{slide.description}</p><div className="home-hero-actions"><Link href={slide.primaryHref} className="home-hero-primary"><Icon size={18} aria-hidden />{slide.primary}</Link><Link href={slide.secondaryHref} className="home-hero-secondary">{slide.secondary}</Link></div></div>
    <div className="home-hero-media">{slides.map((item, index) => <img key={item.image} src={item.image} alt={index === active ? item.alt : ""} className={index === active ? "is-active" : ""} />)}<div className="home-hero-shade" /></div>
    <div className="home-hero-dots" role="tablist" aria-label="Hero slides">{slides.map((item, index) => <button key={item.image} onClick={() => setActive(index)} className={index === active ? "is-active" : ""} aria-label={`Show slide ${index + 1}`} aria-selected={index === active} role="tab" />)}</div>
  </section>;
}
