import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { EASE_PREMIUM } from '../../lib/motion';
import { Logo } from '../ui/Logo';

const SESSION_KEY = 'yfvb_loader_seen';

export function Loader() {
  const prefersReduced = useReducedMotion();
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return false;
    try {
      const reduced = window.matchMedia(
        '(prefers-reduced-motion: reduce)'
      ).matches;
      if (reduced) return false;
      return !sessionStorage.getItem(SESSION_KEY);
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!visible) return;

    try {
      sessionStorage.setItem(SESSION_KEY, '1');
    } catch {
      // ignore storage errors
    }

    const timer = setTimeout(() => {
      setVisible(false);
    }, prefersReduced ? 0 : 900);

    return () => clearTimeout(timer);
  }, [visible, prefersReduced]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25, ease: EASE_PREMIUM }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-offwhite px-6"
          aria-label="Loading Youth for Viksit Bharat"
          role="status"
        >
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: EASE_PREMIUM }}
            className="flex flex-col items-center gap-5"
          >
            <Logo variant="light-bg" sizeClass="h-16 md:h-20" />

            <div className="h-[2px] w-40 overflow-hidden bg-border">
              <motion.div
                initial={{ x: '-100%' }}
                animate={{ x: '0%' }}
                transition={{ duration: 0.75, ease: EASE_PREMIUM }}
                className="h-full w-full bg-navy"
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
