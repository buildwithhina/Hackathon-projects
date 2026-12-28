import Link from "next/link";
import Image from "next/image";
import {
  ArrowUpRight,
  Award,
  CheckCircle2,
  QrCode,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
  Zap,
} from "lucide-react";
import { EventShell } from "@/app/components/EventShell";
import {
  FadeIn,
  HeroEntrance,
  MarqueeTicker,
  StaggerContainer,
  StaggerItem,
} from "@/app/components/ui/MotionPrimitives";
import { SectionHeader } from "@/app/components/ui/SectionHeader";

const features = [
  {
    number: "01",
    title: "Find an event",
    description:
    "Discover curated hackathons, workshops, competitions, and campus meetups — filtered by your interests.",
    image:
      "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=900&auto=format&fit=crop&q=85",
    tag: "Discover",
    button: "Explore events",
    href: "/dashboard",
    icon: Sparkles,
  },
  {
    number: "02",
    title: "Bring your team",
    description:
    "Register solo or as a squad, coordinate attendees effortlessly, and stay notified with live updates.",
    image:
      "https://images.unsplash.com/photo-1521737711867-e3b97375f902?w=900&auto=format&fit=crop&q=85",
    tag: "Collaborate",
    button: "Register your team",
    href: "/dashboard",
    icon: Users,
  },
  {
    number: "03",
    title: "Check in with QR",
    description:
    "Skip the paper queues. Keep your verified QR pass in your pocket for instant check-in at the venue.",
    image:
      "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=900&auto=format&fit=crop&q=85",
    tag: "Entry Pass",
    button: "My registrations",
    href: "/my-registrations",
    icon: QrCode,
  },
];

const tickerItems = [
  "Hackathons",
  "Tech Workshops",
  "QR Check-in Passes",
  "Team Registration",
  "Live Waitlists",
  "Verified Certificates",
  "Campus Competitions",
  "Organizer Tools",
];

const achievementPoints = [
  "Track every event you attend automatically",
  "Download print-ready PDF certificates in one click",
  "Public verification code for recruiters & portfolios",
];

