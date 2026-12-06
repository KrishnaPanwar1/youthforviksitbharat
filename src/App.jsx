import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, MotionConfig } from 'framer-motion';
import { SiteDataProvider } from './context/SiteDataContext';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { Loader } from './components/layout/Loader';
import { ScrollToTop } from './components/layout/ScrollToTop';
import { BackToTop } from './components/layout/BackToTop';

const Home = lazy(() => import('./pages/Home'));
const About = lazy(() => import('./pages/About'));
const Initiatives = lazy(() => import('./pages/Initiatives'));
const Events = lazy(() => import('./pages/Events'));
const Voting = lazy(() => import('./pages/Voting'));
const Contact = lazy(() => import('./pages/Contact'));
const Admin = lazy(() => import('./pages/Admin'));
const NotFound = lazy(() => import('./pages/NotFound'));

function RouteFallback() {
  return (
    <div className="container-site section-pad flex min-h-[50vh] items-center justify-center">
      <div
        className="h-7 w-7 animate-spin rounded-full border-2 border-navy border-t-saffron"
        aria-label="Loading page"
      />
    </div>
  );
}

export default function App() {
  const location = useLocation();

  return (
    <SiteDataProvider>
      <MotionConfig reducedMotion="user">
        <div className="flex min-h-screen flex-col bg-cream text-charcoal">
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-navy focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white focus:shadow-card"
          >
            Skip to main content
          </a>

          <Loader />
          <ScrollToTop />
          <Navbar />

          <main id="main-content" className="flex-1">
            <Suspense fallback={<RouteFallback />}>
              <AnimatePresence mode="wait">
                <Routes location={location} key={location.pathname}>
                  <Route path="/" element={<Home />} />
                  <Route path="/about" element={<About />} />
                  <Route path="/initiatives" element={<Initiatives />} />
                  <Route path="/events" element={<Events />} />
                  <Route path="/voting" element={<Voting />} />
                  <Route path="/live" element={<Navigate to="/voting" replace />} />
                  <Route path="/contact" element={<Contact />} />
                  <Route path="/admin" element={<Admin />} />
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </AnimatePresence>
            </Suspense>
          </main>

          <Footer />
          <BackToTop />
        </div>
      </MotionConfig>
    </SiteDataProvider>
  );
}
