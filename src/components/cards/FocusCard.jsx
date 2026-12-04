import { Link } from 'react-router-dom';
import { ArrowRight, Compass, Landmark, Megaphone, Users } from 'lucide-react';

const ICON_MAP = {
  Landmark,
  Megaphone,
  Compass,
  Users,
};

export function FocusCard({ item, index = 0 }) {
  const Icon = ICON_MAP[item.icon] || Landmark;
  const numberLabel = String(index + 1).padStart(2, '0');

  return (
    <Link
      to={`/initiatives#${item.id}`}
      className="group flex h-full flex-col justify-between rounded-lg border border-border bg-white p-6 transition-all duration-200 hover:border-navy/40 hover:shadow-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron"
    >
      <div>
        <div className="mb-5 flex items-center justify-between border-b border-border pb-4">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-md bg-lightgrey text-navy transition-colors duration-200 group-hover:bg-navy group-hover:text-white">
            <Icon className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="font-display text-xs font-semibold tracking-widest text-slate-muted">
            {numberLabel}
          </span>
        </div>

        <h3 className="font-display text-lg font-bold text-navy">
          {item.title}
        </h3>

        <p className="mt-2.5 text-sm leading-relaxed text-charcoal/85">
          {item.shortDescription}
        </p>
      </div>

      <div className="mt-6 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-navy">
        <span>Explore</span>
        <ArrowRight
          className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1"
          aria-hidden="true"
        />
      </div>
    </Link>
  );
}
