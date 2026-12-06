import { createFileRoute, Link } from '@tanstack/react-router';
import {
  ArrowRight,
  CalendarCheck2,
  Clock3,
  ExternalLink,
  Gavel,
  Globe,
  IdCard,
  IndianRupee,
  Laptop,
  MapPin,
  Sparkles,
  Trophy,
  Users2,
  Zap,
} from 'lucide-react';
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { EVENTS } from '@/lib/events';

function updateCardGlow(event: PointerEvent<HTMLElement>) {
  if (event.pointerType === 'touch') return;

  const bounds = event.currentTarget.getBoundingClientRect();
  event.currentTarget.style.setProperty('--pointer-x', `${event.clientX - bounds.left}px`);
  event.currentTarget.style.setProperty('--pointer-y', `${event.clientY - bounds.top}px`);
}

function clearCardGlow(event: PointerEvent<HTMLElement>) {
  event.currentTarget.style.removeProperty('--pointer-x');
  event.currentTarget.style.removeProperty('--pointer-y');
}

// No head() here: the home route inherits title/description/og/twitter from
// __root.tsx, and ships no og:image so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute('/')({
  component: Index,
});

const highlights = [
  { label: 'Events', value: '6+' },
  { label: 'Teams', value: '100+' },
  { label: 'Participants', value: '500+' },
  { label: 'Experience', value: '1 Day' },
];

const aboutHighlights = [
  { icon: Sparkles, label: 'Innovation' },
  { icon: Users2, label: 'Collaboration' },
  { icon: Zap, label: 'Problem Solving' },
  { icon: Laptop, label: 'Technology' },
  { icon: Globe, label: 'Cyber Space' },
  { icon: Trophy, label: '₹10,500 Prizes' },
];

const eventTimeline = [
  {
    time: '08:30 AM – 09:30 AM',
    title: 'Entry Pass Check-In @ Thiruvalluvar Arangam',
  },
  { time: '09:30 AM – 10:30 AM', title: 'Inauguration Ceremony' },
  {
    time: '10:45 AM – 01:00 PM',
    title: 'IQ BLITZ, SLIDECRAFT, SKETCH2SITE, MINIFLIX',
  },
  { time: '01:00 PM – 02:00 PM', title: 'Lunch Break' },
  {
    time: '02:00 PM – 03:45 PM',
    title: 'BEAT BLAST & SOLO STORM',
  },
  {
    time: '04:00 PM – 05:00 PM',
    title: 'Valedictory Ceremony & Cash Prize Distribution',
  },
];

const teamMembers = [
  { initials: 'S1', name: 'Dr.P. SRIMANCHARI', role: 'HoD i/c', photo: '/hod-incharge.jpeg', photoPosition: '50% 22%' },
  { initials: 'S2', name: 'Dr. G. Vijaiprabhu', role: 'Assistant Professor', photo: '/vijaiprabhu.jpg', photoPosition: '50% 22%' },
  { initials: 'S3', name: 'Dr. J. Vandarkuzhali', role: 'Assistant Professor', photo: '/vandarkuzhali.jpg', photoPosition: '50% 22%' },
  { initials: 'S4', name: 'Dr. P. Rathiga', role: 'Assistant Professor', photo: '/rathiga.jpg', photoPosition: '50% 22%' },
  { initials: 'S5', name: 'Dr. K. Sathishkumar', role: 'Assistant Professor', photo: '/sathishkumar.jpg', photoPosition: '50% 22%' },
  { initials: 'S6', name: 'Dr. R. Nandhakumar', role: 'Assistant Professor', photo: '/nandhakumar.jpg', photoPosition: '50% 22%' },
  { initials: 'S7', name: 'Dr. B. Arivazhagan', role: 'Assistant Professor', photo: '/arivazhagan.jpg', photoPosition: '50% 22%' },
];

const felicitationMembers = [
  { initials: 'PR', name: 'Dr. R. SANKARASUBRAMANIAN', role: 'Principal', photo: '/principal.jpg', photoPosition: '50% 18%' },
  { initials: 'DR', name: 'Dr. R. VENKATACHALAM', role: 'Director', photo: '/director.jpg', photoPosition: '50% 18%' },
  { initials: 'CE', name: 'Dr. M. VENKATACHALAM', role: 'Controller of Examinations', photo: '/controller-examinations.jpg', photoPosition: '50% 18%' },
  { initials: 'DC', name: 'Dr. S. KARTHIKEYAN', role: 'Deputy Controller of Examinations', photo: '/deputy-controller-examinations.jpg', photoPosition: '50% 18%' },
];

