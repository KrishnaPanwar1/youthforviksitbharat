import { Calendar, Check, MapPin } from 'lucide-react';
import { PageTransition } from '../components/layout/PageTransition';
import { PhotoGallery } from '../components/ui/Gallery';
import { PatternBackdrop } from '../components/ui/PatternBackdrop';
import { Reveal } from '../components/ui/Reveal';
import { SectionHeading } from '../components/ui/SectionHeading';
import { StatusBadge } from '../components/ui/StatusBadge';
import { EventVotingSection } from '../components/features/EventVotingSection';
import { useSiteData } from '../context/SiteDataContext';
import { usePageMeta } from '../hooks/usePageMeta';

export default function Events() {
  const { data } = useSiteData();
  const { officialEvent, additionalEvents = [] } = data.events;
  const { eventGallery } = data.gallery;

  usePageMeta({
    title: officialEvent.fullName,
    description: `${officialEvent.fullName} (${officialEvent.dates}) at ${officialEvent.venueFull}. Status: ${officialEvent.statusBadge}.`,
    path: '/events',
  });

  return (
    <PageTransition>
      {/* 1. Event Hero */}
      <section className="relative overflow-hidden border-b border-navy/15 bg-navy py-14 md:py-20 text-white">
        <PatternBackdrop className="text-white" opacityClass="opacity-[0.055]" />

        <div className="container-site relative z-10">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-7">
              <div className="mb-5 flex flex-wrap items-center gap-3">
                <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-saffron">
                  Official National Event
                </span>
                <StatusBadge label={officialEvent.statusBadge} variant="dark" />
              </div>

              <h1 className="font-display font-extrabold tracking-tight text-white">
                {officialEvent.shortName}
              </h1>

              <p className="mt-3 font-display text-lg sm:text-xl font-semibold text-white/90">
                {officialEvent.subtitle}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-white/15 pt-6 text-sm md:text-base font-medium text-white/90">
                <span className="inline-flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-saffron" aria-hidden="true" />
                  <span>{officialEvent.dates}</span>
                </span>
                <span className="inline-flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-saffron" aria-hidden="true" />
                  <span>{officialEvent.venueShort}</span>
                </span>
              </div>

              <div className="mt-7 rounded-md border border-white/20 bg-white/8 px-5 py-4 text-sm text-white/90">
                <span className="font-semibold text-saffron">
                  Participation Status:
                </span>{' '}
                {officialEvent.registrationStatus === 'CLOSED'
                  ? 'Registration for the Winter Session is closed.'
                  : officialEvent.statusBadge}
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-lg border border-white/20 bg-ivory p-3 shadow-2xl">
                <img
                  src={officialEvent.poster.src}
                  alt={officialEvent.poster.alt}
                  loading="eager"
                  decoding="async"
                  fetchPriority="high"
                  className="mx-auto max-h-[500px] w-auto object-contain"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. About the Event */}
      <section className="section-pad border-b border-border bg-cream">
        <div className="container-site">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
            <Reveal className="lg:col-span-7">
              <SectionHeading
                eyebrow="Overview"
                title={officialEvent.aboutHeading}
              />
              <div className="mt-6 space-y-5 text-base md:text-lg leading-relaxed text-charcoal/90">
                {officialEvent.aboutParagraphs.map((para, idx) => (
                  <p key={idx}>{para}</p>
                ))}
              </div>
            </Reveal>

            <Reveal delay={0.08} className="lg:col-span-5">
              <div className="rounded-lg border border-border bg-ivory p-6 md:p-8 shadow-subtle">
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-muted">
                  Key Focus Areas
                </p>
                <ul className="mt-5 space-y-3.5">
                  {officialEvent.focusPillars.map((pillar) => (
                    <li
                      key={pillar}
                      className="flex items-center gap-3 text-sm md:text-base font-medium text-navy"
                    >
                      <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-green/15 text-green">
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                      <span>{pillar}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 3. Event Information */}
      <section className="section-pad border-b border-border bg-ivory">
        <div className="container-site">
          <Reveal>
            <SectionHeading
              eyebrow="Official Record"
              title="Event Information"
            />

            <dl className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {officialEvent.informationRows.map((row) => {
                const isReg = row.label === 'Registration';
                return (
                  <div
                    key={row.label}
                    className="rounded-lg border border-border bg-cream p-5"
                  >
                    <dt className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-muted">
                      {row.label}
                    </dt>
                    <dd className="mt-2 font-display text-base font-bold text-navy">
                      {isReg ? (
                        <StatusBadge label={officialEvent.statusBadge} />
                      ) : (
                        row.value
                      )}
                    </dd>
                  </div>
                );
              })}
            </dl>
          </Reveal>
        </div>
      </section>

      {/* Optional Additional Events Added from Admin Dashboard */}
      {additionalEvents.length > 0 && (
        <section className="section-pad border-b border-border bg-cream">
          <div className="container-site">
            <SectionHeading
              eyebrow="Additional Listings"
              title="Other Scheduled Events"
            />
            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
              {additionalEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="rounded-lg border border-border bg-ivory p-6 shadow-subtle"
                >
                  <StatusBadge label={ev.statusBadge} />
                  <h3 className="mt-4 font-display text-xl font-bold text-navy">
                    {ev.fullName}
                  </h3>
                  <p className="mt-2 text-sm text-slate-muted">
                    {ev.dates} · {ev.venueFull}
                  </p>
                  {ev.description && (
                    <p className="mt-3 text-sm leading-relaxed text-charcoal/85">
                      {ev.description}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 4. Event Voting */}
      <section className="theme-backdrop section-pad border-b border-border pb-28 md:pb-36">
        <div className="container-site">
          <Reveal>
            <SectionHeading
              eyebrow="Event Voting"
              title="Live Voting & Parliamentary Polls"
              subtitle="Participate in active event voting managed by Youth for Viksit Bharat."
            />
          </Reveal>

          <div className="mt-10">
            <EventVotingSection />
          </div>
        </div>
      </section>

      {/* 5. Event Gallery */}
      <section className="section-pad bg-ivory">
        <div className="container-site">
          <Reveal>
            <SectionHeading
              eyebrow={eventGallery.kicker}
              title={eventGallery.heading}
              subtitle={eventGallery.description}
            />
          </Reveal>

          <div className="mt-10">
            <PhotoGallery items={eventGallery.items} columns={2} />
          </div>
        </div>
      </section>
    </PageTransition>
  );
}
