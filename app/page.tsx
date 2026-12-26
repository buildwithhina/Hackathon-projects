
import Link from "next/link";
import Image from "next/image";
import { EventShell } from "@/app/components/EventShell";

const features = [
  {
    number: "01",
    title: "Find an event",
    description:
      "Discover exciting hackathons, workshops, competitions and campus meetups.",
    image:
      "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=900&auto=format&fit=crop&q=85",
    tag: "DISCOVER",
    button: "Explore events",
    href: "/dashboard",
  },
  {
    number: "02",
    title: "Bring your team",
    description:
      "Register your team, manage attendees and get everyone ready for the big day.",
    image:
      "https://images.unsplash.com/photo-1521737711867-e3b97375f902?w=900&auto=format&fit=crop&q=85",
    tag: "COLLABORATE",
    button: "Register your team",
    href: "/dashboard",
  },
  {
    number: "03",
    title: "Check in at the venue",
    description:
      "Keep your registration details handy and access your QR passes whenever needed.",
    image:
      "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=900&auto=format&fit=crop&q=85",
    tag: "YOUR ENTRY PASS",
    button: "My registrations",
    href: "/my-registrations",
  },
];

export default function Home() {
  return (
    <EventShell>
      <div className="eh-home">

        {/* HERO SECTION */}
        <section className="eh-home-hero">
          <div className="eh-home-hero-content">
            <span className="eh-home-eyebrow">
              ✦ YOUR CAMPUS. YOUR COMMUNITY. YOUR EVENTS.
            </span>

            <h1>
              Campus events.
              <br />
              <span>Team ready.</span>
            </h1>

            <p className="eh-home-description">
              Discover events, connect with your people, register your team
              and make every campus experience count.
            </p>

            <div className="eh-home-actions">
              <Link className="eh-home-primary-btn" href="/dashboard">
                Explore events <span>↗</span>
              </Link>

              <Link className="eh-home-secondary-btn" href="/signup">
                Create account
              </Link>

              <Link className="eh-home-text-btn" href="/login">
                Already a member? Sign in
              </Link>
            </div>

            <div className="eh-home-trust">
              <span className="eh-home-trust-dot" />
              <span>Discover. Connect. Experience.</span>
            </div>
          </div>

          <div className="eh-home-hero-visual">
            <div className="eh-home-glow" />

            <div className="eh-home-visual-card">
              <div className="eh-home-visual-top">
                <span>EVENTHUB / 2026</span>
                <span>✦</span>
              </div>

              <div className="eh-home-visual-image" />

              <div className="eh-home-visual-bottom">
                <div>
                  <span className="eh-home-visual-label">
                    SOMETHING EXCITING IS WAITING
                  </span>
                  <h3>Your next big thing starts here.</h3>
                </div>
                <span className="eh-home-visual-arrow">↗</span>
              </div>
            </div>

            <div className="eh-home-floating-tag eh-home-tag-one">
              ✦ Find your people
            </div>

            <div className="eh-home-floating-tag eh-home-tag-two">
              <span>◉</span> Make memories
            </div>
          </div>
        </section>

        {/* FEATURES SECTION */}
        <section className="eh-home-features" id="features">
          <div className="eh-home-section-heading">
            <div>
              <span className="eh-home-eyebrow">HOW EVENTHUB WORKS</span>
              <h2>Your next event, <span>sorted.</span></h2>
              <p>Everything you need to make your event experience effortless.</p>
            </div>

            <Link className="eh-home-view-all" href="/dashboard">
              View all events ↗
            </Link>
          </div>

          <div className="eh-home-feature-grid">
            {features.map((feature) => (
              <article className="eh-home-feature-card" key={feature.number}>
                <div
                  className="eh-home-feature-image"
                  style={{ backgroundImage: `url("${feature.image}")` }}
                >
                  <span className="eh-home-feature-tag">{feature.tag}</span>
                  <span className="eh-home-feature-number">
                    {feature.number}
                  </span>
                </div>

                <div className="eh-home-feature-content">
                  <h3>{feature.title}</h3>
                  <p>{feature.description}</p>

                  <Link
                    href={feature.href}
                    className="eh-home-feature-btn"
                  >
                    {feature.button}
                    <span>↗</span>
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* COMPETITIONS & HACKATHONS */}
        <section className="eh-opportunity-section">
          <div className="eh-opportunity-heading">
            <span className="eh-home-eyebrow">COMPETE. CREATE. INNOVATE.</span>
            <h2>Competitions & <span>Hackathons</span></h2>
            <p>
              Challenge yourself, collaborate with talented people and turn
              your ideas into something amazing.
            </p>
          </div>

          <div className="eh-opportunity-grid">
            <article className="eh-opportunity-card">
              <Image
                src="https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=900&auto=format&fit=crop&q=85"
                alt="Students working together at a hackathon"
                width={900}
                height={600}
                unoptimized
              />

              <div className="eh-opportunity-overlay">
                <span>01 / BUILD SOMETHING NEW</span>
                <h3>Hackathons</h3>
                <p>Collaborate, code and build innovative solutions.</p>
                <Link href="/dashboard">Explore events ↗</Link>
              </div>
            </article>

            <article className="eh-opportunity-card">
              <Image
                src="https://images.unsplash.com/photo-1523580494863-6f3031224c94?w=900&auto=format&fit=crop&q=85"
                alt="Students attending a competition"
                width={900}
                height={600}
                unoptimized
              />

              <div className="eh-opportunity-overlay">
                <span>02 / SHOW YOUR SKILLS</span>
                <h3>Competitions</h3>
                <p>Take part in challenges and test your abilities.</p>
                <Link href="/dashboard">Find competitions ↗</Link>
              </div>
            </article>
          </div>
        </section>

        {/* CERTIFICATES & ACHIEVEMENTS */}
        <section className="eh-achievement-section">
          <div className="eh-achievement-content">
            <span className="eh-home-eyebrow">
              EVERY MILESTONE MATTERS
            </span>

            <h2>
              Certificates & <span>Achievements</span>
            </h2>

            <p>
              Every event you participate in is an opportunity to learn,
              grow and create something worth showcasing.
            </p>

            <div className="eh-achievement-points">
              <div>✦ Track your event participation</div>
              <div>✦ Keep your achievements organised</div>
              <div>✦ Build your personal success journey</div>
            </div>

            <Link
              href="/my-registrations"
              className="eh-home-primary-btn"
            >
              View my registrations ↗
            </Link>
          </div>

          <div className="eh-achievement-visual">
            <div className="eh-certificate-card">
              <span className="eh-certificate-icon">✦</span>
              <span className="eh-certificate-small">
                EVENTHUB / RECOGNITION
              </span>
              <h3>Certificate of Achievement</h3>
              <div className="eh-certificate-line" />
              <p>Celebrate every step of your journey.</p>
              <span className="eh-certificate-seal">★</span>
            </div>

            <span className="eh-achievement-floating">YOUR GROWTH ✨</span>
          </div>
        </section>

        {/* BOTTOM CTA */}
        <section className="eh-home-cta">
          <div>
            <span className="eh-home-eyebrow">
              YOUR NEXT EXPERIENCE STARTS HERE
            </span>
            <h2>Ready to be part of something <span>great?</span></h2>
            <p>Find your next event and make it memorable.</p>
          </div>

          <Link className="eh-home-primary-btn" href="/dashboard">
            Get started <span>↗</span>
          </Link>
        </section>

        <footer className="eh-home-footer">
          <Link href="/" className="eh-home-footer-brand">
            ✦ EventHub
          </Link>
          <span>Discover events. Create experiences.</span>
          <Link href="/login">Sign in ↗</Link>
        </footer>

      </div>
    </EventShell>
  );
}