const officeBearers = [
  { initials: 'PR', name: 'MATHANRAM A', role: 'Chairman',subtitle: 'MCA-II', photo: '/chairman.jpg', photoPosition: '50% 18%' },
  { initials: 'VP', name: 'S. M. DESIKAN', role: 'Vice Chairman', subtitle: 'MCA-I', photo: '/vice-chairman.jpg', photoPosition: '50% 22%' },
  { initials: 'SE', name: 'S. HEMALATHA', role: 'Secretary', subtitle: 'CS-II', photo: '/secretary.jpg', photoPosition: '50% 18%' },
  { initials: 'JS', name: 'E. S. RAVIN', role: 'Joint Secretary', subtitle: 'CS-I', photo: '/joint-secretary.jpg', photoPosition: '50% 18%' },
  { initials: 'TR', name: 'T. SANGEETHA', role: 'Treasurer', subtitle: 'CS-III', photo: '/treasurer.jpg', photoPosition: '50% 18%' },
  { initials: 'EM', name: 'M. HARSHAVARDHANAN', role: 'Treasurer', subtitle: 'CS-III',photo: '/executive-member.jpg', photoPosition: '50% 18%' },
];

const studentCoordinators = [
  {
    initials: 'AS',
    name: 'ABUBAKER SIDDIQ J',
    subtitle: 'MCA-II',
    role: 'MIRROR CO-ORDINATORS HEAD ',
    photo: '/abubaker-siddiq.jpg',
    photoPosition: '50% 20%',
  },
  {
    initials: 'KB',
    name: 'KAVINRAJ B',
    subtitle: 'MCA-I',
    role: 'Student Coordinator',
    photo: '/kavinraj-b.jpg',
    photoPosition: '50% 20%',
  },
  {
    initials: 'DS',
    name: 'DIVYADHARSHINI S ',
    subtitle: 'CS-III',
    role: 'Student Coordinator',
    photo: '/divyadharshini-s.jpg',
    photoPosition: '50% 18%',
  },
  {
    initials: 'T',
    name: 'PRASANTH T',
    subtitle: 'CS III',
    role: 'Student Coordinator',
    photo: '/prasanth.jpg',
    photoPosition: '50% 18%',
  },
];

