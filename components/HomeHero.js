import Link from "next/link";
import { ChevronLeft, ChevronRight, Compass, Play, Users } from "lucide-react";

const slides = [
  { title: <>Watch together.<br /><span>Be together.</span></>, description: "Pick a video and start watching right away. When your friends are ready, turn it into a synchronized watch party.", primary: "Watch a video", primaryHref: "/search", secondary: "Start a Watch Party", secondaryHref: "/parties", image: "/home/hero-watch-together.png", alt: "Friends watching a movie together at home", icon: Play },
  { title: <>Every video is better <span>together.</span></>, description: "Invite friends, chat while watching, react to moments together, and never watch alone again.", primary: "Invite Friends", primaryHref: "/friends", secondary: "Learn More", secondaryHref: "/welcome", image: "/home/hero-remote-together.png", alt: "Friends in separate homes watching the same video", icon: Users },
  { title: <>Find your <span>community.</span></>, description: "Join communities built around football, anime, gaming, movies, music, and discover people who love what you love.", primary: "Explore Communities", primaryHref: "/communities", secondary: "Browse Communities", secondaryHref: "/communities", image: "/home/hero-community.png", alt: "Communities enjoying football, anime, gaming, and movies together", icon: Compass },
];

export default function HomeHero({ startHref = "/search", partyHref = "/parties" }) {
  return (
    <section className="home-hero hidden lg:block" aria-roledescription="carousel" aria-label="Explore YouToo">
      {slides.map((slide, index) => (
        <input
          key={`radio-${slide.image}`}
          className="home-hero-radio"
          type="radio"
          name="home-hero-slide"
          id={`home-hero-${index + 1}`}
          defaultChecked={index === 0}
          aria-label={`Show slide ${index + 1}: ${slide.primary}`}
        />
      ))}

      <div className="home-hero-dots" role="group" aria-label="Choose a slide">
        {slides.map((slide, index) => (
          <label key={slide.image} htmlFor={`home-hero-${index + 1}`}>
            <span className="sr-only">Show slide {index + 1}</span>
          </label>
        ))}
      </div>

      <ul className="home-hero-slides">
        {slides.map((slide, index) => {
          const Icon = slide.icon;
          const previous = (index + slides.length - 1) % slides.length;
          const next = (index + 1) % slides.length;
          const primaryHref = index === 0 ? startHref : slide.primaryHref;
          const secondaryHref = index === 0 ? partyHref : slide.secondaryHref;

          return (
            <li className="home-hero-slide" key={slide.image} aria-label={`Slide ${index + 1} of ${slides.length}`}>
              <div className="home-hero-copy">
                <p className="home-hero-kicker">YouTube, made social</p>
                <h1>{slide.title}</h1>
                <p className="home-hero-description">{slide.description}</p>
                <div className="home-hero-actions">
                  <Link href={primaryHref} className="home-hero-primary">
                    <Icon size={18} aria-hidden />{slide.primary}
                  </Link>
                  <Link href={secondaryHref} className="home-hero-secondary">{slide.secondary}</Link>
                </div>
              </div>

              <div className="home-hero-media">
                <img src={slide.image} alt={slide.alt} />
                <div className="home-hero-shade" aria-hidden="true" />
                <label htmlFor={`home-hero-${previous + 1}`} className="home-hero-arrow home-hero-arrow-left" aria-hidden="true">
                  <ChevronLeft size={21} />
                </label>
                <label htmlFor={`home-hero-${next + 1}`} className="home-hero-arrow home-hero-arrow-right" aria-hidden="true">
                  <ChevronRight size={21} />
                </label>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
