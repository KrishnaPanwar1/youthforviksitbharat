import { Lock } from 'lucide-react';
import { cn } from '../../lib/cn';

export function StatusBadge({
  label = 'REGISTRATION CLOSED',
  variant = 'light',
  className = '',
}) {
  const isDark = variant === 'dark';

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded border px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em]',
        isDark
          ? 'border-saffron/60 bg-saffron/15 text-saffron'
          : 'border-navy/25 bg-lightgrey text-navy',
        className
      )}
    >
      <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
