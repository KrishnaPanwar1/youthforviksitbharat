import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { RotateCw } from 'lucide-react';
import { PageTransition } from '../components/layout/PageTransition';
import { Button } from '../components/ui/Button';
import { PhotoGallery } from '../components/ui/Gallery';
import { PatternBackdrop } from '../components/ui/PatternBackdrop';
import { Reveal, RevealGroup, RevealItem } from '../components/ui/Reveal';
import { SectionHeading } from '../components/ui/SectionHeading';
import { FocusCard } from '../components/cards/FocusCard';
import { EventVotingSection } from '../components/features/EventVotingSection';
import { useSiteData } from '../context/SiteDataContext';
import { usePageMeta } from '../hooks/usePageMeta';

export default function Home() {
  const { data } = useSiteData();
  const { home, about, initiatives, gallery, voting } = data;
  const { hero, initiativesSection, ctaBand, announcement } = home;
  const { vision, mission, objectives } = about;
  const { organizationGallery } = gallery;
  const [activeNewsIndex, setActiveNewsIndex] = useState(0);
  const newsItems = (Array.isArray(announcement?.news) ? announcement.news : [])
    .filter((item) => typeof item === 'string')
    .map((item) => item.trim())
    .filter(Boolean);
  const hasOpenPoll = (voting.polls || []).some((poll) => poll.status === 'open');
  const votingIsLive = voting.votingEnabled !== false && hasOpenPoll;
  const activeNews = newsItems.length
    ? newsItems[activeNewsIndex % newsItems.length]
    : 'Follow us for the latest updates.';

  useEffect(() => {
    if (
      newsItems.length < 2 ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return undefined;
    }

    const timer = window.setInterval(() => {
      setActiveNewsIndex((current) => (current + 1) % newsItems.length);
    }, 6000);

    return () => window.clearInterval(timer);
  }, [newsItems.length]);

  usePageMeta({
    title: 'Home',
    description: hero.subtitle,
    path: '/',
  });

  return (
    <PageTransition>
      {announcement?.enabled !== false && (
        <div className="border-b border-border bg-ivory">
          <div className="container-site flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-navy">
              <RotateCw
                className="h-4 w-4 text-saffron motion-safe:animate-spin"
                aria-hidden="true"
              />
              <span>Latest Updates</span>
            </div>
            <span
              className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wide ${
                votingIsLive
                  ? 'bg-green/10 text-green'
                  : 'bg-slate-muted/10 text-slate-muted'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  votingIsLive
                    ? 'bg-green motion-safe:animate-pulse'
                    : 'bg-slate-muted'
                }`}
                aria-hidden="true"
              />
              {votingIsLive ? 'Voting is live' : 'Voting is not live'}
            </span>
            <p className="min-w-0 flex-1 text-sm font-medium text-charcoal">
              {activeNews}
            </p>
            <Link
              to="/voting"
              className="text-xs font-bold text-navy underline underline-offset-4 hover:text-saffron"
            >
              Voting details
            </Link>
          </div>
        </div>
      )}

      {/* 1. Homepage Hero */}
      <section className="relative isolate overflow-hidden border-b border-border bg-cream">
        <img
          src={hero.visual?.src || '/images/bsyfvb.jpg'}
          alt={hero.visual?.alt || ''}
          className="absolute inset-0 -z-20 h-full w-full object-cover object-[75%_center] lg:object-[80%_center]"
          fetchPriority="high"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-cream via-cream/70 to-transparent" />
        <div className="container-site relative z-10">
          <div className="flex min-h-[430px] items-center py-14 md:min-h-[500px] md:py-20">
            <div className="max-w-2xl">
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

      {/* 4. Event Voting Portal */}
      {voting.showOnHome !== false && (
        <section className="voting-backdrop section-pad border-b border-border pb-28 md:pb-36">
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

      {/* 7. Call to Action Band */}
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
