import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Play } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import DeckCard from '@/components/DeckCard';
import SessionModeSelector from '@/components/SessionModeSelector';
import SessionSetup from '@/components/SessionSetup';
import WaitingRoom from '@/components/WaitingRoom';
import { DECKS } from '@/data/decks';
import { DeckMood, SpiceLevel, Card as CardType } from '@/types/game';
import HeatToggle from '@/components/app/HeatToggle';
import { usePaywall } from '@/contexts/PaywallContext';
import { SOLO_CARDS } from '@/data/soloCards';
import { loadNames, saveNames } from '@/lib/names';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { shuffleCards } from '@/lib/gameLogic';
import { recordSessionAndCheckPrompt, requestAppReview } from '@/lib/appReview';

const DeckSelection = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const { t } = useTranslation();
  const [selectedDecks, setSelectedDecks] = useState<DeckMood[]>(['freaky']);
  const [intensity, setIntensity] = useState<SpiceLevel>('standard');
  const [sessionMode, setSessionMode] = useState<'solo' | 'couples' | 'couples_local' | null>(null);
  const [setupStep, setSetupStep] = useState<'mode' | 'setup' | 'waiting' | 'decks'>('mode');
  const [sessionData, setSessionData] = useState<{
    id: string;
    code: string;
    isHost: boolean;
  } | null>(null);
  const [isCreatingSession, setIsCreatingSession] = useState(false);
  const { isPremium, openPaywall } = usePaywall();
  const [names, setNames] = useState<[string, string]>(() => loadNames());

  const spiceLevels: SpiceLevel[] =
    intensity === 'soft' ? ['soft'] : intensity === 'standard' ? ['soft', 'standard'] : ['soft', 'standard', 'spicy'];

  // How many cards match the picked decks and heat level
  const readyCount = useQuery({
    queryKey: ['cards-ready', sessionMode, [...selectedDecks].sort().join(','), intensity],
    enabled: setupStep === 'decks',
    queryFn: async () => {
      if (sessionMode === 'solo') return SOLO_CARDS.filter(c => spiceLevels.includes(c.spice)).length;
      if (selectedDecks.length === 0) return 0;
      const { count, error } = await supabase
        .from('cards')
        .select('id', { count: 'exact', head: true })
        .in('deck_id', selectedDecks)
        .in('spice', spiceLevels)
        .eq('is_active', true);
      if (error) throw error;
      return count ?? 0;
    },
  });

  const toggleDeck = (deckId: DeckMood) => {
    const deck = DECKS.find(d => d.id === deckId);
    if (deck?.isPremium && !isPremium && !selectedDecks.includes(deckId)) {
      openPaywall();
      return;
    }
    setSelectedDecks(prev =>
      prev.includes(deckId)
        ? prev.filter(id => id !== deckId)
        : [...prev, deckId]
    );
  };

  const generateSessionCode = () => {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
  };

  const handleModeSelect = async (mode: 'solo' | 'couples' | 'couples_local') => {
    setSessionMode(mode);
    setSetupStep('decks');

    // Check if we should prompt for a review every 3 mode selections
    const shouldPrompt = recordSessionAndCheckPrompt();
    if (shouldPrompt) {
      await requestAppReview();
    }
  };

  const handleCreateSession = async () => {
    setIsCreatingSession(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast({
          title: t('decks.authRequired'),
          description: t('decks.authRequiredDesc'),
          variant: "destructive"
        });
        navigate('/auth');
        return;
      }

      if (selectedDecks.length === 0) {
        toast({
          title: t('decks.selectAtLeastOne'),
          description: t('decks.selectAtLeastOneDesc'),
          variant: "destructive"
        });
        return;
      }

      const sessionCode = generateSessionCode();
      
      const { data: profile } = await supabase
        .from('profiles')
        .select('display_name')
        .eq('id', user.id)
        .single();

      const { data: session, error } = await supabase
        .from('game_sessions')
        .insert({
          session_code: sessionCode,
          host_id: user.id,
          mode: 'date_night',
          deck_ids: selectedDecks,
          subtypes: [],
          spice_level: intensity,
          status: 'waiting'
        })
        .select()
        .single();

      if (error || !session) {
        console.error("Create session failed:", error);
        toast({
          title: t('common.error'),
          description: error?.message || "Failed to create session",
          variant: "destructive"
        });
        return;
      }

      await supabase
        .from('session_participants')
        .insert({
          session_id: session.id,
          user_id: user.id,
          display_name: profile?.display_name || 'Host'
        });

      // Fetch cards from database
      const { data: dbCards, error: cardsError } = await supabase
        .from('cards')
        .select('*')
        .in('deck_id', selectedDecks)
        .eq('is_active', true);

      if (cardsError || !dbCards || dbCards.length === 0) {
        console.error("Failed to fetch cards:", cardsError);
        toast({
          title: t('common.error'),
          description: t('session.failedLoadCards'),
          variant: "destructive"
        });
        return;
      }

      // Filter by spice level
      const filteredCards = dbCards.filter(card => {
        if (intensity === 'soft') return card.spice === 'soft';
        if (intensity === 'standard') return card.spice === 'soft' || card.spice === 'standard';
        return true; // spicy includes all
      });

      // Map to CardType format for shuffling
      const mappedCards: CardType[] = filteredCards.map(card => ({
        id: card.id,
        deckId: card.deck_id as CardType['deckId'],
        subtype: card.subtype as CardType['subtype'],
        text: card.text,
        choiceA: card.choice_a || undefined,
        choiceB: card.choice_b || undefined,
        spice: card.spice as CardType['spice'],
        isActive: card.is_active,
        createdAt: new Date(card.created_at).getTime()
      }));

      const shuffled = shuffleCards(mappedCards);

      // Insert session cards
      const sessionCardsToInsert = shuffled.map((card, index) => ({
        session_id: session.id,
        card_id: card.id,
        card_order: index
      }));

      const { error: insertError } = await supabase
        .from('session_cards')
        .insert(sessionCardsToInsert);

      if (insertError) {
        console.error("Failed to insert session cards:", insertError);
      }

      setSessionData({
        id: session.id,
        code: sessionCode,
        isHost: true
      });
      setSetupStep('waiting');
    } finally {
      setIsCreatingSession(false);
    }
  };

  const handleJoinSession = async (code: string) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data: session, error: fetchError } = await supabase
      .from('game_sessions')
      .select('*')
      .eq('session_code', code)
      .maybeSingle();

    if (fetchError || !session) {
      toast({
        title: t('session.sessionNotFound'),
        description: t('session.sessionNotFoundDesc'),
        variant: "destructive"
      });
      return;
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('display_name')
      .eq('id', user.id)
      .single();

    const { error } = await supabase
      .from('session_participants')
      .insert({
        session_id: session.id,
        user_id: user.id,
        display_name: profile?.display_name || 'Player'
      });

    if (error) {
      toast({
        title: t('common.error'),
        description: t('session.failedJoin'),
        variant: "destructive"
      });
      return;
    }

    setSessionData({
      id: session.id,
      code: code,
      isHost: false
    });
    setSetupStep('waiting');
  };

  const handleStartGame = async () => {
    if (!sessionData) return;

    await supabase
      .from('game_sessions')
      .update({ status: 'active' })
      .eq('id', sessionData.id);

    navigate(`/play?session=${sessionData.id}`);
  };

  const handleCancelSession = async () => {
    if (sessionData) {
      await supabase
        .from('game_sessions')
        .delete()
        .eq('id', sessionData.id);
    }
    setSessionData(null);
    setSetupStep('mode');
  };

  const handleContinueSolo = () => {
    if (selectedDecks.length === 0) return;
    
    const firstTime = searchParams.get('first_time') === 'true';
    if (firstTime) {
      localStorage.setItem('lq_onboarding_completed', 'true');
    }
    
    localStorage.setItem('lq_session_config', JSON.stringify({
      deckIds: selectedDecks,
      intensity,
      mode: sessionMode === 'couples_local' ? 'couples_local' : 'date_night',
      playerNames: names,
    }));
    if (sessionMode === 'couples_local') saveNames(names[0], names[1]);
    
    navigate('/play');
  };

  if (setupStep === 'mode') {
    return <SessionModeSelector onSelect={handleModeSelect} onTruthOrDare={() => navigate('/truth-or-dare')} />;
  }

  if (setupStep === 'setup') {
    return (
      <SessionSetup
        onCreateSession={handleCreateSession}
        onJoinSession={handleJoinSession}
        onBack={() => setSetupStep('decks')}
        isCreating={isCreatingSession}
      />
    );
  }

  if (setupStep === 'waiting' && sessionData) {
    return (
      <WaitingRoom
        sessionCode={sessionData.code}
        sessionId={sessionData.id}
        isHost={sessionData.isHost}
        onStart={handleStartGame}
        onCancel={handleCancelSession}
      />
    );
  }

  const isSolo = sessionMode === 'solo';
  const canStart = isSolo || selectedDecks.length > 0;
  const count = readyCount.data;

  return (
    <div className="space-y-5 pb-24">
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label="Back"
          onClick={() => setSetupStep('mode')}
          className="press btn-ghost-glass w-10 h-10 rounded-full flex items-center justify-center shrink-0"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="font-display text-3xl text-foreground">{t('decks.chooseYourMood')}</h1>
      </div>

      {sessionMode === 'couples_local' && (
        <section className="glass-card p-5 space-y-3">
          <p className="text-sm font-semibold text-foreground">Who's playing?</p>
          <div className="grid grid-cols-2 gap-3">
            {[0, 1].map((i) => (
              <input
                key={i}
                value={names[i]}
                maxLength={24}
                aria-label={`Player ${i + 1} name`}
                onChange={(e) => setNames(i === 0 ? [e.target.value, names[1]] : [names[0], e.target.value])}
                className="h-11 rounded-xl bg-black/30 border border-white/10 px-3 text-sm text-foreground focus:outline-none focus:border-crimson-vivid/60"
              />
            ))}
          </div>
        </section>
      )}

      <section className="glass-card p-5 space-y-3">
        <p className="text-sm font-semibold text-foreground">Heat level</p>
        <HeatToggle value={intensity} onChange={setIntensity} />
        <p className="text-xs text-muted-foreground">
          {intensity === 'soft' && t('decks.softDesc')}
          {intensity === 'standard' && t('decks.standardDesc')}
          {intensity === 'spicy' && t('decks.spicyDesc')}
        </p>
      </section>

      {isSolo ? (
        <p className="glass-card p-5 text-sm text-muted-foreground">
          Solo play uses the self-reflection deck: first-person prompts written just for you.
        </p>
      ) : (
        <section className="space-y-3" aria-label="Decks">
          <p className="text-sm text-muted-foreground">Tap a deck to pick it. Mix as many as you like.</p>
          {DECKS.map(deck => (
            <DeckCard
              key={deck.id}
              deck={deck}
              selected={selectedDecks.includes(deck.id)}
              locked={deck.isPremium && !isPremium}
              onToggle={() => toggleDeck(deck.id)}
            />
          ))}
        </section>
      )}

      {/* Sticky start bar */}
      <div className="fixed inset-x-0 bottom-nav-offset z-30 px-3">
        <div className="glass-card max-w-xl mx-auto px-4 py-3 flex items-center gap-3 !rounded-2xl">
          <div className="flex-1 min-w-0">
            <p className="font-display text-lg text-foreground leading-tight" role="status">
              {readyCount.isLoading ? 'Counting cards…' : readyCount.isError ? 'Cards unavailable' : `${count ?? 0} cards ready`}
            </p>
            <p className="text-xs text-muted-foreground truncate">
              {isSolo ? 'Self-reflection' : selectedDecks.length === 0 ? 'Pick at least one deck' : `${selectedDecks.length} ${selectedDecks.length === 1 ? 'deck' : 'decks'}`} · {intensity}
            </p>
          </div>
          <button
            type="button"
            onClick={sessionMode === 'couples' ? () => setSetupStep('setup') : handleContinueSolo}
            disabled={!canStart || count === 0}
            className="press btn-crimson h-12 px-6 rounded-xl font-semibold flex items-center gap-2"
          >
            <Play className="w-4 h-4" fill="currentColor" />
            {sessionMode === 'couples' ? t('decks.continueBtn') : 'Start'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default DeckSelection;
