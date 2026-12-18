import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CalendarHeart, Heart, Home, Play, User } from 'lucide-react';
import { cn } from '@/lib/utils';

const TABS = [
  { to: '/home', key: 'nav.home', label: 'Home', icon: Home },
  { to: '/decks', key: 'nav.play', label: 'Play', icon: Play },
  { to: '/us', key: 'nav.us', label: 'Us', icon: Heart },
  { to: '/dates', key: 'nav.dates', label: 'Dates', icon: CalendarHeart },
  { to: '/settings', key: 'nav.profile', label: 'Profile', icon: User },
];

const BottomNav = () => {
  const { t } = useTranslation();
  return (
    <nav
      aria-label="Main"
      className="fixed bottom-0 inset-x-0 z-40 px-3"
      style={{ paddingBottom: 'max(0.6rem, env(safe-area-inset-bottom))' }}
    >
      <div className="glass-card max-w-xl mx-auto flex items-stretch justify-between px-2 py-1.5 !rounded-3xl">
        {TABS.map(({ to, key, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cn(
                'press flex-1 flex flex-col items-center gap-0.5 py-1.5 rounded-2xl text-[11px] font-medium',
                isActive ? 'text-foreground bg-crimson-vivid/15' : 'text-muted-foreground',
              )
            }
          >
            {({ isActive }) => (
              <>
                <Icon
                  className={cn('w-5 h-5', isActive && 'text-crimson-glow')}
                  fill={isActive && (to === '/us' || to === '/decks') ? 'currentColor' : 'none'}
                />
                <span>{t(key, label)}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
};

export default BottomNav;
