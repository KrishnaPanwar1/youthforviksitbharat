import { useMemo } from 'react';
import { PageTransition } from '../components/layout/PageTransition';
import { Button } from '../components/ui/Button';
import { PatternBackdrop } from '../components/ui/PatternBackdrop';
import { Reveal, RevealGroup, RevealItem } from '../components/ui/Reveal';
import { SectionHeading } from '../components/ui/SectionHeading';
import { InitiativeCard } from '../components/cards/InitiativeCard';
import initiativesData from '../data/initiatives.json';
import { usePageMeta } from '../hooks/usePageMeta';
import { useScrollSpy } from '../hooks/useScrollSpy';
import { cn } from '../lib/cn';

export default function Initiatives() {
  const { page, sections } = initiativesData;

  usePageMeta({
    title: 'Initiatives',
    description: page.subtitle,
    path: '/initiatives',
  });

  const sectionIds = useMemo(() => sections.map((s) => s.id), [sections]);
  const activeId = useScrollSpy(sectionIds, 175);

  const handleJump = (e, id) => {
    e.preventDefault();
    const target = document.getElementById(id);
    if (target) {
      const y = target.getBoundingClientRect().top + window.scrollY - 125;
      window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
      window.history.replaceState(null, '', `#${id}`);
    }
  };

  return (
    <PageTransition>
      {/* Page Header in Midnight Navy */}
      <section className="relative overflow-hidden border-b border-navy/15 bg-navy py-14 md:py-20 text-white">
        <PatternBackdrop className="text-white" opacityClass="opacity-[0.055]" />
        <div className="container-site relative z-10">
          <SectionHeading
            as="h1"
            eyebrow={page.kicker}
            title={page.title}
            subtitle={page.subtitle}
            dark
          />
        </div>
      </section>

      {/* Sticky Section Anchor Bar */}
      <div className="sticky top-[61px] md:top-[65px] z-30 border-b border-border bg-ivory">
        <div className="container-site">
          <nav
            aria-label="Initiatives sections"
            className="no-scrollbar flex items-center gap-2 overflow-x-auto py-3 md:gap-4"
          >
            {sections.map((sec) => {
              const isActive = activeId === sec.id;
              return (
                <a
                  key={sec.id}
                  href={`#${sec.id}`}
                  onClick={(e) => handleJump(e, sec.id)}
                  aria-current={isActive ? 'location' : undefined}
                  className={cn(
                    'shrink-0 rounded-md px-3.5 py-1.5 text-xs md:text-sm font-medium transition-colors duration-150',
                    isActive
                      ? 'bg-navy text-white font-semibold'
                      : 'border border-border bg-cream text-charcoal hover:border-navy/40 hover:text-navy'
                  )}
                >
                  {sec.title}
                </a>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Four Initiative Sections */}
      {sections.map((section, idx) => {
        const isCream = idx % 2 === 0;

        return (
          <section
            key={section.id}
            id={section.id}
            className={cn(
              'section-pad border-b border-border scroll-mt-32',
              isCream ? 'bg-cream' : 'bg-ivory'
            )}
          >
            <div className="container-site">
              <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-14">
                <Reveal className="lg:col-span-5">
                  <SectionHeading
                    eyebrow={section.kicker}
                    title={section.title}
                    subtitle={section.intro}
                  />
                  {section.image && (
                    <div className="mt-6 overflow-hidden rounded-lg border border-border bg-ivory p-2 shadow-card">
                      <img
                        src={section.image}
                        alt={section.title}
                        loading="lazy"
                        decoding="async"
                        className="aspect-[3/2] w-full rounded object-cover"
                      />
                    </div>
                  )}
                </Reveal>

                <RevealGroup className="lg:col-span-7 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {section.points.map((point) => (
                    <RevealItem key={point.title} className="h-full">
                      <InitiativeCard item={point} />
                    </RevealItem>
                  ))}
                </RevealGroup>
              </div>
            </div>
          </section>
        );
      })}

      {/* Midnight Navy Institutional CTA Band */}
      <section className="relative overflow-hidden bg-navy py-16 text-white">
        <PatternBackdrop className="text-white" opacityClass="opacity-[0.055]" />
        <div className="container-site relative z-10">
          <Reveal>
            <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
              <div className="max-w-2xl">
                <h2 className="font-display text-2xl md:text-3xl font-bold text-white">
                  {page.ctaHeading}
                </h2>
                <p className="mt-3 text-sm md:text-base leading-relaxed text-white/80">
                  {page.ctaCopy}
                </p>
              </div>
              <div className="shrink-0">
                <Button to={page.ctaTo} variant="accent" size="lg" withArrow>
                  {page.ctaLabel}
                </Button>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </PageTransition>
  );
}
