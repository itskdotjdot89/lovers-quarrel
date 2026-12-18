import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Copy, Heart, Link2, Loader2, Unlink } from 'lucide-react';
import { toast } from 'sonner';
import { useCouple } from '@/hooks/useCouple';

/** Link two accounts as a couple so the diary, album and Daily Card are shared. */
const PartnerLinkCard = ({ compact = false }: { compact?: boolean }) => {
  const navigate = useNavigate();
  const { user, loading, linked, partnerName, inviteCode, createInvite, join, unlink } = useCouple();
  const [code, setCode] = useState('');

  const fail = (e: unknown) => toast.error(e instanceof Error ? e.message : 'Something went wrong. Please try again.');

  if (loading) {
    return (
      <div className="glass-card p-5 flex justify-center">
        <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="glass-card p-5">
        <h2 className="font-display text-lg text-foreground mb-1">Link your partner</h2>
        <p className="text-sm text-muted-foreground mb-3">Sign in to share a diary, album and Daily Card across two phones.</p>
        <button type="button" onClick={() => navigate('/auth')} className="press btn-crimson w-full h-11 rounded-xl font-semibold">
          Sign in
        </button>
      </div>
    );
  }

  if (linked) {
    return (
      <div className="glass-card p-5 flex items-center gap-3">
        <span className="w-10 h-10 rounded-full bg-crimson-vivid/20 flex items-center justify-center shrink-0">
          <Heart className="w-5 h-5 text-crimson-glow" fill="currentColor" />
        </span>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-foreground truncate">Linked with {partnerName}</p>
          {!compact && <p className="text-xs text-muted-foreground">Your diary, album and Daily Card are shared.</p>}
        </div>
        {!compact && (
          <button
            type="button"
            onClick={() => {
              if (window.confirm('Unlink from your partner? You will each keep your own entries and photos.')) {
                unlink.mutate(undefined, { onSuccess: () => toast.success('Unlinked'), onError: fail });
              }
            }}
            className="press btn-ghost-glass h-9 px-3 rounded-lg text-xs flex items-center gap-1.5"
          >
            <Unlink className="w-3.5 h-3.5" /> Unlink
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="glass-card p-5 space-y-3">
      <div>
        <h2 className="font-display text-lg text-foreground">Link your partner</h2>
        <p className="text-sm text-muted-foreground">Share one diary, album and Daily Card across both phones.</p>
      </div>

      {inviteCode ? (
        <button
          type="button"
          onClick={async () => {
            await navigator.clipboard?.writeText(inviteCode).catch(() => undefined);
            toast.success('Code copied');
          }}
          className="press w-full rounded-xl border border-dashed border-crimson-vivid/50 bg-crimson-vivid/10 py-3 flex items-center justify-center gap-3"
        >
          <span className="font-mono text-xl tracking-[0.3em] text-foreground">{inviteCode}</span>
          <Copy className="w-4 h-4 text-muted-foreground" />
        </button>
      ) : (
        <button
          type="button"
          disabled={createInvite.isPending}
          onClick={() => createInvite.mutate(undefined, { onError: fail })}
          className="press btn-crimson w-full h-11 rounded-xl font-semibold flex items-center justify-center gap-2"
        >
          {createInvite.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Link2 className="w-4 h-4" />}
          Get my invite code
        </button>
      )}

      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!code.trim()) return;
          join.mutate(code, { onSuccess: () => toast.success('You are linked!'), onError: fail });
        }}
      >
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="Enter partner's code"
          aria-label="Partner's invite code"
          maxLength={12}
          className="flex-1 min-w-0 h-11 rounded-xl bg-black/30 border border-white/10 px-3 text-sm font-mono tracking-widest text-foreground placeholder:tracking-normal placeholder:font-sans placeholder:text-muted-foreground focus:outline-none focus:border-crimson-vivid/60"
        />
        <button type="submit" disabled={join.isPending || !code.trim()} className="press btn-ghost-glass h-11 px-4 rounded-xl text-sm font-medium disabled:opacity-50">
          {join.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Join'}
        </button>
      </form>
    </div>
  );
};

export default PartnerLinkCard;
