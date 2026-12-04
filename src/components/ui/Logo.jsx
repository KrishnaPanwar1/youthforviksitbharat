import { LOGOS } from '../../config/logos';
import { cn } from '../../lib/cn';

/**
 * Official Youth for Viksit Bharat logo renderer.
 * Preserves exact original aspect ratio via height-only sizing.
 */
export function Logo({
  variant = 'primary',
  sizeClass = 'h-11 md:h-12',
  className = '',
}) {
  const isDarkBg = variant === 'dark-bg';
  const src =
    isDarkBg && LOGOS.darkBg
      ? LOGOS.darkBg
      : variant === 'light-bg' && LOGOS.lightBg
        ? LOGOS.lightBg
        : LOGOS.primary;

  if (!src) {
    return null;
  }

  const img = (
    <img
      src={src}
      alt={LOGOS.alt}
      className={cn(sizeClass, 'w-auto object-contain select-none')}
      decoding="async"
    />
  );

  if (isDarkBg && !LOGOS.darkBg) {
    return (
      <span
        className={cn(
          'inline-flex items-center justify-center rounded-md bg-white px-2.5 py-1.5',
          className
        )}
      >
        {img}
      </span>
    );
  }

  return (
    <span className={cn('inline-flex items-center', className)}>{img}</span>
  );
}
