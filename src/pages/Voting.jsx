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
        <div className="container-site relative z-10">
          <SectionHeading
            as="h1"
            eyebrow={votingEnabled ? 'Voting Portal' : 'Upcoming Voting'}
            title="Event Voting Portal"
            subtitle="Cast your vote in active Youth for Viksit Bharat sessions and view official results when published."
            dark
          />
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
