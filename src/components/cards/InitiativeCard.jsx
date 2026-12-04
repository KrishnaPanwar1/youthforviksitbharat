export function InitiativeCard({ item }) {
  return (
    <div className="rounded-lg border border-border bg-white p-5 transition-colors duration-200 hover:border-navy/30">
      <div className="flex items-start gap-3">
        <span
          className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-saffron"
          aria-hidden="true"
        />
        <div>
          <h3 className="font-display text-base font-bold text-navy leading-snug">
            {item.title}
          </h3>
          {item.description && (
            <p className="mt-1.5 text-sm leading-relaxed text-charcoal/85">
              {item.description}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
