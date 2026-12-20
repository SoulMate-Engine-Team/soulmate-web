import { Outlet, useLocation } from 'react-router-dom';
import { Suspense, useEffect } from 'react';
import Spinner from '../ui/Spinner';
import Navbar from './Navbar';
import Footer from './Footer';
import Extras from '../fx/Extras';

// One channel colour per section of the site (see index.css)
const channelFor = (path) => {
  if (path.startsWith('/games')) return 'games';
  if (path.startsWith('/tutorials')) return 'tutorials';
  if (path.startsWith('/changelog')) return 'changelog';
  if (path.startsWith('/analytics')) return 'analytics';
  return 'system';
};

export default function Layout() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
    document.documentElement.dataset.channel = channelFor(pathname);
  }, [pathname]);
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-raised focus:px-3 focus:py-2 focus:text-label focus:uppercase">
        Skip to content
      </a>
      <Navbar />
      <main id="main" className="flex-1">
        <Suspense fallback={<div className="mx-auto max-w-container px-4 sm:px-6"><Spinner /></div>}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
      <Extras />
    </div>
  );
}
