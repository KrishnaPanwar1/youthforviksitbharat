import { motion, useReducedMotion } from 'framer-motion';
import { Calendar, MapPin } from 'lucide-react';
import { PageTransition } from '../components/layout/PageTransition';
import { Button } from '../components/ui/Button';
import { CivicGraphic } from '../components/ui/CivicGraphic';
import { PhotoGallery } from '../components/ui/Gallery';
import { PatternBackdrop } from '../components/ui/PatternBackdrop';
import { Reveal, RevealGroup, RevealItem } from '../components/ui/Reveal';
import { SectionHeading } from '../components/ui/SectionHeading';
import { StatusBadge } from '../components/ui/StatusBadge';
import { FocusCard } from '../components/cards/FocusCard';
import homeData from '../data/home.json';
import aboutData from '../data/about.json';
import initiativesData from '../data/initiatives.json';
import eventsData from '../data/events.json';
import galleryData from '../data/gallery.json';
import { SITE_CONFIG } from '../config/site';
import { EASE_PREMIUM } from '../lib/motion';
import { usePageMeta } from '../hooks/usePageMeta';

export default function Home() {
  const { hero, about, initiativesSection, featuredEventSection, ctaBand } =
    homeData;
  const { vision, mission, objectives } = aboutData;
  const { officialEvent } = eventsData;
  const { organizationGallery } = galleryData;
  const prefersReduced = useReducedMotion();

  usePageMeta({
    title: 'Home',
    description: hero.subtitle,
    path: '/',
  });

  return (
    <PageTransition>
      {/* 1. Editorial Hero on Light Cream + Midnight Navy Frame & Subtle Graphics */}
      <section className="relative overflow-hidden border-b border-border bg-cream py-14 md:py-20 lg:py-24">
        <PatternBackdrop
          className="text-navy"
          opacityClass="opacity-[0.045]"
          animate
        />

        <div className="container-site relative z-10">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left Editorial Typography */}
            <div className="lg:col-span-7">
              <div className="mb-5 inline-flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.18em] text-navy">
                <span
                  className="inline-block h-[2px] w-7 bg-saffron"
                  aria-hidden="true"
                />
                <span>{hero.kicker}</span>
              </div>

              <h1 className="font-display font-extrabold tracking-tight text-navy">
                {hero.headingLine1}
                <br />
                <span className="relative inline-block">
                  <span>{hero.headingLine2}</span>
                  <svg
                    viewBox="0 0 360 14"
                    fill="none"
                    preserveAspectRatio="none"
                    className="pointer-events-none absolute -bottom-1.5 left-0 h-2.5 w-full"
                    aria-hidden="true"
                  >
                    <motion.path
                      d="M3 10 C 95 4, 245 3, 357 8"
                      stroke="#E99A35"
                      strokeWidth="4"
                      strokeLinecap="round"
                      initial={
                        prefersReduced ? { pathLength: 1 } : { pathLength: 0 }
                      }
                      animate={{ pathLength: 1 }}
                      transition={{
                        duration: 0.75,
                        delay: 0.25,
                        ease: EASE_PREMIUM,
                      }}
                    />
                  </svg>
                </span>
              </h1>

              <p className="mt-6 max-w-xl text-base sm:text-lg leading-relaxed text-charcoal/90">
                {hero.subtitle}
              </p>

              <div className="mt-9 flex flex-wrap items-center gap-3.5">
                <Button
                  to={hero.primaryCta.to}
                  variant="primary"
                  size="lg"
                  withArrow
                >
                  {hero.primaryCta.label}
                </Button>
                <Button
                  to={hero.secondaryCta.to}
                  variant="outline"
                  size="lg"
                >
                  {hero.secondaryCta.label}
                </Button>
              </div>

              {/* Subtle architectural parliamentary arc graphic */}
              <div className="mt-10 max-w-xs opacity-90">
                <CivicGraphic className="w-full h-auto" />
              </div>
            </div>

            {/* Right Showcase Panel in Midnight Navy ("Old Blue") */}
            {hero.visual?.src && (
              <div className="lg:col-span-5">
                <div className="overflow-hidden rounded-lg border border-navy/15 bg-navy p-3.5 text-white shadow-card">
                  <div className="overflow-hidden rounded bg-ivory">
                    <img
                      src={hero.visual.src}
                      alt={hero.visual.alt}
                      loading="eager"
                      decoding="async"
                      fetchPriority="high"
                      className="aspect-[3/2] w-full object-cover"
                    />
                  </div>
                  <div className="mt-3.5 flex items-center justify-between gap-3 px-1 pb-0.5">
                    <div>
                      <p className="font-display text-sm font-bold text-white">
                        {hero.visual.caption}
                      </p>
                      <p className="text-xs text-white/75">
                        {SITE_CONFIG.name}
                      </p>
                    </div>
                    <span className="h-2 w-2 shrink-0 rounded-full bg-saffron" aria-hidden="true" />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 2. About the Organization + Vision & Mission Snapshot */}
      <section className="section-pad border-b border-border bg-ivory">
        <div className="container-site">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14">
            <Reveal className="lg:col-span-6">
              <SectionHeading
                eyebrow={about.kicker}
                title={about.heading}
              />
              <p className="mt-5 text-base md:text-lg leading-relaxed text-charcoal/90">
                {about.description}
              </p>
              <div className="mt-8">
                <Button to={about.ctaTo} variant="primary" withArrow>
                  {about.ctaLabel}
                </Button>
              </div>
            </Reveal>

            {about.image && (
              <Reveal delay={0.08} className="lg:col-span-6">
                <div className="overflow-hidden rounded-lg border border-border bg-cream p-2.5 shadow-card">
                  <img
                    src={about.image}
                    alt={about.imageAlt || about.heading}
                    loading="lazy"
                    decoding="async"
                    className="aspect-[3/2] w-full rounded object-cover"
                  />
                </div>
              </Reveal>
            )}
          </div>

          {/* Vision & Mission Editorial Strip */}
          <div className="mt-14 grid grid-cols-1 gap-6 border-t border-border pt-10 md:grid-cols-2">
            <Reveal>
              <div className="h-full rounded-lg border border-border bg-cream p-6 md:p-7">
                <div className="border-l-2 border-saffron pl-4">
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-muted">
                    {vision.kicker}
                  </p>
                  <p className="mt-2.5 font-display text-lg font-bold leading-snug text-navy">
                    {vision.statement}
                  </p>
                </div>
              </div>
            </Reveal>

            <Reveal delay={0.06}>
              <div className="h-full rounded-lg border border-border bg-cream p-6 md:p-7">
                <div className="border-l-2 border-green pl-4">
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-muted">
                    {mission.kicker}
                  </p>
                  <p className="mt-2.5 font-display text-lg font-bold leading-snug text-navy">
                    {mission.statement}
                  </p>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 3. Our Initiatives (4 Minimal Blocks) */}
      <section className="section-pad border-b border-border bg-cream">
        <div className="container-site">
          <Reveal>
            <SectionHeading
              eyebrow={initiativesSection.kicker}
              title={initiativesSection.heading}
              subtitle={initiativesSection.subtitle}
            />
          </Reveal>

          <RevealGroup className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {initiativesData.sections.map((item, idx) => (
              <RevealItem key={item.id} className="h-full">
                <FocusCard item={item} index={idx} />
              </RevealItem>
            ))}
          </RevealGroup>
        </div>
      </section>

      {/* 4. Flagship Official Event in Midnight Navy ("Old Blue") + Lattice Graphics */}
      <section className="relative overflow-hidden bg-navy py-16 md:py-24 text-white">
        <PatternBackdrop className="text-white" opacityClass="opacity-[0.055]" />

        <div className="container-site relative z-10">
          <Reveal>
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
              <div className="lg:col-span-7">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-saffron">
                    {featuredEventSection.kicker}
                  </span>
                  <StatusBadge
                    label={officialEvent.statusBadge}
                    variant="dark"
                  />
                </div>

                <h2 className="mt-4 font-display text-2xl sm:text-3xl md:text-4xl font-bold text-white">
                  {officialEvent.fullName}
                </h2>

                <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-sm md:text-base font-medium text-white/90">
                  <span className="inline-flex items-center gap-2">
                    <Calendar
                      className="h-4 w-4 text-saffron"
                      aria-hidden="true"
                    />
                    <span>{officialEvent.dates}</span>
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <MapPin
                      className="h-4 w-4 text-saffron"
                      aria-hidden="true"
                    />
                    <span>{officialEvent.venueFull}</span>
                  </span>
                </div>

                <p className="mt-5 max-w-2xl text-sm md:text-base leading-relaxed text-white/80">
                  {officialEvent.aboutParagraphs[0]}
                </p>

                <dl className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {officialEvent.informationRows.map((row) => (
                    <div
                      key={row.label}
                      className="rounded-md border border-white/15 bg-white/5 px-4 py-3"
                    >
                      <dt className="text-[10px] font-bold uppercase tracking-[0.16em] text-saffron">
                        {row.label}
                      </dt>
                      <dd className="mt-1 text-sm font-semibold text-white">
                        {row.value}
                      </dd>
                    </div>
                  ))}
                </dl>

                <div className="mt-8">
                  <Button
                    to={featuredEventSection.ctaTo}
                    variant="accent"
                    size="lg"
                    withArrow
                  >
                    {featuredEventSection.ctaLabel}
                  </Button>
                </div>
              </div>

              {/* Official Event Poster in Clean Ivory Frame */}
              <div className="lg:col-span-5">
                <div className="overflow-hidden rounded-lg border border-white/20 bg-ivory p-3 shadow-2xl">
                  <img
                    src={officialEvent.poster.src}
                    alt={officialEvent.poster.alt}
                    loading="lazy"
                    decoding="async"
                    className="mx-auto max-h-[470px] w-auto object-contain"
                  />
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 5. Our Objectives Overview */}
      <section className="section-pad border-b border-border bg-ivory">
        <div className="container-site">
          <Reveal>
            <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
              <SectionHeading
                eyebrow={objectives.kicker}
                title={objectives.title}
              />
              <Button to="/about" variant="outline" size="sm" withArrow>
                Read About Us
              </Button>
            </div>
          </Reveal>

          <RevealGroup className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {objectives.items.map((obj) => (
              <RevealItem key={obj.number} className="h-full">
                <div className="h-full rounded-lg border border-border bg-cream p-6">
                  <span className="font-display text-xs font-bold tracking-[0.18em] text-saffron">
                    {obj.number}
                  </span>
                  <p className="mt-3 text-sm md:text-[15px] font-medium leading-relaxed text-navy">
                    {obj.text}
                  </p>
                </div>
              </RevealItem>
            ))}
          </RevealGroup>
        </div>
      </section>

      {/* 6. Organization Gallery */}
      <section className="section-pad border-b border-border bg-cream">
        <div className="container-site">
          <Reveal>
            <SectionHeading
              eyebrow={organizationGallery.kicker}
              title={organizationGallery.heading}
              subtitle={organizationGallery.description}
            />
          </Reveal>

          <div className="mt-10">
            <PhotoGallery
              items={organizationGallery.items}
              emptyMessage={organizationGallery.emptyMessage}
              columns={3}
            />
          </div>
        </div>
      </section>

      {/* 7. Call to Action Band in Midnight Navy ("Old Blue") */}
      <section className="relative overflow-hidden bg-navy py-16 md:py-20 text-white">
        <PatternBackdrop className="text-white" opacityClass="opacity-[0.055]" />
        <div className="container-site relative z-10 text-center">
          <Reveal>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-saffron">
              {ctaBand.kicker}
            </p>
            <h2 className="mx-auto mt-3 max-w-2xl font-display font-bold text-white">
              {ctaBand.heading}
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-sm md:text-base leading-relaxed text-white/80">
              {ctaBand.copy}
            </p>
            <div className="mt-8 flex justify-center">
              <Button
                to={ctaBand.buttonTo}
                variant="accent"
                size="lg"
                withArrow
              >
                {ctaBand.buttonLabel}
              </Button>
            </div>
          </Reveal>
        </div>
      </section>
    </PageTransition>
  );
}