function Index() {
  const revealRootRef = useRef<HTMLDivElement>(null);
  const preview = EVENTS.slice(0, 3);
  const { ref: aboutPanelRef, isVisible: aboutPanelVisible } =
    useRevealOnView<HTMLElement>();
  const { ref: aboutEmblemRef, isVisible: aboutEmblemVisible } =
    useRevealOnView<HTMLDivElement>();

  useEffect(() => {
    const root = revealRootRef.current;
    if (!root || typeof IntersectionObserver === 'undefined') return;

    root.querySelectorAll<HTMLElement>('[data-reveal-stagger]').forEach((group) => {
      Array.from(group.children).forEach((child, index) => {
        if (child instanceof HTMLElement) {
          child.style.transitionDelay = `${index * 100}ms`;
        }
      });
    });

    const targets = root.querySelectorAll<HTMLElement>(
      '[data-reveal], [data-reveal-stagger] > *',
    );
    targets.forEach((target) => {
      target.dataset['revealState'] = 'pending';
    });

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && entry.target instanceof HTMLElement) {
            entry.target.dataset['revealState'] = 'visible';
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -32px 0px' },
    );

    targets.forEach((target) => observer.observe(target));
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={revealRootRef} className="relative overflow-hidden">
      <div className="animated-grid pointer-events-none absolute inset-0 bg-grid opacity-40" />
      <div className="ambient-orb ambient-orb-left pointer-events-none absolute -left-12 top-20 h-64 w-64 rounded-full bg-primary/20 blur-3xl" />
      <div className="ambient-orb ambient-orb-right pointer-events-none absolute right-0 top-40 h-72 w-72 rounded-full bg-primary/10 blur-3xl" />
      <div className="ambient-orb ambient-orb-center pointer-events-none absolute left-1/2 top-[55%] h-80 w-80 rounded-full bg-primary/5 blur-3xl" />

      <section data-reveal className="relative isolate w-full px-4 py-8 text-center sm:px-6 sm:py-10 lg:py-14">
        <div className="relative mx-auto max-w-7xl">
          <div className="relative mx-auto flex flex-col items-center justify-center xl:block">
            <img
              src="/college-logo.png"
              alt="Erode Arts and Science College emblem"
              className="college-emblem -translate-y-3 h-16 w-16 shrink-0 object-contain sm:h-20 sm:w-20 lg:h-28 lg:w-28 xl:absolute xl:left-24 xl:top-0 2xl:left-20"
            />
            <div className="mx-auto w-full max-w-5xl text-center">
              <p className="text-2xl font-extrabold uppercase tracking-[0.06em] text-white sm:text-3xl lg:text-6xl">
                Erode Arts and Science College
              </p>
              <p className="mt-2 text-center text-xs font-semibold tracking-[0.18em] text-muted-foreground sm:text-sm">
                (Autonomous), Erode - 638009
              </p>
            </div>
          </div>

          <div className="mx-auto my-3 h-px w-24 bg-gradient-to-r from-transparent via-primary to-transparent sm:my-4" />

          <p className="text-base font-extrabold uppercase leading-snug tracking-[0.08em] text-violet-300 sm:text-2xl sm:tracking-[0.12em]">
            PG and Research Department of Computer Science
          </p>
          <p className="mt-2 text-base font-extrabold uppercase leading-snug tracking-[0.08em] text-violet-300 sm:text-2xl sm:tracking-[0.12em]">
            Computer Science Association
          </p>

          <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-primary/35 bg-primary/10 px-4 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-primary sm:mt-4 sm:px-5 sm:text-xs sm:tracking-[0.2em]">
            <Sparkles className="badge-spark h-3.5 w-3.5 text-primary" />
            17th Intercollegiate IT Fete
          </div>

          <h1 className="hero-title-glow mt-3 text-5xl font-black uppercase leading-none tracking-[0.04em] text-white sm:mt-4 sm:text-5xl lg:text-8xl">
            MIRROR <span className="text-gradient">2K27</span>
          </h1>
          <EventCountdown />
          <p className="mt-4 text-sm font-semibold uppercase tracking-[0.12em] text-primary sm:text-lg sm:tracking-[0.2em]">
            Unleash Your Talent. Challenge Your Limits. Create Your Moment.
          </p>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-muted-foreground sm:text-base">
            Step into a world of innovation, creativity, competition, and unforgettable experiences. Join us at MIRROR 2K27 and showcase your skills.
          </p>

          <div className="hero-actions mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <Link to="/events" className="action-primary inline-flex items-center justify-center gap-2 rounded-full bg-primary px-6 py-3.5 font-semibold text-primary-foreground transition hover:bg-primary/90">
              Explore Events
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/register" className="action-secondary inline-flex items-center justify-center rounded-full border border-primary/35 bg-background/60 px-6 py-3.5 font-semibold text-foreground transition hover:border-primary/60">
              Register Now
            </Link>
          </div>

          <div
            className="mirror-stage relative mx-auto mt-10 aspect-video w-full max-w-4xl overflow-hidden rounded-2xl border-0 bg-background shadow-[0_0_50px_rgba(147,51,234,0.2)] sm:mt-12"
            role="img"
            aria-label="Animated MIRROR 2K27 event title"
          >
            <div className="mirror-stage-grid pointer-events-none absolute inset-0" aria-hidden="true" />
            <div className="mirror-stage-glow mirror-stage-glow-left pointer-events-none absolute" aria-hidden="true" />
            <div className="mirror-stage-glow mirror-stage-glow-right pointer-events-none absolute" aria-hidden="true" />
            <div className="mirror-stage-orbit mirror-stage-orbit-outer pointer-events-none absolute" aria-hidden="true">
              <span className="mirror-stage-orbit-dot" />
            </div>
            <div className="mirror-stage-orbit mirror-stage-orbit-inner pointer-events-none absolute" aria-hidden="true">
              <span className="mirror-stage-orbit-dot" />
            </div>
            <div className="mirror-stage-content relative z-10 flex h-full flex-col items-center justify-center px-4 text-center">
              <p className="mirror-stage-kicker text-[9px] font-bold uppercase tracking-[0.35em] text-primary sm:text-xs">
                17th Intercollegiate IT Fete
              </p>
              <h2 className="mirror-stage-title mt-3 text-5xl font-black uppercase leading-none tracking-[-0.06em] text-white sm:text-7xl lg:text-8xl">
                MIRROR <span className="text-gradient">2K27</span>
              </h2>
              <p className="mirror-stage-caption mt-4 text-[9px] font-semibold uppercase tracking-[0.2em] text-muted-foreground sm:text-xs sm:tracking-[0.35em]">
                Unleash your talent. Create your moment.
              </p>
              <div className="mirror-stage-signal mt-5 h-px w-24 bg-gradient-to-r from-transparent via-primary to-transparent sm:w-36" />
            </div>
          </div>
        </div>
      </section>

      <section
        data-reveal
        className="relative mx-auto mt-10 max-w-7xl px-4 sm:mt-14 sm:px-6 lg:px-8"
        aria-labelledby="about-mirror-heading"
      >
        <div className="mb-6">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-primary sm:text-sm">
            01 / About the fete
          </p>
          <h2
            id="about-mirror-heading"
            className="mt-2 text-3xl font-black uppercase tracking-tight text-white sm:text-4xl lg:text-5xl"
          >
            About <span className="text-gradient">MIRROR 2K27</span>
          </h2>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.45fr_0.85fr]">
          <article
            ref={aboutPanelRef}
            className={`about-event-panel relative overflow-hidden border bg-card/80 px-5 py-6 sm:px-8 sm:py-8 ${
              aboutPanelVisible ? 'about-event-panel--visible' : ''
            }`}
          >
            <p className="text-base font-semibold leading-8 text-foreground sm:text-lg">
              <span className="font-extrabold text-primary">MIRROR 2K27</span> is the 17th
              Intercollegiate IT Fete, bringing together innovative minds, coding enthusiasts,
              and tech talents. It is organized by the PG and Research Department of Computer
              Science and the Computer Science Association at Erode Arts and Science College
              (Autonomous), Erode - 638009.
            </p>
            <p className="mt-5 text-sm leading-7 text-muted-foreground sm:text-base">
              The event offers an exciting platform to showcase technical skills, creativity,
              and problem-solving. Teams can turn ideas into impactful solutions while gaining
              hands-on experience.
            </p>

            <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {aboutHighlights.map(({ icon: Icon, label }) => (
                <div
                  key={label}
                  className="flex min-h-14 items-center justify-center gap-2 rounded-lg border border-primary/40 bg-background/70 px-3 py-3 text-center text-sm font-bold text-foreground transition hover:border-primary hover:bg-primary/10"
                >
                  <Icon className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                  <span>{label}</span>
                </div>
              ))}
            </div>
          </article>

          <aside className="about-emblem-panel relative flex min-h-80 items-center justify-center overflow-hidden rounded-2xl border border-primary bg-card/70 p-8 shadow-[0_0_40px_rgba(147,51,234,0.12)]">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(147,51,234,0.16),transparent_65%)]" />
            <div
              ref={aboutEmblemRef}
              className={`about-emblem ${
                aboutEmblemVisible ? 'about-emblem--visible' : ''
              }`}
            >
              <svg
                className="pointer-events-none absolute inset-0 h-full w-full"
                viewBox="0 0 320 320"
                fill="none"
                aria-hidden="true"
              >
                <circle
                  className="about-emblem-ring about-emblem-ring--outer"
                  cx="160"
                  cy="160"
                  r="147"
                  pathLength="1000"
                  strokeDasharray="1.5 10"
                />
                <circle
                  className="about-emblem-ring about-emblem-ring--middle"
                  cx="160"
                  cy="160"
                  r="138"
                  pathLength="1000"
                />
                <circle
                  className="about-emblem-ring about-emblem-ring--inner"
                  cx="160"
                  cy="160"
                  r="128"
                  pathLength="1000"
                />
              </svg>
              <div className="relative z-10 w-[60%] text-center">
                <p className="mx-auto max-w-full text-[10px] font-bold uppercase leading-4 tracking-[0.1em] text-primary">
                  17th Intercollegiate IT Fete
                </p>
                <p className="mt-2 whitespace-nowrap text-[clamp(1.75rem,5vw,2.5rem)] font-black uppercase leading-none tracking-tight text-white">
                  MIRROR
                </p>
                <p className="whitespace-nowrap text-[clamp(1.75rem,5vw,2.5rem)] font-black leading-none text-gradient">
                  2K27
                </p>
                <div className="mx-auto mt-3 inline-flex max-w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-primary/50 bg-background/80 px-2.5 py-1.5 text-[10px] font-bold text-primary sm:text-xs">
                  <Trophy className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                  ₹10,500 prize pool
                </div>
              </div>
            </div>
          </aside>
        </div>
      </section>

      <section
        data-reveal
        className="mx-auto mt-20 max-w-7xl px-4 sm:px-6 lg:px-8"
        aria-labelledby="event-timeline-heading"
      >
        <div className="mb-8">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary sm:text-sm">
            05 / Schedule (06.01.2027)
          </p>
          <h2
            id="event-timeline-heading"
            className="heading-accent mt-2 text-3xl font-black uppercase tracking-tight text-white sm:text-4xl"
          >
            Event Timeline
          </h2>
        </div>

        <div className="relative">
          <div className="timeline-rail absolute bottom-5 left-3 top-5 w-px" aria-hidden="true" />
          <ol className="space-y-5" data-reveal-stagger>
            {eventTimeline.map((item) => (
              <li key={item.time} className="relative pl-10 sm:pl-12">
                <span
                  className="timeline-node absolute left-0 top-5 flex h-6 w-6 items-center justify-center rounded-full border border-primary bg-background shadow-[0_0_18px_rgba(147,51,234,0.35)]"
                  aria-hidden="true"
                >
                  <span className="h-2.5 w-2.5 rounded-full bg-primary" />
                </span>
                <article
                  className="pointer-glow timeline-card rounded-lg border border-primary/45 bg-card/85 p-5 transition hover:border-primary hover:shadow-[0_0_28px_rgba(147,51,234,0.12)] sm:p-6"
                  onPointerMove={updateCardGlow}
                  onPointerLeave={clearCardGlow}
                >
                  <p className="flex items-center gap-2 text-sm font-extrabold tracking-wide text-primary sm:text-base">
                    <Clock3 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {item.time}
                  </p>
                  <h3 className="mt-2 text-base font-bold leading-7 text-white sm:text-lg">
                    {item.title}
                  </h3>
                </article>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <section data-reveal-stagger className="mt-16 grid gap-4 md:grid-cols-4">
          {highlights.map((item) => (
            <div
              key={item.label}
              className="pointer-glow stat-card rounded-2xl border border-border bg-card/80 p-4 text-center shadow-[0_0_30px_rgba(147,51,234,0.08)]"
              onPointerMove={updateCardGlow}
              onPointerLeave={clearCardGlow}
            >
              <p className="text-2xl font-extrabold text-primary">{item.value}</p>
              <p className="mt-1 text-sm text-muted-foreground">{item.label}</p>
            </div>
          ))}
        </section>

        <section data-reveal-stagger className="mt-20 grid gap-6 lg:grid-cols-3">
          <FeatureCard icon={CalendarCheck2} title="Innovation meets execution" description="From tech showcases to artistic performances, MIRROR 2K27 celebrates bold ideas and talented minds." />
          <FeatureCard icon={Users2} title="Collaboration & energy" description="Build teams, compete with confidence, and showcase your creativity across multiple disciplines." />
          <FeatureCard icon={Trophy} title="Recognition that matters" description="From event winners to unforgettable experiences, every participant is given a chance to shine." />
        </section>

        <section data-reveal className="mt-20" aria-labelledby="participant-rules-heading">
          <div className="mb-8 max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-[0.22em] text-primary">Before you join us</p>
            <h2 id="participant-rules-heading" className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Participant Rules
            </h2>
            <p className="mt-3 leading-7 text-muted-foreground">
              Please review these important guidelines before registering for MIRROR 2K27.
            </p>
          </div>
          <div data-reveal-stagger className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <RuleCard
              icon={IndianRupee}
              iconTheme="from-amber-300/35 to-amber-600/10 text-amber-300 ring-amber-400/40 shadow-amber-500/10"
              number="01"
              title="Registration Fee"
              description="₹150 per participant. Includes event access, refreshments, lunch, and a participation kit."
            />
            <RuleCard
              icon={IdCard}
              iconTheme="from-purple-300/25 to-purple-600/10 text-purple-300 ring-purple-300/30 shadow-purple-500/10"
              number="02"
              title="ID Card Mandatory"
              description="All participants must bring a valid college ID card along with their digital QR entry pass."
            />
            <RuleCard
              icon={Clock3}
              iconTheme="from-violet-300/25 to-fuchsia-600/10 text-violet-300 ring-violet-300/30 shadow-violet-500/10"
              number="03"
              title="Reporting & Punctuality"
              description="All participants must report at Thiruvalluvar Arangam between 8:30 AM and 9:15 AM on 06.01.2027."
            />
            <RuleCard
              icon={Gavel}
              iconTheme="from-rose-300/25 to-red-600/10 text-rose-300 ring-rose-300/30 shadow-rose-500/10"
              number="04"
              title="Authority & Judging"
              description="The decision of the judges and event heads will be final and binding on all participating teams."
            />
            <RuleCard
              icon={Laptop}
              iconTheme="from-cyan-300/25 to-indigo-600/10 text-cyan-300 ring-cyan-300/30 shadow-cyan-500/10"
              number="05"
              title="Requirements"
              description="Participants for technical events must bring their own laptops and necessary peripherals."
            />
            <RuleCard
              icon={CalendarCheck2}
              iconTheme="from-amber-300/35 to-amber-600/10 text-amber-300 ring-amber-400/40 shadow-amber-500/10"
              number="06"
              title="No Spot Registration"
              description="On-the-spot registrations will not be accepted. Please complete your registration in advance."
            />
          </div>
        </section>

        <section data-reveal className="mt-24" aria-labelledby="felicitation-heading">
          <div className="prize-pool-panel relative mb-10 overflow-hidden rounded-2xl border border-primary/35 px-5 py-6 text-center sm:px-8 sm:py-7">
            <div className="prize-pool-grid" />
            <div className="prize-pool-scanline" />
            <div className="prize-pool-glow prize-pool-glow-left" />
            <div className="prize-pool-glow prize-pool-glow-right" />
            <div className="prize-pool-particles" aria-hidden="true">
              <span />
              <span />
              <span />
              <span />
              <span />
              <span />
              <span />
              <span />
            </div>
            <div className="relative z-10 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-5">
              <div className="prize-pool-emblem relative grid h-16 w-16 shrink-0 place-items-center sm:h-20 sm:w-20">
                <div className="prize-pool-orbit prize-pool-orbit-one" />
                <div className="prize-pool-orbit prize-pool-orbit-two" />
                <div className="prize-pool-icon grid h-12 w-12 place-items-center rounded-full border border-primary/50 bg-primary/15 text-primary shadow-[0_0_28px_rgb(37_99_235/35%)] sm:h-14 sm:w-14">
                  <Trophy className="h-6 w-6 sm:h-7 sm:w-7" />
                </div>
              </div>
              <div className="min-w-0">
                <p className="prize-pool-kicker text-xs font-bold uppercase tracking-[0.28em] text-primary sm:text-sm">
                  Total Prize Pool
                </p>
                <p className="prize-pool-amount mt-1 inline-flex items-center justify-center text-4xl font-black tracking-tight text-white sm:text-5xl">
                  <IndianRupee className="prize-pool-currency h-8 w-8 sm:h-10 sm:w-10" />
                  <span>10,500</span>
                </p>
              </div>
            </div>
          </div>

          <div className="mb-10 border-b border-primary/25 pb-5">
            <p className="font-mono text-sm font-bold uppercase tracking-[0.3em] text-primary">
              Felicitation
            </p>
            <h2 id="felicitation-heading" className="heading-accent mt-3 text-3xl font-extrabold uppercase tracking-wide text-white sm:text-4xl">
              Felicitation Ceremony
            </h2>
          </div>
          <div data-reveal-stagger className="grid gap-5 sm:grid-cols-2 md:grid-cols-4">
            {felicitationMembers.map((member) => (
              <TeamMemberCard key={member.initials} member={member} />
            ))}
          </div>
        </section>

        <section data-reveal className="mt-24" aria-labelledby="team-heading">
          <div className="mb-10 border-b border-primary/25 pb-5">
            <p className="font-mono text-sm font-bold uppercase tracking-[0.3em] text-primary">
              Our Team
            </p>
            <h2 id="team-heading" className="heading-accent mt-3 text-3xl font-extrabold uppercase tracking-wide text-white sm:text-4xl">
              Department &amp; Association Team
            </h2>
            <p className="mt-6 text-center text-lg font-bold uppercase tracking-[0.16em] text-primary sm:text-xl">
              Department of Computer Science Staff
            </p>
          </div>
          <div data-reveal-stagger className="mx-auto grid max-w-6xl gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {teamMembers.map((member) => (
              <TeamMemberCard key={member.name} member={member} />
            ))}
          </div>
        </section>

        <section data-reveal className="mt-20" aria-labelledby="office-bearers-heading">
          <div className="mb-8 border-b border-primary/25 pb-5">
            <h2
              id="office-bearers-heading"
              className="text-center text-2xl font-extrabold uppercase tracking-[0.12em] text-primary sm:text-3xl"
            >
              Computer Science Association - Office Bearers
            </h2>
          </div>
          <div data-reveal-stagger className="grid gap-5 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5">
            {officeBearers.map((member) => (
              <TeamMemberCard key={member.name} member={member} />
            ))}
          </div>
        </section>

        <section data-reveal className="mt-20" aria-labelledby="student-coordinators-heading">
          <div className="mb-8 border-b border-primary/25 pb-5">
            <h2
              id="student-coordinators-heading"
              className="text-center text-2xl font-extrabold uppercase tracking-[0.12em] text-primary sm:text-3xl"
            >
              Student Coordinators
            </h2>
          </div>
          <div data-reveal-stagger className="mx-auto grid max-w-6xl gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {studentCoordinators.map((member) => (
              <TeamMemberCard key={member.name} member={member} />
            ))}
          </div>
        </section>

        <section data-reveal className="mt-24 pb-16" aria-labelledby="venue-heading">
          <div className="mb-8">
            <p className="text-sm font-bold uppercase tracking-[0.22em] text-primary">
              Find us
            </p>
            <h2
              id="venue-heading"
              className="mt-3 text-3xl font-extrabold uppercase tracking-tight text-white sm:text-4xl"
            >
              Event Venue
            </h2>
            <p className="mt-3 leading-7 text-muted-foreground">
              Erode Arts and Science College (Autonomous), Erode - 638009
            </p>
          </div>

          <div className="relative overflow-hidden rounded-2xl border border-primary/50 bg-card shadow-[0_0_35px_rgba(147,51,234,0.12)]">
            <iframe
              title="Map to Erode Arts and Science College"
              src="https://maps.google.com/maps?q=11.3014452%2C77.6982886&z=16&output=embed"
              className="pointer-events-none block h-72 w-full sm:h-96"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
            <a
              href="https://maps.app.goo.gl/w93EpD8dMn5RUcQMA"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open Erode Arts and Science College in Google Maps"
              className="group absolute inset-0 z-10 flex items-end justify-end p-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-primary"
            >
              <span className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground shadow-lg transition group-hover:bg-primary/90">
                <MapPin className="h-4 w-4" aria-hidden="true" />
                Open in Google Maps
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </span>
            </a>
          </div>
        </section>

        <section data-reveal className="relative z-10 pb-16 text-center" aria-labelledby="final-registration-heading">
          <div className="registration-panel rounded-3xl border border-primary/30 bg-card/80 px-6 py-10 shadow-[0_0_40px_rgba(147,51,234,0.12)] sm:px-10 sm:py-12">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-primary sm:text-sm">
              Ready to take part?
            </p>
            <h2
              id="final-registration-heading"
              className="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-4xl"
            >
              Register for <span className="text-gradient">MIRROR 2K27</span>
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-muted-foreground sm:text-base">
              Reserve your place, choose your events, and complete your registration online.
            </p>
            <a
              href="/register"
              className="mt-7 inline-flex items-center justify-center gap-2 rounded-full bg-primary px-8 py-3.5 font-semibold text-primary-foreground transition hover:bg-primary/90"
            >
              Registration
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}

