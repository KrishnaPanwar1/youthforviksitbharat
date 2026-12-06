import { cn } from '../../lib/cn';

export function PatternBackdrop({ className = '' }) {
  return (
    <div
      className={cn(
        'absolute inset-0 pointer-events-none pattern-image-backdrop',
        className
      )}
      aria-hidden="true"
    />
  );
}
