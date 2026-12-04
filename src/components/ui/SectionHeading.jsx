import { cn } from '../../lib/cn';

export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  align = 'left',
  dark = false,
  as: Tag = 'h2',
  className = '',
}) {
  const isCentered = align === 'center';

  return (
    <div
      className={cn(
        'max-w-3xl',
        isCentered && 'mx-auto text-center',
        className
      )}
    >
      {eyebrow && (
        <div
          className={cn(
            'mb-3 inline-flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.18em]',
            dark ? 'text-saffron' : 'text-slate-muted'
          )}
        >
          <span
            className="inline-block h-[2px] w-6 bg-saffron"
            aria-hidden="true"
          />
          <span>{eyebrow}</span>
        </div>
      )}

      <Tag
        className={cn(
          'font-display tracking-tight',
          dark ? 'text-white' : 'text-navy'
        )}
      >
        {title}
      </Tag>

      {subtitle && (
        <p
          className={cn(
            'mt-4 text-base md:text-lg leading-relaxed',
            dark ? 'text-white/80' : 'text-charcoal/85'
          )}
        >
          {subtitle}
        </p>
      )}
    </div>
  );
}
