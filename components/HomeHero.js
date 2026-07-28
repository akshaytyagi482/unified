"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight, Compass, Play, Users } from "lucide-react";
import { useEffect, useState } from "react";

const slides = [
  { title: <>Watch together.<br /><span>Be together.</span></>, description: "Create synchronized watch parties, chat with friends, and enjoy YouTube together from anywhere.", primary: "Start a Watch Party", primaryHref: "/watch/aurora-from-orbit", secondary: "Browse Videos", secondaryHref: "#recommended", image: "/home/hero-watch-together.png", alt: "Friends watching a movie together at home", icon: Play },
  { title: <>Every video is better <span>together.</span></>, description: "Invite friends, chat while watching, react to moments together, and never watch alone again.", primary: "Invite Friends", primaryHref: "/friends", secondary: "Learn More", secondaryHref: "/welcome", image: "/home/hero-remote-together.png", alt: "Friends in separate homes watching the same video", icon: Users },
  { title: <>Find your <span>community.</span></>, description: "Join clubs built around football, anime, gaming, movies, music, and discover people who love what you love.", primary: "Explore Clubs", primaryHref: "/clubs", secondary: "Browse Communities", secondaryHref: "/clubs", image: "/home/hero-community.png", alt: "Communities enjoying football, anime, gaming, and movies together", icon: Compass },
];
const loopedSlides = [...slides, slides[0]];

export default function HomeHero() {
  const [position, setPosition] = useState(0);
  const [animated, setAnimated] = useState(true);
  const active = position % slides.length;
  const slide = slides[active];
  const Icon = slide.icon;
  const next = () => setPosition((value) => value + 1);
  const previous = () => setPosition((value) => value === 0 ? slides.length - 1 : value - 1);

  useEffect(() => { const timer = window.setInterval(next, 7000); return () => window.clearInterval(timer); }, []);
  function onTrackEnd() {
    if (position !== slides.length) return;
    setAnimated(false);
    setPosition(0);
    requestAnimationFrame(() => requestAnimationFrame(() => setAnimated(true)));
  }

  return <section className="home-hero hidden lg:grid" aria-roledescription="carousel" aria-label="Explore YouToo">
    <div className="home-hero-copy" key={active}><p className="home-hero-kicker">YouTube, made social</p><h1>{slide.title}</h1><p className="home-hero-description">{slide.description}</p><div className="home-hero-actions"><Link href={slide.primaryHref} className="home-hero-primary"><Icon size={18} aria-hidden />{slide.primary}</Link><Link href={slide.secondaryHref} className="home-hero-secondary">{slide.secondary}</Link></div></div>
    <div className="home-hero-media">
      <div className={`home-hero-track ${animated ? "" : "no-transition"}`} style={{ transform: `translateX(-${position * 100}%)` }} onTransitionEnd={onTrackEnd}>
        {loopedSlides.map((item, index) => <img key={`${item.image}-${index}`} src={item.image} alt={index === position ? item.alt : ""} />)}
      </div>
      <div className="home-hero-shade" />
      <button className="home-hero-arrow home-hero-arrow-left" onClick={previous} aria-label="Previous hero card"><ChevronLeft size={21} /></button>
      <button className="home-hero-arrow home-hero-arrow-right" onClick={next} aria-label="Next hero card"><ChevronRight size={21} /></button>
    </div>
    <div className="home-hero-dots" role="tablist" aria-label="Hero slides">{slides.map((item, index) => <button key={item.image} onClick={() => setPosition(index)} className={index === active ? "is-active" : ""} aria-label={`Show slide ${index + 1}`} aria-selected={index === active} role="tab" />)}</div>
  </section>;
}
