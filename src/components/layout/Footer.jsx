import { Link } from 'react-router-dom';
import { ArrowUpRight, Camera, Mail } from 'lucide-react';
import { useSiteData } from '../../context/SiteDataContext';
import navigationData from '../../data/navigation.json';
import { Logo } from '../ui/Logo';
import { PatternBackdrop } from '../ui/PatternBackdrop';

export function Footer() {
  const { data } = useSiteData();
  const { site } = data;
  const { navLinks, navCta, initiativeAnchors } = navigationData;

  return (
    <footer className="relative overflow-hidden border-t border-navy/15 bg-navy text-white">
      <PatternBackdrop className="text-white" opacityClass="opacity-[0.045]" />
      <div className="container-site relative z-10 py-14 md:py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          {/* Organization Brand & Introduction */}
          <div className="lg:col-span-4">
            <Link
              to="/"
              aria-label="Youth for Viksit Bharat Home"
              className="inline-flex items-center gap-3.5 rounded-md focus-visible:outline-saffron"
            >
              <Logo variant="dark-bg" sizeClass="h-12 md:h-14" />
              <span className="font-display text-lg font-bold tracking-tight text-white">
                {site.name}
              </span>
            </Link>
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-white/75">
              {site.shortDescription}
            </p>
          </div>

          {/* Quick Navigation */}
          <div className="lg:col-span-2">
            <h2 className="font-display text-xs font-bold uppercase tracking-[0.16em] text-saffron">
              Navigation
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {navLinks.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="text-white/80 transition-colors hover:text-white hover:underline underline-offset-4"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  to={navCta.to}
                  className="text-white/80 transition-colors hover:text-white hover:underline underline-offset-4"
                >
                  {navCta.label}
                </Link>
              </li>
            </ul>
          </div>

          {/* Our Initiatives */}
          <div className="lg:col-span-3">
            <h2 className="font-display text-xs font-bold uppercase tracking-[0.16em] text-saffron">
              Our Initiatives
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {initiativeAnchors.map((item) => (
                <li key={item.id}>
                  <Link
                    to={item.to}
                    className="text-white/80 transition-colors hover:text-white hover:underline underline-offset-4"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Email */}
          <div className="lg:col-span-3">
            <h2 className="font-display text-xs font-bold uppercase tracking-[0.16em] text-saffron">
              Contact
            </h2>
            <div className="mt-4">
              <a
                href={`mailto:${site.email}`}
                className="inline-flex items-center gap-2 text-sm text-white/85 transition-colors hover:text-white hover:underline underline-offset-4"
              >
                <Mail
                  className="h-4 w-4 shrink-0 text-saffron"
                  aria-hidden="true"
                />
                <span>{site.email}</span>
              </a>
              <div className="mt-4">
                <a
                  href="https://www.instagram.com/youthforviksitbharat/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex items-center gap-2.5 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white/85 transition-colors hover:border-saffron/60 hover:bg-white/10 hover:text-white"
                >
                  <Camera
                    className="h-4 w-4 text-saffron"
                    aria-hidden="true"
                  />
                  <span>@youthforviksitbharat</span>
                  <ArrowUpRight
                    className="h-3.5 w-3.5 text-white/55 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </a>
              </div>
              <div className="mt-3">
                <Link
                  to="/admin"
                  className="inline-flex text-xs text-white/60 transition-colors hover:text-white hover:underline underline-offset-4"
                >
                  Admin Login
                </Link>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 border-t border-white/15 pt-6 text-xs text-white/65">
          <p>{site.copyright}</p>
        </div>
      </div>
    </footer>
  );
}
