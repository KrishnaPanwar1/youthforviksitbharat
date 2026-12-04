import { useId } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { cn } from '../../lib/cn';

/**
 * Restrained architectural line-grid backdrop used on Midnight Navy ("old blue")
 * and Light Cream editorial bands.
 */
export function PatternBackdrop({
  className = '',
  opacityClass = 'opacity-[0.06]',
  animate = false,
}) {
  const rawId = useId();
  const patternId = `arch-lattice-${rawId.replace(/:/g, '')}`;
  const prefersReduced = useReducedMotion();

  const svg = (
    <svg
      className={cn('h-full w-full pointer-events-none select-none', opacityClass)}
      aria-hidden="true"
    >
      <defs>
        <pattern
          id={patternId}
          width="64"
          height="64"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M32 0L64 32L32 64L0 32Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
          />
          <circle
            cx="32"
            cy="32"
            r="9"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
          />
          <path
            d="M32 10V23M32 41V54M10 32H23M41 32H54"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${patternId})`} />
    </svg>
  );

  if (animate && !prefersReduced) {
    return (
      <motion.div
        className={cn('absolute inset-0 overflow-hidden pointer-events-none', className)}
        animate={{ x: [0, -20, 0], y: [0, -14, 0] }}
        transition={{ duration: 30, repeat: Infinity, ease: 'linear' }}
        aria-hidden="true"
      >
        <div className="h-[115%] w-[115%] -ml-[5%] -mt-[5%]">{svg}</div>
      </motion.div>
    );
  }

  return (
    <div
      className={cn('absolute inset-0 overflow-hidden pointer-events-none', className)}
      aria-hidden="true"
    >
      {svg}
    </div>
  );
}
