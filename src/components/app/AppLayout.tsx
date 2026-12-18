import { Outlet, useLocation } from 'react-router-dom';
import AppBackground from './AppBackground';
import BottomNav from './BottomNav';

/** Tabbed screens: shared background, screen transition and the bottom nav. */
const AppLayout = () => {
  const { pathname } = useLocation();
  return (
    <div className="relative min-h-screen">
      <AppBackground />
      <main key={pathname} className="page-enter relative max-w-xl mx-auto px-4 pt-safe pb-nav">
        <Outlet />
      </main>
      <BottomNav />
    </div>
  );
};

export default AppLayout;
