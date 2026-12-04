import { AnimatePresence, motion } from 'framer-motion';
import { Check, X } from 'lucide-react';
import { EASE_PREMIUM } from '../../lib/motion';

export function Toast({ message, visible, onDismiss }) {
  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="pointer-events-none fixed bottom-6 left-1/2 z-50 -translate-x-1/2 px-4"
    >
      <AnimatePresence>
        {visible && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.22, ease: EASE_PREMIUM }}
            role="status"
            className="pointer-events-auto flex items-center gap-3 rounded-md border border-navy/15 bg-navy px-4 py-3 text-sm font-medium text-white shadow-card"
          >
            <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-green text-white">
              <Check className="h-3 w-3" aria-hidden="true" />
            </span>
            <span>{message}</span>
            {onDismiss && (
              <button
                type="button"
                onClick={onDismiss}
                aria-label="Dismiss notification"
                className="ml-1 rounded p-1 text-white/70 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
