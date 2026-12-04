import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

export function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const targetId = hash.replace('#', '');
      let attempts = 0;

      const tryScroll = () => {
        const el = document.getElementById(targetId);
        if (el) {
          const yOffset = -132;
          const y =
            el.getBoundingClientRect().top + window.scrollY + yOffset;
          window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
          return;
        }
        attempts += 1;
        if (attempts < 15) {
          setTimeout(tryScroll, 80);
        }
      };

      // Allow lazy route content to mount before scrolling
      const initialTimer = setTimeout(tryScroll, 60);
      return () => clearTimeout(initialTimer);
    }

    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [pathname, hash]);

  return null;
}
