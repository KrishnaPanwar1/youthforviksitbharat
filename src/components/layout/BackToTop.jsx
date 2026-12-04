import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowUp } from 'lucide-react';
import { useScrolled } from '../../hooks/useScrolled';
import { EASE_PREMIUM } from '../../lib/motion';

export function BackToTop() {
  const visible = useScrolled(600);
  const prefersReduced = useReducedMotion();

  const handleClick = () => {
    window.scrollTo({
      top: 0,
      behavior: prefersReduced ? 'auto' : 'smooth',
    });
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          type="button"
          onClick={handleClick}
          aria-label="Back to top"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          transition={{ duration: 0.2, ease: EASE_PREMIUM }}
          className="fixed bottom-6 right-6 z-30 inline-flex h-10 w-10 items-center justify-center rounded-md border border-border bg-white text-navy shadow-card transition-colors hover:bg-navy hover:text-white cursor-pointer"
        >
          <ArrowUp className="h-4 w-4" aria-hidden="true" />
        </motion.button>
      )}
    </AnimatePresence>
  );
}
