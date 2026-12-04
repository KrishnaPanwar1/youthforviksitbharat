import { PageTransition } from '../components/layout/PageTransition';
import { Button } from '../components/ui/Button';
import { PhotoGallery } from '../components/ui/Gallery';
import { PatternBackdrop } from '../components/ui/PatternBackdrop';
import { Reveal, RevealGroup, RevealItem } from '../components/ui/Reveal';
import { SectionHeading } from '../components/ui/SectionHeading';
import aboutData from '../data/about.json';
import galleryData from '../data/gallery.json';
import { usePageMeta } from '../hooks/usePageMeta';

export default function About() {
  const { header, whoWeAre, vision, mission, objectives, approach } = aboutData;
  const { organizationGallery } = galleryData;

  usePageMeta({
    title: 'About Us',
    description: header.subtitle,
    path: '/about',
  });

  return (
    <PageTransition>
      {/* Editorial Header in Midnight Navy ("Old Blue") */}
      <section className="relative overflow-hidden border-b border-navy/15 bg-navy py-14 md:py-20 text-white">
        <PatternBackdrop className="text-white" opacityClass="opacity-[0.055]" />
        <div className="container-site relative z-10">
          <SectionHeading
            as="h1"
            eyebrow={header.kicker}
            title={header.title}
            subtitle={header.subtitle}
            dark
          />
        </div>
      </section>

      {/* Who We Are */}
      <section className="section-pad border-b border-border bg-cream">
        <div className="container-site">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14">
            <Reveal className="lg:col-span-6">
              <SectionHeading
                eyebrow={whoWeAre.kicker}
                title={whoWeAre.title}
              />
              <div className="mt-5 space-y-4 text-base md:text-lg leading-relaxed text-charcoal/90">
                {whoWeAre.paragraphs.map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </div>
            </Reveal>

            {whoWeAre.image && (
              <Reveal delay={0.08} className="lg:col-span-6">
                <div className="overflow-hidden rounded-lg border border-border bg-ivory p-2.5 shadow-card">
                  <img
                    src={whoWeAre.image}
                    alt={whoWeAre.title}
                    loading="lazy"
                    decoding="async"
                    className="aspect-[3/2] w-full rounded object-cover"
                  />
                </div>
              </Reveal>
            )}
          </div>
        </div>
      </section>

      {/* Vision & Mission */}
      <section className="section-pad border-b border-border bg-ivory">
        <div className="container-site">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            <Reveal>
              <div className="h-full rounded-lg border border-border bg-cream p-7 md:p-9">
                <div className="border-l-2 border-saffron pl-5">
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-muted">
                    {vision.kicker}
                  </p>
                  <h2 className="mt-2 font-display text-lg font-semibold text-charcoal">
                    {vision.title}
                  </h2>
                  <p className="mt-4 font-display text-xl md:text-2xl font-bold leading-snug text-navy">
                    {vision.statement}
                  </p>
                </div>
              </div>
            </Reveal>

            <Reveal delay={0.08}>
              <div className="h-full rounded-lg border border-border bg-cream p-7 md:p-9">
                <div className="border-l-2 border-green pl-5">
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-muted">
                    {mission.kicker}
                  </p>
                  <h2 className="mt-2 font-display text-lg font-semibold text-charcoal">
                    {mission.title}
                  </h2>
                  <p className="mt-4 font-display text-xl md:text-2xl font-bold leading-snug text-navy">
                    {mission.statement}
                  </p>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Our Objectives */}
      <section className="section-pad border-b border-border bg-cream">
        <div className="container-site">
          <Reveal>
            <SectionHeading
              eyebrow={objectives.kicker}
              title={objectives.title}
            />
          </Reveal>

          <RevealGroup className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {objectives.items.map((obj) => (
              <RevealItem key={obj.number} className="h-full">
                <div className="flex h-full flex-col justify-between rounded-lg border border-border bg-ivory p-6 shadow-subtle">
                  <div>
                    <span className="font-display text-xs font-bold tracking-[0.18em] text-saffron">
                      {obj.number}
                    </span>
                    <p className="mt-3 text-sm md:text-base font-medium leading-relaxed text-navy">
                      {obj.text}
                    </p>
                  </div>
                </div>
              </RevealItem>
            ))}
          </RevealGroup>
        </div>
      </section>

      {/* Our Approach to Youth Engagement */}
      <section className="section-pad border-b border-border bg-ivory">
        <div className="container-site">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
            <Reveal className="lg:col-span-5">
              <SectionHeading
                eyebrow={approach.kicker}
                title={approach.title}
              />
              <div className="mt-7 flex flex-wrap gap-3">
                <Button to="/initiatives" variant="primary" withArrow>
                  Explore Initiatives
                </Button>
                <Button to="/events" variant="outline">
                  Bhartiya Rashtriya Yuva Sansad
                </Button>
              </div>
            </Reveal>

            <RevealGroup className="lg:col-span-7 grid grid-cols-1 gap-5 sm:grid-cols-2">
              {approach.pillars.map((pillar) => (
                <RevealItem key={pillar.title} className="h-full">
                  <div className="h-full rounded-lg border border-border bg-cream p-6">
                    <h3 className="font-display text-base font-bold text-navy">
                      {pillar.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-charcoal/85">
                      {pillar.description}
                    </p>
                  </div>
                </RevealItem>
              ))}
            </RevealGroup>
          </div>
        </div>
      </section>

      {/* Organization Gallery */}
      {organizationGallery.items.length > 0 && (
        <section className="section-pad bg-cream">
          <div className="container-site">
            <Reveal>
              <SectionHeading
                eyebrow={organizationGallery.kicker}
                title={organizationGallery.heading}
                subtitle={organizationGallery.description}
              />
            </Reveal>
            <div className="mt-10">
              <PhotoGallery items={organizationGallery.items} columns={3} />
            </div>
          </div>
        </section>
      )}
    </PageTransition>
  );
}
