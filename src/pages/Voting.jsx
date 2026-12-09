import { ArrowUpRight, Camera } from 'lucide-react';
import { PageTransition } from '../components/layout/PageTransition';
import { EventVotingSection } from '../components/features/EventVotingSection';
import { PatternBackdrop } from '../components/ui/PatternBackdrop';
import { SectionHeading } from '../components/ui/SectionHeading';
import { useSiteData } from '../context/SiteDataContext';
import { usePageMeta } from '../hooks/usePageMeta';

export default function Voting() {
  const { data } = useSiteData();
  const { votingEnabled } = data.voting;

  usePageMeta({
    title: 'Event Voting',
    description:
      'Participate in official Youth for Viksit Bharat event voting and view published session results.',
    path: '/voting',
  });

  return (
    <PageTransition>
      <section className="relative overflow-hidden border-b border-navy/15 bg-navy py-14 md:py-20 text-white">
        <PatternBackdrop className="text-white" opacityClass="opacity-[0.055]" />
        <div className="container-site relative z-10 flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <SectionHeading
            as="h1"
            eyebrow={votingEnabled ? 'Voting Portal' : 'Upcoming Voting'}
            title="Event Voting Portal"
            subtitle="Cast your vote in active Youth for Viksit Bharat sessions and view official results when published."
            dark
            className="max-w-3xl"
          />
          <a
            href="https://www.instagram.com/youthforviksitbharat/"
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex w-fit items-center gap-3 rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-white shadow-subtle transition-colors hover:border-saffron/70 hover:bg-white/15"
          >
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-saffron text-navy">
              <Camera className="h-5 w-5" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-white/65">
                Follow our updates
              </span>
              <span className="mt-0.5 block text-sm font-bold">@youthforviksitbharat</span>
            </span>
            <ArrowUpRight
              className="ml-1 h-4 w-4 text-saffron transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </a>
        </div>
      </section>

      <section className="theme-backdrop section-pad pb-28 md:pb-36">
        <div className="container-site">
          <EventVotingSection />
        </div>
      </section>
    </PageTransition>
  );
}
