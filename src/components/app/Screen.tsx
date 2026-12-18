import { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import AppBackground from './AppBackground';

interface ScreenProps {
  title?: string;
  subtitle?: string;
  onBack?: () => void;
  backTo?: string;
  right?: ReactNode;
  children: ReactNode;
}

/** Full-screen page without the bottom nav (games, Daily Card, reports). */
const Screen = ({ title, subtitle, onBack, backTo = '/home', right, children }: ScreenProps) => {
  const navigate = useNavigate();
  return (
    <div className="relative min-h-screen">
      <AppBackground />
      <div className="page-enter relative max-w-xl mx-auto px-4 pt-safe pb-safe min-h-screen flex flex-col">
        <header className="flex items-center gap-3 mb-5">
          <button
            type="button"
            aria-label="Back"
            onClick={onBack ?? (() => navigate(backTo))}
            className="press btn-ghost-glass w-10 h-10 rounded-full flex items-center justify-center shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex-1 min-w-0">
            {title && <h1 className="font-display text-2xl text-foreground truncate">{title}</h1>}
            {subtitle && <p className="text-xs text-muted-foreground truncate">{subtitle}</p>}
          </div>
          {right}
        </header>
        {children}
      </div>
    </div>
  );
};

export default Screen;