export default function Home() {
  return (
    <EventShell>
        <div className="space-y-24 sm:space-y-32">
          {/* HERO SECTION */}
              <section className="relative">
                <div className="bg-grid-pattern pointer-events-none absolute inset-0 -mx-4 -mt-8 rounded-b-3xl [mask-image:radial-gradient(ellipse_80%_75%_at_50%_30%,#000_35%,transparent_100%)] sm:-mx-6 lg:-mx-8" />

                <div className="relative grid items-center gap-12 pt-4 lg:grid-cols-12 lg:gap-8 lg:pt-8">
                  {/* Copy */}
                  <div className="lg:col-span-7">
                    <HeroEntrance delay={0}>
                      <span className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-3.5 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
                        Your campus. Your community. Your events.
                      </span>
                    </HeroEntrance>

                    <HeroEntrance delay={0.08}>
                      <h1 className="mt-6 font-display text-5xl font-extrabold leading-[1.02] tracking-[-0.04em] text-ink sm:text-6xl lg:text-7xl">
                        Campus events.
                        <br />
                        <span className="text-accent">
                          Team ready.
                        </span>
                      </h1>
                    </HeroEntrance>

                      <HeroEntrance delay={0.16}>
                        <p className="mt-6 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
                          One streamlined hub to discover campus events, register your
                          team, breeze through QR check-ins, and earn verified
                          certificates for everything you build.
                        </p>
                      </HeroEntrance>

                      <HeroEntrance delay={0.24}>
                        <div className="mt-8 flex flex-wrap items-center gap-3.5">
                          <Link
                            href="/dashboard"
                            className="group inline-flex items-center gap-2 rounded-xl bg-accent px-6 py-3.5 text-sm font-bold text-bg transition-all duration-200 hover:bg-accent-hover hover:shadow-[0_14px_34px_-10px_rgba(10,10,10,0.08)]"
                          >
                            Explore events
                            <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                          </Link>

                        <Link
                          href="/signup"
                          className="inline-flex items-center gap-2 rounded-xl border border-line-strong bg-surface/80 px-6 py-3.5 text-sm font-semibold text-ink backdrop-blur-sm transition-colors hover:border-accent/50 hover:text-accent"
                        >
                          Create account
                        </Link>

                          <Link
                            href="/login"
                            className="px-2 py-2 text-sm font-medium text-muted underline-offset-4 transition-colors hover:text-ink hover:underline"
                          >
                            Sign in
                          </Link>
                        </div>
                      </HeroEntrance>

                      <HeroEntrance delay={0.32}>
                        <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4 border-t border-line/80 pt-6 text-xs text-muted">
                          <div className="flex items-center gap-2">
                            <QrCode className="h-4 w-4 text-accent" />
                            <span>Instant QR Entry Passes</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <ShieldCheck className="h-4 w-4 text-accent" />
                            <span>Role-based Access</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Award className="h-4 w-4 text-accent" />
                            <span>Verifiable Certificates</span>
                          </div>
                        </div>
                      </HeroEntrance>
                    </div>

                    {/* Visual Showcase */}
                    <div className="relative lg:col-span-5">
                      <HeroEntrance delay={0.18} y={28}>
                        <div className="relative mx-auto max-w-md lg:max-w-none">
                          {/* Ambient glow */}
                          <div
                            aria-hidden="true"
                            className="animate-pulse-glow pointer-events-none absolute -inset-4 rounded-3xl bg-accent/15 blur-3xl"
                          />

                            {/* Main Card */}
                            <div className="relative overflow-hidden rounded-3xl border border-line-strong bg-surface p-3 shadow-2xl">
                              <div className="flex items-center justify-between px-3 py-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
                                <span>EventHub / 2026</span>
                                <span className="inline-flex items-center gap-1.5 text-accent">
                                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
                                  Live Campus
                                </span>
                              </div>

                              <div className="relative aspect-[4/4.3] overflow-hidden rounded-2xl">
                                <Image
                                  src="https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1000&auto=format&fit=crop&q=85"
                                  alt="Students collaborating at a campus tech event"
                                  fill
                                  unoptimized
                                  className="object-cover transition-transform duration-700 hover:scale-105"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/25 to-transparent" />

                              <div className="absolute inset-x-5 bottom-5 flex items-end justify-between gap-4">
                                <div>
                                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
                                    Something exciting awaits
                                  </span>
                                  <h2 className="mt-1 font-display text-2xl font-bold leading-tight text-ink">
                                    Your next big thing starts here.
                                  </h2>
                                </div>
                                <Link
                                  href="/dashboard"
                                  aria-label="Browse events"
                                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent text-bg transition-transform duration-200 hover:scale-105 hover:rotate-6"
                                >
                                  <ArrowUpRight className="h-5 w-5" />
                                </Link>
                              </div>
                            </div>
                          </div>

                          {/* Floating Tags */}
                          <div className="animate-float-slow absolute -top-4 -left-3 hidden items-center gap-2 rounded-2xl border border-line-strong bg-surface/95 px-4 py-2.5 text-xs font-semibold text-ink shadow-xl backdrop-blur-md sm:flex">
                            <Zap className="h-4 w-4 text-accent" />
                            Find your squad
                          </div>

                            <div
                              className="animate-float-slow absolute -right-3 -bottom-5 hidden items-center gap-2 rounded-2xl border border-accent/35 bg-surface/95 px-4 py-2.5 text-xs font-semibold text-ink shadow-xl backdrop-blur-md sm:flex"
                              style={{ animationDelay: "1.6s" }}
                            >
                              <Trophy className="h-4 w-4 text-warning" />
                              Verify achievements
                            </div>
                          </div>
                      </HeroEntrance>
                    </div>
                  </div>
              </section>

                  {/* MARQUEE TICKER */}
                  <div className="-mx-4 sm:-mx-6 lg:-mx-8">
                    <MarqueeTicker items={tickerItems} />
                  </div>

                        {/* HOW IT WORKS / FEATURES */}
        <section id="features" className="space-y-10">
                        <FadeIn>
                          <SectionHeader
                            eyebrow="How EventHub works"
                            title="Your next event,"
                            accent="sorted."
                            description="Everything students, organizers, and volunteers need to run campus experiences without friction."
                            action={
                              <Link
                                href="/dashboard"
                                className="inline-flex items-center gap-1.5 rounded-xl border border-line-strong bg-surface px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-accent/50 hover:text-accent"
                              >
                  View all events
                  <ArrowUpRight className="h-4 w-4" />
                        </Link>
              }
            />
                      </FadeIn>

                        <StaggerContainer className="grid gap-6 md:grid-cols-3">
                          {features.map((feature) => {
                            const Icon = feature.icon;
                            return (
                              <StaggerItem key={feature.number}>
                                <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-all duration-300 hover:-translate-y-1.5 hover:border-accent/40 hover:shadow-[0_24px_60px_-28px_rgba(10,10,10,0.08)]">
                                  <div className="relative aspect-[16/10] overflow-hidden bg-surface-elevated">
                                    <Image
                                      src={feature.image}
                                      alt={feature.title}
                                      fill
                                      unoptimized
                                      className="object-cover transition-transform duration-700 group-hover:scale-105"
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/20 to-transparent" />
                                    <div className="absolute inset-x-4 top-4 flex items-center justify-between">
                                      <span className="rounded-full border border-white/15 bg-bg/70 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-ink backdrop-blur-md">
                                        {feature.tag}
                                      </span>
                                      <span className="font-mono text-xs font-bold text-accent">
                                        {feature.number}
                                      </span>
                                    </div>
                                  </div>

                      <div className="flex flex-1 flex-col p-6">
                        <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl border border-accent/25 bg-accent/10 text-accent">
                          <Icon className="h-5 w-5" />
                        </div>
                        <h3 className="font-display text-2xl font-bold tracking-tight text-ink">
                          {feature.title}
                        </h3>
                        <p className="mt-2.5 flex-1 text-sm leading-relaxed text-muted">
                          {feature.description}
                        </p>

                        <Link
                          href={feature.href}
                          className="mt-6 inline-flex items-center justify-between rounded-xl border border-line bg-surface-elevated px-4 py-3 text-sm font-semibold text-ink transition-all duration-200 group-hover:border-accent/40 group-hover:bg-accent group-hover:text-bg"
                        >
                          <span>{feature.button}</span>
                          <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                        </Link>
                      </div>
                    </article>
                </StaggerItem>
                );
            })}
              </StaggerContainer>
          </section>

          {/* COMPETITIONS & HACKATHONS */}
            <section className="space-y-10">
              <FadeIn>
                <SectionHeader
                  eyebrow="Compete. Create. Innovate."
                  title="Competitions &"
                  accent="Hackathons"
                  description="Challenge yourself, ship bold ideas with talented teammates, and stand out across campus."
                />
              </FadeIn>

                  <StaggerContainer className="grid gap-6 lg:grid-cols-2">
                    <StaggerItem>
                      <Link
                        href="/dashboard?type=hackathons"
                        className="group relative block aspect-[16/10] overflow-hidden rounded-3xl border border-line"
                      >
                        <Image
                          src="https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=900&auto=format&fit=crop&q=85"
                          alt="Students working together at a hackathon"
                          width={900}
                          height={600}
                          unoptimized
                          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/55 to-bg/10" />
                        <div className="absolute inset-x-7 bottom-7">
                          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">
                            01 / Build something new
                          </span>
                          <h3 className="mt-2 font-display text-3xl font-bold text-ink sm:text-4xl">
                            Hackathons
                          </h3>
                          <p className="mt-2 max-w-md text-sm text-ink/80">
                            Collaborate, code through the night, and turn ambitious
                            prototypes into working solutions.
                          </p>
                          <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-accent">
                            Explore hackathons
                            <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                          </span>
                        </div>
                      </Link>
                    </StaggerItem>

              <StaggerItem>
                <Link
                  href="/dashboard?type=competitions"
                  className="group relative block aspect-[16/10] overflow-hidden rounded-3xl border border-line"
                >
                  <Image
                    src="https://images.unsplash.com/photo-1523580494863-6f3031224c94?w=900&auto=format&fit=crop&q=85"
                    alt="Students attending a campus competition"
                    width={900}
                    height={600}
                    unoptimized
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/55 to-bg/10" />
                  <div className="absolute inset-x-7 bottom-7">
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">
                      02 / Show your skills
                    </span>
                    <h3 className="mt-2 font-display text-3xl font-bold text-ink sm:text-4xl">
                      Competitions
                    </h3>
                    <p className="mt-2 max-w-md text-sm text-ink/80">
                      Step into quizzes, pitch battles, and technical challenges
                      to sharpen your edge.
                    </p>
                    <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-accent">
                      Find competitions
                      <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </span>
                  </div>
                </Link>
              </StaggerItem>
            </StaggerContainer>
          </section>

          {/* CERTIFICATES & ACHIEVEMENTS */}
              <FadeIn>
                <section className="relative overflow-hidden rounded-3xl border border-line bg-surface p-8 sm:p-12 lg:p-16">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-accent/10 blur-3xl"
                  />
                  <div className="relative grid items-center gap-12 lg:grid-cols-12">
                    <div className="lg:col-span-6">
                      <span className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">
                        <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                        Every milestone matters
                      </span>
                      <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl lg:text-5xl">
                        Certificates &{" "}
                        <span className="text-accent">Achievements</span>
                      </h2>
                      <p className="mt-4 max-w-lg text-base leading-relaxed text-muted">
                        Every event you join is a credential worth showcasing. Keep
                        your participation, awards, and verifiable codes neatly
                        organized in one place.
                      </p>

                      <ul className="mt-6 space-y-3">
                        {achievementPoints.map((point) => (
                          <li
                            key={point}
                            className="flex items-center gap-3 text-sm text-ink/90"
                          >
                            <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-accent" />
                            <span>{point}</span>
                          </li>
                        ))}
                      </ul>

                      <div className="mt-8 flex flex-wrap gap-3">
                        <Link
                          href="/my-registrations"
                          className="group inline-flex items-center gap-2 rounded-xl bg-accent px-6 py-3.5 text-sm font-bold text-bg transition-all hover:bg-accent-hover hover:shadow-[0_12px_30px_-10px_rgba(10,10,10,0.08)]"
                        >
                          View my registrations
                          <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                        </Link>
                        <Link
                          href="/my-achievements"
                          className="inline-flex items-center gap-2 rounded-xl border border-line-strong bg-surface-elevated px-5 py-3.5 text-sm font-semibold text-ink transition-colors hover:border-accent/50 hover:text-accent"
                        >
                          My achievements
                        </Link>
                      </div>
                    </div>

                      <div className="relative lg:col-span-6">
                        <div className="relative mx-auto max-w-md rotate-1 rounded-xl border-2 border-ink bg-white p-8 shadow-[12px_12px_0px_0px_#e10600] transition-transform duration-300 hover:rotate-0">
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-accent">
                              EventHub / Recognition
                            </span>
                            <Award className="h-6 w-6 text-accent" />
                          </div>
                          <div className="my-8 border-y border-dashed border-line-strong py-7 text-center">
                            <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-muted">
                              Presented for Excellence
                            </p>
                            <h3 className="mt-2 font-display text-3xl font-bold text-ink">
                              Certificate of Achievement
                            </h3>
                            <p className="mt-3 text-sm text-muted">
                              Verified participation with shareable credential ID
                            </p>
                          </div>
                          <div className="flex items-center justify-between text-xs text-muted">
                            <span className="font-mono text-ink/80">
                              ID: EH-2026-VERIFIED
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-full border border-accent/35 bg-accent/10 px-2.5 py-1 font-mono text-[10px] font-semibold text-accent">
                              <ShieldCheck className="h-3.5 w-3.5" />
                              Verified
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                </section>
              </FadeIn>

                {/* BOTTOM CTA */}
                <FadeIn>
                  <section className="relative overflow-hidden rounded-2xl border-2 border-ink bg-surface p-8 sm:p-14">
                    <div className="relative flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
                      <div className="max-w-xl">
                        <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">
                          Your next experience starts here
                        </span>
                        <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-ink sm:text-5xl">
                          Ready to be part of something{" "}
                          <span className="text-accent">great?</span>
                        </h2>
                        <p className="mt-3 text-base text-muted">
                          Jump into upcoming hackathons, workshops, and campus events in
                          seconds.
                        </p>
                      </div>
                      <Link
                        href="/dashboard"
                        className="group inline-flex shrink-0 items-center gap-2 rounded-xl bg-accent px-7 py-4 text-sm font-bold text-bg transition-all hover:bg-accent-hover hover:shadow-[0_14px_34px_-10px_rgba(10,10,10,0.08)]"
                      >
                        Get started
                        <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </Link>
                    </div>
                  </section>
                </FadeIn>

                {/* FOOTER */}
                <footer className="flex flex-col items-center justify-between gap-4 border-t border-line pt-8 text-sm text-muted sm:flex-row">
                  <Link
                    href="/"
                    className="inline-flex items-center gap-2 font-display text-base font-bold text-ink"
                  >
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent text-bg">
                      <Sparkles className="h-3.5 w-3.5 stroke-[2.5]" />
                    </span>
                    EventHub
                  </Link>
                  <p className="text-xs text-muted">
                    Discover events. Build teams. Showcase verified achievements.
                  </p>
                  <div className="flex items-center gap-5 text-xs font-medium">
                    <Link href="/dashboard" className="hover:text-accent">
                      Explore
                    </Link>
                    <Link href="/signup" className="hover:text-accent">
                      Sign up
                    </Link>
                    <Link href="/login" className="inline-flex items-center gap-1 hover:text-accent">
                      Sign in <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </footer>
            </div>
          </EventShell>
          );
}
