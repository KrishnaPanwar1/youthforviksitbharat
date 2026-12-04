import { PageTransition } from '../components/layout/PageTransition';
import { Button } from '../components/ui/Button';
import { usePageMeta } from '../hooks/usePageMeta';

export default function NotFound() {
  usePageMeta({
    title: 'Page Not Found',
    description: 'The requested page could not be found on Youth for Viksit Bharat.',
    path: '/404',
  });

  return (
    <PageTransition>
      <section className="section-pad bg-offwhite">
        <div className="container-site">
          <div className="mx-auto max-w-xl rounded-lg border border-border bg-white p-8 md:p-12 text-center shadow-subtle">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-muted">
              404 — Page Not Found
            </p>
            <h1 className="mt-3 font-display text-3xl md:text-4xl font-bold text-navy">
              The Page Was Not Found
            </h1>
            <p className="mt-4 text-base text-charcoal/85 leading-relaxed">
              The address you requested does not exist or may have moved.
              Return to the homepage or explore our initiatives and official event details.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Button to="/" variant="primary" withArrow>
                Return Home
              </Button>
              <Button to="/events" variant="outline">
                View Official Event
              </Button>
            </div>
          </div>
        </div>
      </section>
    </PageTransition>
  );
}
