import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import { EASE_PREMIUM } from '../../lib/motion';
import { cn } from '../../lib/cn';

/**
 * Minimal responsive gallery displaying user-provided photographs in their
 * natural proportions without distortion or aggressive cropping, paired with
 * an accessible full-screen Lightbox viewer.
 */
export function PhotoGallery({ items = [], emptyMessage, columns = 3 }) {
  const [activeIndex, setActiveIndex] = useState(null);
  const prefersReduced = useReducedMotion();
  const dialogRef = useRef(null);
  const prevFocusRef = useRef(null);

  const isOpen = activeIndex !== null && items[activeIndex];

  useEffect(() => {
    if (!isOpen) return;

    prevFocusRef.current = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const frame = requestAnimationFrame(() => {
      dialogRef.current?.focus();
    });

    const handleKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setActiveIndex(null);
      } else if (e.key === 'ArrowRight' && items.length > 1) {
        e.preventDefault();
        setActiveIndex((prev) => (prev + 1) % items.length);
      } else if (e.key === 'ArrowLeft' && items.length > 1) {
        e.preventDefault();
        setActiveIndex((prev) => (prev - 1 + items.length) % items.length);
      }
    };

    document.addEventListener('keydown', handleKey);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = prevOverflow;
      if (
        prevFocusRef.current &&
        typeof prevFocusRef.current.focus === 'function'
      ) {
        prevFocusRef.current.focus();
      }
    };
  }, [isOpen, items.length]);

  if (!items || items.length === 0) {
    if (!emptyMessage) return null;
    return (
      <div className="rounded-lg border border-border bg-white px-6 py-10 text-center">
        <p className="text-sm md:text-base text-slate-muted">{emptyMessage}</p>
      </div>
    );
  }

  const gridColsClass =
    items.length === 1
      ? 'grid-cols-1 max-w-xl'
      : columns === 2
        ? 'grid-cols-1 md:grid-cols-2'
        : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';

  return (
    <>
      <div className={cn('grid gap-6', gridColsClass)}>
        {items.map((item, index) => (
          <figure
            key={item.id || item.src}
            className="group overflow-hidden rounded-lg border border-border bg-ivory shadow-subtle transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card"
          >
            <button
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-label={`View full image: ${item.alt || item.caption}`}
              className={cn(
                'relative block w-full overflow-hidden text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-saffron',
                item.preserveAspect
                  ? 'bg-cream-deep/60 p-3'
                  : 'aspect-[3/2] bg-cream-deep'
              )}
            >
              <img
                src={item.src}
                alt={item.alt}
                loading="lazy"
                decoding="async"
                className={cn(
                  'transition-transform duration-300 group-hover:scale-[1.03]',
                  item.preserveAspect
                    ? 'mx-auto max-h-[460px] w-auto object-contain'
                    : 'h-full w-full object-cover'
                )}
              />
              <span
                className="absolute right-4 bottom-4 inline-flex h-8 w-8 items-center justify-center rounded border border-border bg-ivory/95 text-navy shadow-subtle transition-colors group-hover:bg-navy group-hover:text-white"
                aria-hidden="true"
              >
                <Expand className="h-4 w-4" />
              </span>
            </button>

            {item.caption && (
              <figcaption className="border-t border-border px-4 py-3 text-xs md:text-sm font-medium text-charcoal">
                {item.caption}
              </figcaption>
            )}
          </figure>
        ))}
      </div>

      {/* Full-Screen Lightbox */}
      <AnimatePresence>
        {isOpen && (
          <div
            ref={dialogRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={items[activeIndex].alt || 'Image preview'}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8 focus:outline-none"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-navy/92"
              onClick={() => setActiveIndex(null)}
              aria-hidden="true"
            />

            <motion.div
              initial={prefersReduced ? { opacity: 1 } : { opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.22, ease: EASE_PREMIUM }}
              className="relative z-10 flex max-h-[92vh] max-w-5xl flex-col items-center"
            >
              <div className="mb-3 flex w-full items-center justify-between gap-4 text-white">
                <p className="text-xs sm:text-sm font-medium text-white/85 truncate">
                  {items[activeIndex].caption || items[activeIndex].alt}
                </p>
                <button
                  type="button"
                  onClick={() => setActiveIndex(null)}
                  aria-label="Close image preview"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-white/25 bg-white/10 text-white transition-colors hover:bg-white hover:text-navy cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="relative flex items-center justify-center overflow-hidden rounded-lg bg-white p-2 shadow-2xl">
                <img
                  src={items[activeIndex].src}
                  alt={items[activeIndex].alt}
                  className="max-h-[78vh] w-auto max-w-full object-contain"
                />
              </div>

              {items.length > 1 && (
                <div className="mt-4 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setActiveIndex(
                        (prev) => (prev - 1 + items.length) % items.length
                      )
                    }
                    aria-label="Previous image"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-white/25 bg-white/10 text-white hover:bg-white hover:text-navy cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <span className="text-xs font-medium text-white/75">
                    {activeIndex + 1} / {items.length}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveIndex((prev) => (prev + 1) % items.length)
                    }
                    aria-label="Next image"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-white/25 bg-white/10 text-white hover:bg-white hover:text-navy cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
