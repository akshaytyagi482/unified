import Link from "next/link";
import { ChevronLeft, ChevronRight, Compass, Play, Users } from "lucide-react";

const slides = [
  { title: <>Open a video.<br /><span>Invite your friends.</span></>, description: "Choose a YouTube video, start a room, and share its invite link. The host controls the shared timeline.", primary: "Find a video", primaryHref: "/search", secondary: "Start a watch party", secondaryHref: "/parties", image: "/home/hero-watch-together.png", alt: "Friends watching a movie together at home", icon: Play },
  { title: <>Bring friends into <span>the video.</span></>, description: "Share a room link, sync play and seek, and keep chat beside the YouTube video.", primary: "Find friends", primaryHref: "/friends", secondary: "How YouToo works", secondaryHref: "/welcome", image: "/home/hero-remote-together.png", alt: "Friends in separate homes watching the same video", icon: Users },
  { title: <>Find your <span>community.</span></>, description: "Join a group around the creators, topics, and videos you come back to.", primary: "Browse communities", primaryHref: "/communities", secondary: "Start a watch party", secondaryHref: "/parties", image: "/home/hero-community.png", alt: "Communities enjoying football, anime, gaming, and movies together", icon: Compass },
];

export default function HomeHero({ startHref = "/search", partyHref = "/parties" }) {
  return (
    <section className="home-hero hidden lg:block" aria-roledescription="carousel" aria-label="YouToo features">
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
                {index === 0 ? <h1>{slide.title}</h1> : <h2>{slide.title}</h2>}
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
