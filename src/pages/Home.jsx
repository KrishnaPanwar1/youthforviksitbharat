import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, MapPin } from 'lucide-react';
import { PageTransition } from '../components/layout/PageTransition';
import { Button } from '../components/ui/Button';
import { PhotoGallery } from '../components/ui/Gallery';
import { Logo } from '../components/ui/Logo';
import { PatternBackdrop } from '../components/ui/PatternBackdrop';
import { Reveal, RevealGroup, RevealItem } from '../components/ui/Reveal';
import { SectionHeading } from '../components/ui/SectionHeading';
import { StatusBadge } from '../components/ui/StatusBadge';
import { FocusCard } from '../components/cards/FocusCard';
import { EventVotingSection } from '../components/features/EventVotingSection';
import { useSiteData } from '../context/SiteDataContext';
import { usePageMeta } from '../hooks/usePageMeta';

export default function Home() {
  const { data } = useSiteData();
  const { site, home, about, initiatives, events, gallery, voting } = data;
  const { hero, initiativesSection, featuredEventSection, ctaBand } = home;
  const { vision, mission, objectives } = about;
  const { officialEvent } = events;
  const { organizationGallery } = gallery;

  usePageMeta({
    title: 'Home',
    description: hero.subtitle,
    path: '/',
  });

  return (
    <PageTransition>
      {/* 1. Clean Editorial Hero on Cream + Ribbon Theme (no curve graphics or Youth Parliament photo) */}
      <section className="theme-backdrop relative overflow-hidden border-b border-border pt-14 pb-28 md:pt-20 md:pb-36 lg:pt-24 lg:pb-40">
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
                <span className="text-navy">{hero.headingLine2}</span>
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
            </div>

            {/* Right Institutional Identity & Official Event Briefing Card */}
            <div className="lg:col-span-5">
              <div className="rounded-lg border border-border bg-ivory/95 p-6 md:p-7 shadow-card">
                <div className="flex items-center gap-4 border-b border-border pb-5">
                  <Logo variant="light-bg" sizeClass="h-14 md:h-16" />
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-muted">
                      National Youth Initiative
                    </p>
                    <p className="mt-0.5 font-display text-lg font-extrabold text-navy">
                      {site.name}
                    </p>
                  </div>
                </div>

                <div className="pt-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-[0.15em] text-slate-muted">
                      Flagship Session
                    </span>
                    <StatusBadge label={officialEvent.statusBadge} />
                  </div>

                  <h2 className="mt-3 font-display text-lg font-bold text-navy leading-snug">
                    {officialEvent.fullName}
                  </h2>

                  <div className="mt-3 space-y-1.5 text-xs font-medium text-charcoal">
                    <p className="flex items-center gap-2">
                      <Calendar
                        className="h-3.5 w-3.5 shrink-0 text-saffron"
                        aria-hidden="true"
                      />
                      <span>{officialEvent.dates}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <MapPin
                        className="h-3.5 w-3.5 shrink-0 text-green"
                        aria-hidden="true"
                      />
                      <span>{officialEvent.venueFull}</span>
                    </p>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                    <Link
                      to="/events"
                      className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-navy hover:text-saffron transition-colors"
                    >
                      <span>View Event Details</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                    <Link
                      to="/voting"
                      className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-green hover:underline underline-offset-4"
                    >
                      <span>Event Voting</span>
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. About the Organization + Vision & Mission */}
      <section className="section-pad border-b border-border bg-ivory">
        <div className="container-site">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14">
            <Reveal className="lg:col-span-6">
              <SectionHeading
                eyebrow={home.about.kicker}
                title={home.about.heading}
              />
              <p className="mt-5 text-base md:text-lg leading-relaxed text-charcoal/90">
                {home.about.description}
              </p>
              <div className="mt-8">
                <Button to={home.about.ctaTo} variant="primary" withArrow>
                  {home.about.ctaLabel}
                </Button>
              </div>
            </Reveal>

            {home.about.image && (
              <Reveal delay={0.08} className="lg:col-span-6">
                <div className="overflow-hidden rounded-lg border border-border bg-cream p-2.5 shadow-card">
                  <img
                    src={home.about.image}
                    alt={home.about.imageAlt || home.about.heading}
                    loading="lazy"
                    decoding="async"
                    className="aspect-[3/2] w-full rounded object-cover"
                  />
                </div>
              </Reveal>
            )}
          </div>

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

      {/* 3. Our Initiatives */}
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
            {initiatives.sections.map((item, idx) => (
              <RevealItem key={item.id} className="h-full">
                <FocusCard item={item} index={idx} />
              </RevealItem>
            ))}
          </RevealGroup>
        </div>
      </section>

      {/* 4. Flagship Official Event in Midnight Navy */}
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

      {/* 5. Event Voting Portal */}
      {voting.showOnHome !== false && (
        <section className="theme-backdrop section-pad border-b border-border pb-28 md:pb-36">
          <div className="container-site">
            <Reveal>
              <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                <SectionHeading
                  eyebrow="Participation"
                  title="Event Voting Portal"
                  subtitle={
                    voting.votingEnabled !== false
                      ? 'Cast your vote for speakers, candidates, or session priorities.'
                      : 'Check voting status and official results when published.'
                  }
                />
                <Button to="/voting" variant="outline" size="sm" withArrow>
                  Open Voting Portal
                </Button>
              </div>
            </Reveal>

            <div className="mt-10">
              <EventVotingSection />
            </div>
          </div>
        </section>
      )}

      {/* 6. Our Objectives Overview */}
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

      {/* 7. Organization Gallery */}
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

      {/* 8. Call to Action Band */}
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
