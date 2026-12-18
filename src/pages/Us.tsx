import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookHeart, Crown, Images, Loader2 } from 'lucide-react';
import Diary from '@/components/us/Diary';
import Album from '@/components/us/Album';
import PartnerLinkCard from '@/components/app/PartnerLinkCard';
import { useAuthUser } from '@/hooks/useAuthUser';
import { usePaywall } from '@/contexts/PaywallContext';
import { cn } from '@/lib/utils';

const Us = () => {
  const navigate = useNavigate();
  const { user, loading } = useAuthUser();
  const [tab, setTab] = useState<'diary' | 'album'>('diary');
  const { isPremium, openPaywall } = usePaywall();

  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-display text-3xl text-foreground">Us</h1>
        <p className="text-sm text-muted-foreground">Your diary and private album, just for the two of you.</p>
      </header>

      {loading ? (
        <Loader2 className="w-6 h-6 animate-spin mx-auto text-muted-foreground" />
      ) : !user ? (
        <div className="glass-card p-7 text-center space-y-4">
          <BookHeart className="w-10 h-10 mx-auto text-crimson-glow" />
          <p className="text-sm text-muted-foreground">Sign in to start your couple diary and private photo album. The diary is free.</p>
          <button type="button" onClick={() => navigate('/auth')} className="press btn-crimson h-12 px-8 rounded-xl font-semibold">Sign in</button>
        </div>
      ) : (
        <>
          <PartnerLinkCard compact />
          <div className="grid grid-cols-2 p-1 rounded-2xl bg-black/30 border border-white/10" role="tablist">
            {([
              { id: 'diary', label: 'Diary', icon: BookHeart },
              { id: 'album', label: 'Album', icon: Images },
            ] as const).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
                className={cn('press py-2 rounded-xl text-sm font-medium flex items-center justify-center gap-2', tab === id ? 'btn-crimson' : 'text-muted-foreground')}
              >
                <Icon className="w-4 h-4" /> {label}
              </button>
            ))}
          </div>
          {tab === 'diary' ? (
            <Diary userId={user.id} />
          ) : isPremium ? (
            <Album userId={user.id} />
          ) : (
            <div className="glass-card p-7 text-center space-y-4">
              <Crown className="w-10 h-10 mx-auto text-gold" />
              <h2 className="font-display text-xl text-foreground">Your private album</h2>
              <p className="text-sm text-muted-foreground">Keep your photos together in an album only the two of you can open. Included with Premium.</p>
              <button type="button" onClick={openPaywall} className="press btn-crimson h-12 px-8 rounded-xl font-semibold">Unlock the album</button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Us;