type Countdown = {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
};

function getCountdown(): Countdown {
  const eventTime = new Date('2027-01-06T00:00:00+05:30').getTime();
  const remaining = Math.max(0, eventTime - Date.now());

  return {
    days: Math.floor(remaining / 86_400_000),
    hours: Math.floor((remaining / 3_600_000) % 24),
    minutes: Math.floor((remaining / 60_000) % 60),
    seconds: Math.floor((remaining / 1_000) % 60),
  };
}

function EventCountdown() {
  const [countdown, setCountdown] = useState<Countdown>({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });

  useEffect(() => {
    const updateCountdown = () => setCountdown(getCountdown());
    updateCountdown();
    const timer = window.setInterval(updateCountdown, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const units = [
    { label: 'Days', value: countdown.days },
    { label: 'Hours', value: countdown.hours },
    { label: 'Minutes', value: countdown.minutes },
    { label: 'Seconds', value: countdown.seconds },
  ];

  return (
    <div className="event-countdown mx-auto mt-5 flex max-w-xl justify-center gap-2 sm:mt-6 sm:gap-3" aria-label="Countdown to MIRROR 2K27">
      {units.map((unit) => (
        <div className="countdown-unit relative flex min-w-0 flex-1 flex-col items-center justify-center overflow-hidden" key={unit.label}>
          <span className="countdown-scan" aria-hidden="true" />
          <span className="countdown-value tabular-nums" key={unit.value}>
            {String(unit.value).padStart(2, '0')}
          </span>
          <span className="countdown-label">{unit.label}</span>
        </div>
      ))}
    </div>
  );
}

function useRevealOnView<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    if (typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.18 },
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return { ref, isVisible };
}

function TeamMemberCard({
  member,
}: {
  member: {
    initials: string;
    name: string;
    role: string;
    subtitle?: string;
    photo?: string;
    photoPosition?: string;
  };
}) {
  return (
    <article
      className="pointer-glow lux-card group relative overflow-hidden rounded-2xl border border-primary/30 bg-card/80 px-4 py-7 text-center transition duration-300 hover:-translate-y-1 hover:border-primary hover:shadow-[0_0_30px_rgba(147,51,234,0.16)]"
      onPointerMove={updateCardGlow}
      onPointerLeave={clearCardGlow}
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary to-transparent" />
      <div className="team-photo mx-auto aspect-square w-36 max-w-full overflow-hidden rounded-xl border-2 border-primary bg-primary/10 shadow-[0_0_25px_rgba(147,51,234,0.2)] transition duration-300 group-hover:scale-105 group-hover:shadow-[0_0_35px_rgba(147,51,234,0.35)]">
        {member.photo ? (
          <img
            src={member.photo}
            alt={member.name}
            className="h-full w-full object-cover"
            style={{ objectPosition: member.photoPosition ?? '50% 35%' }}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-3xl font-semibold text-primary">
            <span aria-label={`Photo placeholder for ${member.name}`}>{member.initials}</span>
          </div>
        )}
      </div>
      <h3 className="mt-5 text-base font-semibold text-white">{member.name}</h3>
      {member.subtitle && (
        <p className="mt-1 text-sm font-medium text-muted-foreground">
          {member.subtitle}
        </p>
      )}
      <p className="mt-2 text-xs font-bold uppercase tracking-[0.16em] text-primary">
        {member.role}
      </p>
    </article>
  );
}

function RuleCard({
  icon: Icon,
  iconTheme,
  number,
  title,
  description,
}: {
  icon: typeof Zap;
  iconTheme: string;
  number: string;
  title: string;
  description: string;
}) {
  return (
    <article
      className="pointer-glow rule-card group relative overflow-hidden rounded-2xl border border-border bg-card/80 p-5 transition duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-[0_12px_40px_rgba(147,51,234,0.12)]"
      onPointerMove={updateCardGlow}
      onPointerLeave={clearCardGlow}
    >
      <div className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-primary/5 blur-2xl transition group-hover:bg-primary/10" />
      <div className="flex items-center justify-between">
        <div className={`relative flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br ${iconTheme} ring-1 shadow-lg transition duration-300 group-hover:scale-110 group-hover:rotate-3`}>
          <div className="absolute inset-1 rounded-xl border border-white/10" />
          <Icon className="relative h-7 w-7 text-primary drop-shadow-[0_0_8px_currentColor]" strokeWidth={2.2} aria-hidden="true" />
        </div>
        <p className="rounded-full border border-border/80 bg-background/50 px-3 py-1 text-xs font-bold tracking-widest text-muted-foreground">{number}</p>
      </div>
      <h3 className="mt-5 text-lg font-semibold text-white transition-colors group-hover:text-primary">{title}</h3>
      <p className="mt-2 text-sm leading-7 text-muted-foreground">{description}</p>
    </article>
  );
}

function FeatureCard({ icon: Icon, title, description }: { icon: typeof Zap; title: string; description: string }) {
  return (
    <div className="feature-card rounded-3xl border border-border bg-card/80 p-6 transition hover:border-primary/40 hover:shadow-[0_0_35px_rgba(147,51,234,0.12)]">
      <div className="feature-icon mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/30">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="text-xl font-semibold text-white">{title}</h3>
      <p className="mt-3 text-sm leading-7 text-muted-foreground">{description}</p>
    </div>
  );
}
