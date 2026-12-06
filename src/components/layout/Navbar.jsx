import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import navigationData from '../../data/navigation.json';
import { useSiteData } from '../../context/SiteDataContext';
import { useScrolled } from '../../hooks/useScrolled';
import { EASE_PREMIUM } from '../../lib/motion';
import { cn } from '../../lib/cn';
import { Logo } from '../ui/Logo';
import { Button } from '../ui/Button';

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function Navbar() {
  const scrolled = useScrolled(24);
  const { pathname } = useLocation();
  const [openPath, setOpenPath] = useState(null);
  const mobileOpen = openPath === pathname;
  const setMobileOpen = useCallback(
    (updater) => {
      setOpenPath((prev) => {
        const current = prev === pathname;
        const next = typeof updater === 'function' ? updater(current) : updater;
        return next ? pathname : null;
      });
    },
    [pathname]
  );
  const prefersReduced = useReducedMotion();
  const drawerRef = useRef(null);
  const toggleBtnRef = useRef(null);

  const { data } = useSiteData();
  const { navLinks, navCta } = navigationData;

  useEffect(() => {
    if (!mobileOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const frame = requestAnimationFrame(() => {
      const focusables = drawerRef.current?.querySelectorAll(FOCUSABLE_SELECTOR);
      if (focusables && focusables.length > 0) {
        focusables[0].focus();
      }
    });

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setMobileOpen(false);
        toggleBtnRef.current?.focus();
        return;
      }

      if (e.key === 'Tab' && drawerRef.current) {
        const focusables = Array.from(
          drawerRef.current.querySelectorAll(FOCUSABLE_SELECTOR)
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileOpen, setMobileOpen]);

  return (
    <header
      className={cn(
        'sticky top-0 z-40 w-full bg-ivory border-b border-border transition-shadow duration-200',
        scrolled ? 'shadow-nav' : ''
      )}
    >
      <div
        className={cn(
          'container-site flex items-center justify-between gap-4 transition-all duration-200',
          scrolled ? 'py-2.5' : 'py-3.5'
        )}
      >
        {/* Left: Official Logo + Organization Name */}
        <Link
          to="/"
          aria-label="Youth for Viksit Bharat Home"
          className="inline-flex items-center gap-3 rounded-md focus-visible:outline-saffron shrink-0"
        >
          <Logo
            variant="light-bg"
            sizeClass={
              scrolled
                ? 'h-10 md:h-11 transition-all duration-200'
                : 'h-11 md:h-12 transition-all duration-200'
            }
          />
          <span className="hidden sm:inline-block font-display text-[15px] md:text-base font-bold tracking-tight text-navy">
            {data.site.name}
          </span>
        </Link>

        {/* Right: Minimal Institutional Navigation + Join Us */}
        <div className="flex items-center gap-6 lg:gap-8">
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-7"
          >
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  cn(
                    'relative py-2 text-sm font-medium tracking-tight transition-colors duration-150',
                    isActive
                      ? 'text-navy font-semibold'
                      : 'text-slate-muted hover:text-navy'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span>{item.label}</span>
                    {isActive && (
                      <motion.span
                        layoutId={prefersReduced ? undefined : 'nav-active-bar'}
                        transition={{ duration: 0.22, ease: EASE_PREMIUM }}
                        className="absolute bottom-0 left-0 right-0 h-[2px] bg-saffron"
                        aria-hidden="true"
                      />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="hidden lg:block">
            <Button to={navCta.to} variant="primary" size="sm">
              {navCta.label}
            </Button>
          </div>

          <button
            ref={toggleBtnRef}
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-border text-navy transition-colors hover:bg-lightgrey lg:hidden cursor-pointer"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            id="mobile-nav-drawer"
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: EASE_PREMIUM }}
            className="fixed inset-x-0 top-[69px] bottom-0 z-40 flex flex-col justify-between overflow-y-auto border-t border-border bg-white p-6 lg:hidden"
          >
            <div>
              <p className="mb-4 border-b border-border pb-3 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-muted">
                Menu
              </p>

              <nav aria-label="Mobile menu links" className="flex flex-col gap-1">
                {navLinks.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center rounded-md px-4 py-3 text-base font-medium transition-colors',
                        isActive
                          ? 'bg-lightgrey text-navy font-semibold border-l-2 border-saffron'
                          : 'text-charcoal hover:bg-lightgrey hover:text-navy'
                      )
                    }
                  >
                    <span>{item.label}</span>
                  </NavLink>
                ))}
              </nav>
            </div>

            <div className="mt-8 border-t border-border pt-6">
              <Button
                to={navCta.to}
                variant="primary"
                size="lg"
                withArrow
                className="w-full"
                onClick={() => setMobileOpen(false)}
              >
                {navCta.label}
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
