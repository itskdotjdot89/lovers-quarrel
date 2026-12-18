import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Users, Loader2, ChevronRight, Sparkles, SkipForward, Flag } from 'lucide-react';
import { SOLO_CARDS } from '@/data/soloCards';
import PassThePhone from '@/components/PassThePhone';
import RoundComparison from '@/components/RoundComparison';
import GameCard from '@/components/GameCard';
import AIAnalysisDialog from '@/components/AIAnalysisDialog';
import MultiplayerResponseInput from '@/components/MultiplayerResponseInput';
import OpenEndedInput from '@/components/OpenEndedInput';
import PartnerResponses from '@/components/PartnerResponses';
import PaywallOverlay from '@/components/PaywallOverlay';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Card as CardType } from '@/types/game';
import { loadFavorites, saveFavorites, toggleFavorite, shuffleCards } from '@/lib/gameLogic';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { usePresence } from '@/hooks/usePresence';
import { useFreemiumLimit } from '@/hooks/useFreemiumLimit';
import { useSubscription } from '@/contexts/SubscriptionContext';
import { usePaywall } from '@/contexts/PaywallContext';
import EndOfGame from '@/components/EndOfGame';
import HeartBurst from '@/components/app/HeartBurst';
import AppBackground from '@/components/app/AppBackground';
import { RecapItem } from '@/lib/roundRecap';
import { saveAnswer } from '@/lib/history';
import { loadNames } from '@/lib/names';
import { loadAnalysisConfig } from '@/lib/aiAnalysisConfig';
import { hapticSuccess, hapticTap } from '@/lib/haptics';
import { useReducedMotion } from '@/hooks/useReducedMotion';

/** Cards dealt per round on one device (solo and couples). */
const ROUND_SIZE = 10;

const Gameplay = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get('session');
  const [cards, setCards] = useState<CardType[]>([]);
  const cardsRef = useRef<CardType[]>([]);
  const [currentCard, setCurrentCard] = useState<CardType | null>(null);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [showAnalysisDialog, setShowAnalysisDialog] = useState(false);
  const [currentAnalysis, setCurrentAnalysis] = useState<{text: string; sentiment: string; themes: string[]; question: string} | null>(null);
  const [responses, setResponses] = useState<any[]>([]);
  const [participants, setParticipants] = useState<any[]>([]);
  const [isHost, setIsHost] = useState(false);
  const [totalCards, setTotalCards] = useState(0);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [currentUserDisplayName, setCurrentUserDisplayName] = useState('');
  const [loading, setLoading] = useState(true);
  const { presences, updateStatus } = usePresence(sessionId);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [pendingChoice, setPendingChoice] = useState<{ choice: string; responseText: string; cardSubtype: string } | null>(null);
  const [isFlipping, setIsFlipping] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  
  const { shouldShowPaywall, recordCardView, cardsViewed, freeCardsRemaining, FREE_CARD_LIMIT } = useFreemiumLimit();
  const { isPremium } = useSubscription();
  const { openPaywall } = usePaywall();
  const reducedMotion = useReducedMotion();
  const [showEnd, setShowEnd] = useState(false);
  const [skipped, setSkipped] = useState(0);
  const [burst, setBurst] = useState(0);
  const [swipingOut, setSwipingOut] = useState(false);
  const [soloAnswers, setSoloAnswers] = useState<Record<string, { choice?: string; text: string }>>({});
  const [remoteRecap, setRemoteRecap] = useState<RecapItem[] | null>(null);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);

  // Couples local (one device) turn-taking state
  const configStr = localStorage.getItem('lq_session_config');
  const sessionConfig = configStr ? JSON.parse(configStr) : null;
  const isCouplesLocal = !sessionId && sessionConfig?.mode === 'couples_local';
  const isSoloMode = !sessionId && !isCouplesLocal;
  const [playerNames] = useState<[string, string]>(() => {
    if (isCouplesLocal) {
      const names = sessionConfig?.playerNames;
      return names && names.length === 2 ? names : loadNames();
    }
    return loadNames();
  });
  const [currentPlayerIndex, setCurrentPlayerIndex] = useState(0);
  const [showPassScreen, setShowPassScreen] = useState(false);
  const [showComparison, setShowComparison] = useState(false);
  const [localResponses, setLocalResponses] = useState<Record<string, { player1?: { choice?: string; choiceLabel?: string; responseText?: string }; player2?: { choice?: string; choiceLabel?: string; responseText?: string } }>>({});
  const currentPlayerName = isCouplesLocal ? playerNames[currentPlayerIndex] : '';

  const analyzeChoice = async (responseText: string) => {
    if (!currentCard) return;
    if (!isPremium) {
      openPaywall();
      return;
    }
    
    setIsAnalyzing(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.error(t('gameplay.signInForInsights'));
        return;
      }

      const { data, error } = await supabase.functions.invoke('analyze-response', {
        body: {
          responseText,
          cardId: currentCard.id,
          questionText: currentCard.text,
          deckId: currentCard.deckId,
          depth: loadAnalysisConfig().depth
        }
      });

      if (error) throw error;

      setCurrentAnalysis({
        text: data.analysis,
        sentiment: data.sentiment,
        themes: data.keyThemes,
        question: currentCard.text
      });
      setShowAnalysisDialog(true);
      setPendingChoice(null);
    } catch (error) {
      console.error('Analysis error:', error);
      toast.error(t('gameplay.failedAnalysis'));
    } finally {
      setIsAnalyzing(false);
    }
  };

  const skipAnalysis = () => {
    setPendingChoice(null);
  };

  useEffect(() => {
    if (sessionId) {
      loadMultiplayerSession();
      const cleanup = subscribeToSession();

      // Adaptive polling: starts at 1s, backs off to 5s when idle, resets on change
      const pollIntervalRef = { current: 1000 };
      let pollTimeout: ReturnType<typeof setTimeout>;
      let cancelled = false;

      const poll = async () => {
        if (cancelled) return;
        const { data } = await supabase
          .from('game_sessions')
          .select('current_card_index')
          .eq('id', sessionId)
          .single();
        if (data) {
          setCurrentIndex(prev => {
            if (data.current_card_index !== prev) {
              const latestCards = cardsRef.current;
              if (latestCards[data.current_card_index]) {
                setCurrentCard(latestCards[data.current_card_index]);
              }
              // Reset to fast polling on change
              pollIntervalRef.current = 1000;
              return data.current_card_index;
            }
            // Back off: increase interval by 1.5x, cap at 5s
            pollIntervalRef.current = Math.min(pollIntervalRef.current * 1.5, 5000);
            return prev;
          });
        }
        if (!cancelled) {
          pollTimeout = setTimeout(poll, pollIntervalRef.current);
        }
      };
      pollTimeout = setTimeout(poll, pollIntervalRef.current);

      return () => {
        cleanup?.();
        cancelled = true;
        clearTimeout(pollTimeout);
      };
    } else {
      loadSoloSession();
    }
    setFavorites(loadFavorites());
  }, [sessionId]);

  const loadSoloSession = async () => {
    setLoading(true);
    const configStr = localStorage.getItem('lq_session_config');
    if (!configStr) {
      navigate('/decks');
      return;
    }
    const config = JSON.parse(configStr);
    const isLocal = config.mode === 'couples_local';
    
    let filteredCards: CardType[];
    
    if (isLocal) {
      // Couples local: load full card set from database
      const deckIds = config.deckIds || ['freaky', 'real_talk', 'love_drunk'];
      const { data: dbCards, error } = await supabase
        .from('cards')
        .select('*')
        .in('deck_id', deckIds)
        .eq('is_active', true);
      
      if (error || !dbCards || dbCards.length === 0) {
        toast.error(t('gameplay.noCards'));
        navigate('/decks');
        return;
      }
      
      const mapped: CardType[] = dbCards.map(card => ({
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
      
      filteredCards = mapped.filter(card => {
        if (config.intensity === 'soft') return card.spice === 'soft';
        if (config.intensity === 'standard') return card.spice === 'soft' || card.spice === 'standard';
        return true;
      });
    } else {
      // Solo mode: use dedicated solo cards
      filteredCards = SOLO_CARDS.filter(card => {
        if (config.intensity === 'soft') return card.spice === 'soft';
        if (config.intensity === 'standard') return card.spice === 'soft' || card.spice === 'standard';
        return true;
      });
    }
    
    if (filteredCards.length === 0) {
      toast.error(t('gameplay.noCardsIntensity'));
      navigate('/decks');
      return;
    }
    
    const shuffled = shuffleCards(filteredCards).slice(0, ROUND_SIZE);
    
    setCards(shuffled);
    cardsRef.current = shuffled;
    setTotalCards(shuffled.length);
    setCurrentCard(shuffled[0]);
    setCurrentIndex(0);
    setLoading(false);
  };

  const loadMultiplayerSession = async () => {
    if (!sessionId) return;
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data: session } = await supabase.from('game_sessions').select('*').eq('id', sessionId).single();
    if (!session) return;

    setIsHost(session.host_id === user.id);
    setCurrentIndex(session.current_card_index);

    const { data: sessionCards } = await supabase
      .from('session_cards')
      .select('card_id, card_order')
      .eq('session_id', sessionId)
      .order('card_order');
    
    if (sessionCards && sessionCards.length > 0) {
      setTotalCards(sessionCards.length);
      
      const cardIds = sessionCards.map(sc => sc.card_id);
      
      const { data: dbCards } = await supabase
        .from('cards')
        .select('*')
        .in('id', cardIds);
      
      if (dbCards) {
        const cardMap = new Map(dbCards.map(c => [c.id, c]));
        
        const orderedCards: CardType[] = sessionCards
          .map(sc => cardMap.get(sc.card_id))
          .filter(Boolean)
          .map(card => ({
            id: card!.id,
            deckId: card!.deck_id as CardType['deckId'],
            subtype: card!.subtype as CardType['subtype'],
            text: card!.text,
            choiceA: card!.choice_a || undefined,
            choiceB: card!.choice_b || undefined,
            spice: card!.spice as CardType['spice'],
            isActive: card!.is_active,
            createdAt: new Date(card!.created_at).getTime()
          }));
        
        setCards(orderedCards);
        cardsRef.current = orderedCards;
        setCurrentCard(orderedCards[session.current_card_index] || null);
      }
    }

    const { data: parts } = await supabase.from('session_participants').select('*').eq('session_id', sessionId);
    if (parts) {
      setParticipants(parts);
      const currentParticipant = parts.find(p => p.user_id === user.id);
      if (currentParticipant?.display_name) {
        setCurrentUserDisplayName(currentParticipant.display_name);
      }
    }
    
    setLoading(false);
    await loadResponses();
  };

  const loadResponses = async () => {
    if (!sessionId || !currentCard) return;
    const { data } = await supabase
      .from('session_responses')
      .select('*')
      .eq('session_id', sessionId)
      .eq('card_id', currentCard.id)
      .order('created_at', { ascending: true });
    if (data) setResponses(data);
  };

  useEffect(() => {
    if (sessionId && currentCard) {
      loadResponses();
    }
  }, [sessionId, currentCard]);

  const subscribeToSession = () => {
    if (!sessionId) return;
    const channel = supabase.channel(`game_${sessionId}`)
      .on('postgres_changes', { 
        event: 'UPDATE', 
        schema: 'public', 
        table: 'game_sessions', 
        filter: `id=eq.${sessionId}` 
      }, (payload) => {
        const newIndex = payload.new.current_card_index;
        setCurrentIndex(newIndex);
        setResponses([]); // Clear old card responses immediately
        // Use cardsRef to always read the latest cards array
        const latestCards = cardsRef.current;
        if (latestCards.length > 0 && latestCards[newIndex]) {
          setCurrentCard(latestCards[newIndex]);
        }
      })
      .on('postgres_changes', { 
        event: 'INSERT', 
        schema: 'public', 
        table: 'session_responses', 
        filter: `session_id=eq.${sessionId}` 
      }, (payload) => {
        // Add response directly to state instead of refetching
        setResponses(prev => {
          // Deduplicate
          if (prev.some(r => r.id === payload.new.id)) return prev;
          return [...prev, payload.new];
        });
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  };

  const handleNext = async () => {
    // Check freemium limit before advancing (solo mode only)
    if (!sessionId) {
      const canProceed = recordCardView();
      if (!canProceed) {
        // Paywall will be shown via shouldShowPaywall state
        return;
      }
    }

    if (sessionId) {
      if (!isHost) {
        toast.error(t('gameplay.hostOnly'));
        return;
      }
      if (currentIndex + 1 >= cards.length) {
        setShowEnd(true);
        return;
      }
      // Trigger flip animation
      setIsFlipping(true);
      setTimeout(async () => {
        await supabase.from('game_sessions').update({ current_card_index: currentIndex + 1 }).eq('id', sessionId);
        setIsFlipping(false);
      }, 300);
    } else {
      const nextIndex = currentIndex + 1;
      
      if (isCouplesLocal) {
        if (currentPlayerIndex === 0) {
          // Player 1 done → pass phone to Player 2 for the SAME card
          setCurrentPlayerIndex(1);
          setShowPassScreen(true);
          // Clear pending choice UI for next player
          setPendingChoice(null);
        } else {
          // Player 2 done → show comparison
          setPendingChoice(null);
          setShowComparison(true);
        }
      } else {
        if (nextIndex < cards.length) {
          // Trigger flip animation
          setIsFlipping(true);
          setTimeout(() => {
            setCurrentCard(cards[nextIndex]);
            setCurrentIndex(nextIndex);
            setIsFlipping(false);
          }, 300);
        } else {
          hapticSuccess();
          setShowEnd(true);
        }
      }
    }
  };

  const [pendingNextIndex, setPendingNextIndex] = useState<number | null>(null);

  const handlePassReady = () => {
    setShowPassScreen(false);
    if (pendingNextIndex !== null) {
      // Advancing to next card (after comparison)
      setIsFlipping(true);
      setTimeout(() => {
        setCurrentCard(cards[pendingNextIndex]);
        setCurrentIndex(pendingNextIndex);
        setIsFlipping(false);
        setPendingNextIndex(null);
      }, 300);
    }
    // Otherwise Player 2 sees the same card — no advance needed
  };

  const handleComparisonContinue = () => {
    setShowComparison(false);
    const nextIndex = currentIndex + 1;
    if (nextIndex < cards.length) {
      // Reset to Player 1 and pass phone
      setCurrentPlayerIndex(0);
      setShowPassScreen(true);
      setPendingNextIndex(nextIndex);
    } else {
      hapticSuccess();
      setShowEnd(true);
    }
  };

  const storeCouplesLocalResponse = (choice?: string, choiceLabel?: string, responseText?: string) => {
    if (!currentCard) return;
    const playerKey = currentPlayerIndex === 0 ? 'player1' : 'player2';
    setLocalResponses(prev => ({
      ...prev,
      [currentCard.id]: {
        ...prev[currentCard.id],
        [playerKey]: { choice, choiceLabel, responseText }
      }
    }));
    saveAnswer({
      cardId: currentCard.id,
      deckId: currentCard.deckId,
      subtype: currentCard.subtype,
      question: currentCard.text,
      answer: responseText || choiceLabel || choice || '',
      playerName: playerNames[currentPlayerIndex],
    });
  };

  // Solo answers are kept for the end-of-round recap and the Couple Report history.
  const recordSoloAnswer = (text: string, choice?: string) => {
    if (!currentCard || sessionId || isCouplesLocal) return;
    setSoloAnswers(prev => ({ ...prev, [currentCard.id]: { choice, text } }));
    saveAnswer({
      cardId: currentCard.id,
      deckId: currentCard.deckId,
      subtype: currentCard.subtype,
      question: currentCard.text,
      answer: text,
    });
  };

  const handleSkip = () => {
    setPendingChoice(null);
    setSkipped(n => n + 1);
    handleNext();
  };

  const canAdvance = sessionId ? isHost : true;

  // Swipe left on the card to pass
  const onSwipeStart = (e: React.TouchEvent) => {
    swipeStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };
  const onSwipeEnd = (e: React.TouchEvent) => {
    const start = swipeStart.current;
    swipeStart.current = null;
    if (!start || !canAdvance) return;
    const dx = e.changedTouches[0].clientX - start.x;
    const dy = e.changedTouches[0].clientY - start.y;
    if (dx < -90 && Math.abs(dy) < 60) {
      hapticTap('medium');
      if (reducedMotion) {
        handleSkip();
      } else {
        setSwipingOut(true);
        setTimeout(() => {
          setSwipingOut(false);
          handleSkip();
        }, 240);
      }
    }
  };

  // Two-device rounds: build the recap from everyone's saved responses.
  useEffect(() => {
    if (!showEnd || !sessionId) return;
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from('session_responses')
        .select('card_id, user_id, choice, response_text, created_at')
        .eq('session_id', sessionId)
        .order('created_at', { ascending: true })
        .limit(1000);
      if (cancelled) return;
      const nameOf = (userId: string) => participants.find(p => p.user_id === userId)?.display_name || 'Player';
      const items: RecapItem[] = cardsRef.current.map(card => {
        const byUser = new Map<string, { name: string; choice?: string; text: string }>();
        for (const r of data ?? []) {
          if (r.card_id !== card.id) continue;
          const label = r.choice === 'A' ? card.choiceA : r.choice === 'B' ? card.choiceB : r.choice;
          byUser.set(r.user_id, {
            name: nameOf(r.user_id),
            choice: r.response_text ? undefined : r.choice || undefined,
            text: r.response_text || label || '',
          });
        }
        return { cardId: card.id, question: card.text, deckId: card.deckId, answers: Array.from(byUser.values()).slice(0, 2) };
      });
      setRemoteRecap(items);
    })();
    return () => { cancelled = true; };
  }, [showEnd, sessionId, participants]);

  const recapItems: RecapItem[] = sessionId
    ? remoteRecap ?? []
    : cards.map(card => {
        if (isCouplesLocal) {
          const r = localResponses[card.id];
          const answers = ([r?.player1, r?.player2] as const)
            .map((resp, i) => resp && {
              name: playerNames[i],
              choice: resp.responseText ? undefined : resp.choice,
              text: resp.responseText || resp.choiceLabel || resp.choice || '',
            })
            .filter((a): a is { name: string; choice: string | undefined; text: string } => !!a && !!a.text);
          return { cardId: card.id, question: card.text, deckId: card.deckId, answers };
        }
        const solo = soloAnswers[card.id];
        return {
          cardId: card.id,
          question: card.text,
          deckId: card.deckId,
          answers: solo ? [{ name: 'You', choice: solo.choice, text: solo.text }] : [],
        };
      });

  const handleFavorite = () => {
    if (!currentCard) return;
    const newFavorites = toggleFavorite(currentCard.id, favorites);
    setFavorites(newFavorites);
    saveFavorites(newFavorites);
    if (newFavorites.includes(currentCard.id)) {
      hapticSuccess();
      setBurst(b => b + 1);
    }
    toast.success(newFavorites.includes(currentCard.id) ? t('gameplay.addedFavorites') : t('gameplay.removedFavorites'));
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-10 h-10 animate-spin text-crimson-glow" />
          <p className="text-muted-foreground font-card text-lg">{t('gameplay.loadingCards')}</p>
        </div>
      </div>
    );
  }

  if (!currentCard) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="glass rounded-2xl p-8 text-center">
          <p className="text-foreground font-card text-xl mb-4">{t('gameplay.noCards')}</p>
          <Button onClick={() => navigate('/decks')} variant="outline">
            {t('gameplay.chooseDecks')}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen px-4 pt-safe pb-safe">
      <AppBackground />
      
      <div className="relative max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-3">
          <Button 
            variant="ghost" 
            onClick={() => setShowExitConfirm(true)}
            className="text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            {t('gameplay.exit')}
          </Button>
          
          {sessionId && (
            <div className="glass px-4 py-2 rounded-full flex items-center gap-2 border border-border/50">
              <Users className="w-4 h-4 text-crimson-glow" />
              <span className="text-sm font-medium">{t('gameplay.players', { count: participants.length })}</span>
            </div>
          )}

          {isCouplesLocal && (
            <div className="glass px-4 py-2 rounded-full flex items-center gap-2 border border-primary/30 bg-primary/5">
              <Users className="w-4 h-4 text-primary" />
              <span className="text-sm font-semibold text-primary">{t('gameplay.playerTurn', { name: currentPlayerName })}</span>
            </div>
          )}
          
          {/* Card counter with free cards indicator */}
          <div className="flex items-center gap-2">
            {/* Free cards remaining indicator (solo mode, non-premium only) */}
            {!sessionId && !isPremium && freeCardsRemaining > 0 && freeCardsRemaining < FREE_CARD_LIMIT && (
              <div className="glass px-3 py-2 rounded-full border border-primary/30 bg-primary/5">
                <span className="text-xs font-medium text-primary">
                  {t('gameplay.freeLeft', { count: freeCardsRemaining })}
                </span>
              </div>
            )}
            
            <div className="glass px-4 py-2 rounded-full border border-border/50">
              <span className="text-sm font-mono text-muted-foreground">
                <span className="text-foreground font-semibold">{currentIndex + 1}</span>
                <span className="mx-1">/</span>
                <span>{totalCards}</span>
              </span>
            </div>
          </div>
        </div>
        
        {/* Progress */}
        <div className="flex items-center gap-3 mb-5">
          <div
            className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={totalCards}
            aria-valuenow={currentIndex + 1}
            aria-label="Round progress"
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-crimson-vivid to-crimson-glow transition-all duration-500"
              style={{ width: `${totalCards ? ((currentIndex + 1) / totalCards) * 100 : 0}%` }}
            />
          </div>
          <button
            type="button"
            onClick={() => setShowEnd(true)}
            className="press btn-ghost-glass h-8 px-3 rounded-full text-xs flex items-center gap-1.5"
          >
            <Flag className="w-3.5 h-3.5" /> Finish
          </button>
        </div>

        {/* Main content */}
        <div className="flex flex-col items-center">
          {/* Loading overlay */}
          {isAnalyzing && (
            <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center">
              <div className="glass rounded-2xl p-8 flex flex-col items-center gap-4">
                <div className="relative">
                  <Loader2 className="w-12 h-12 animate-spin text-crimson-glow" />
                  <Sparkles className="absolute -top-1 -right-1 w-5 h-5 text-gold animate-pulse" />
                </div>
                <p className="text-foreground font-card text-lg">{t('gameplay.analyzingResponse')}</p>
              </div>
            </div>
          )}
          
          {/* Stack the card deals from */}
          <div
            className="relative w-full max-w-2xl"
            onTouchStart={onSwipeStart}
            onTouchEnd={onSwipeEnd}
          >
            <div className="absolute inset-x-6 -bottom-3 top-6 rounded-2xl border border-white/10 bg-white/[0.03]" aria-hidden="true" />
            <div className="absolute inset-x-3 -bottom-1.5 top-3 rounded-2xl border border-white/10 bg-white/[0.05]" aria-hidden="true" />
            <div key={currentCard.id} className={swipingOut ? 'swipe-out relative' : 'deal-in relative'}>
          <GameCard 
            card={currentCard} 
            isFavorite={favorites.includes(currentCard.id)}
            isFlipping={isFlipping}
            onFavorite={handleFavorite}
            onSayItSubmit={async (responseText) => {
              if (sessionId) {
                const { data: { user } } = await supabase.auth.getUser();
                if (!user) return;
                await supabase.from('session_responses').insert({
                  session_id: sessionId,
                  card_id: currentCard.id,
                  user_id: user.id,
                  response_type: 'choice',
                  choice: 'Say it',
                  response_text: responseText
                });
              }
              
              if (isCouplesLocal) {
                storeCouplesLocalResponse('Say it', 'Say it', responseText);
                toast.success(t('gameplay.responseSubmitted'));
                handleNext();
                return;
              }
              
              recordSoloAnswer(responseText, 'Say it');
              const fullResponse = `I chose to say: "${responseText}"`;
              toast.success(t('gameplay.responseSubmitted'));
              setPendingChoice({ choice: 'Say it', responseText: fullResponse, cardSubtype: 'say_sip_strip' });
            }}
            onChoice={async (choice) => {
              if (sessionId) {
                const { data: { user } } = await supabase.auth.getUser();
                if (!user) return;
                await supabase.from('session_responses').insert({
                  session_id: sessionId,
                  card_id: currentCard.id,
                  user_id: user.id,
                  response_type: 'choice',
                  choice: choice
                });
              }
              
              let responseText = '';
              let choiceLabel = '';
              
              if (currentCard.subtype === 'this_or_that') {
                choiceLabel = choice === 'A' ? (currentCard.choiceA || 'A') : (currentCard.choiceB || 'B');
                responseText = `I chose "${choiceLabel}" over "${choice === 'A' ? currentCard.choiceB : currentCard.choiceA}"`;
              } else if (currentCard.subtype === 'say_sip_strip') {
                choiceLabel = choice;
                responseText = `I chose to: ${choice}`;
              } else {
                choiceLabel = choice;
                responseText = `My choice: ${choice}`;
              }
              
              // Store for couples local comparison and auto-advance
              if (isCouplesLocal) {
                storeCouplesLocalResponse(choice, choiceLabel);
                toast.success(t('gameplay.responseSubmitted'));
                handleNext();
                return;
              }
              
              recordSoloAnswer(choiceLabel, choice);
              toast.success(responseText);
              setPendingChoice({ choice, responseText, cardSubtype: currentCard.subtype });
            }}
            responseInputComponent={
              currentCard.subtype === 'open_ended' ? (
                sessionId ? (
                  <MultiplayerResponseInput
                    sessionId={sessionId}
                    cardId={currentCard.id}
                    onResponseSubmitted={loadResponses}
                    onStatusChange={(status) => updateStatus(status, currentUserDisplayName)}
                  />
                ) : (
                  <OpenEndedInput
                    cardId={currentCard.id}
                    questionText={currentCard.text}
                    deckId={currentCard.deckId}
                    couplesMode={isCouplesLocal}
                    canAnalyze={isPremium}
                    onNeedsPro={openPaywall}
                    onAnswered={(text) => recordSoloAnswer(text)}
                    onSubmitOnly={isCouplesLocal ? (text) => {
                      storeCouplesLocalResponse(undefined, undefined, text);
                      toast.success(t('gameplay.responseSubmitted'));
                      handleNext();
                    } : undefined}
                    onAnalysisComplete={(analysis, sentiment, themes) => {
                      setCurrentAnalysis({ text: analysis, sentiment, themes, question: currentCard.text });
                      setShowAnalysisDialog(true);
                    }}
                  />
                )
              ) : undefined
            }
          />
              <HeartBurst burstKey={burst} />
            </div>
          </div>
          <p className="mt-5 text-xs text-muted-foreground sm:hidden">Swipe left to pass</p>
          
          {/* Partner responses (multiplayer) */}
          {sessionId && (
            <div className="mt-6 w-full max-w-2xl">
              <PartnerResponses
                sessionId={sessionId}
                cardId={currentCard.id}
                responses={responses}
                participants={participants}
                presences={presences}
                card={currentCard}
              />
            </div>
          )}
          
          {/* AI Analysis prompt */}
          {pendingChoice && !isCouplesLocal && !sessionId && (
            <div className="mt-6 w-full max-w-2xl animate-slide-up">
              <div className="glass rounded-xl p-6 border border-crimson-vivid/30">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-crimson-vivid/30 to-purple/20 flex items-center justify-center">
                    <Sparkles className="w-5 h-5 text-crimson-glow" />
                  </div>
                  <div>
                    <p className="font-semibold text-foreground">{t('gameplay.wantInsights')}</p>
                    <p className="text-sm text-muted-foreground">{t('gameplay.aiCanAnalyze')}</p>
                  </div>
                </div>
                
                
                <div className="flex gap-3">
                  <Button
                    variant="outline"
                    onClick={skipAnalysis}
                    className="flex-1 border-border/50 hover:border-muted-foreground/50"
                  >
                    {t('gameplay.skip')}
                  </Button>
                  <Button
                    onClick={() => {
                      analyzeChoice(pendingChoice.responseText);
                    }}
                    disabled={false}
                    className="flex-1 bg-gradient-to-r from-crimson-vivid to-crimson-deep hover:from-crimson-glow hover:to-crimson-vivid btn-glow"
                  >
                    <Sparkles className="w-4 h-4 mr-2" />
                    {t('gameplay.getAiInsights')}
                  </Button>
                </div>
              </div>
            </div>
          )}
          
          {/* Next / Skip buttons */}
          <div className="mt-8 flex items-center gap-3">
            <Button 
              onClick={handleSkip} 
              disabled={sessionId ? !isHost : false}
              variant="outline"
              size="lg"
              className="h-14 px-6 text-lg border-border/50 hover:border-muted-foreground/50 text-muted-foreground hover:text-foreground group"
            >
              <SkipForward className="w-5 h-5 mr-2 group-hover:translate-x-0.5 transition-transform" />
              {t('gameplay.skip')}
            </Button>
            <Button 
              onClick={() => handleNext()} 
              disabled={sessionId ? !isHost : false}
              size="lg"
              className="h-14 px-8 text-lg bg-gradient-to-r from-crimson-vivid to-crimson-deep hover:from-crimson-glow hover:to-crimson-vivid btn-glow group"
            >
              {t('gameplay.nextCard')}
              <ChevronRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
            </Button>
          </div>
        </div>
      </div>
      
      <AIAnalysisDialog 
        open={showAnalysisDialog} 
        onOpenChange={setShowAnalysisDialog} 
        analysis={currentAnalysis?.text || ''} 
        question={currentAnalysis?.question}
        sentiment={currentAnalysis?.sentiment}
        keyThemes={currentAnalysis?.themes}
      />
      
      {/* Paywall overlay for free users who've hit the limit */}
      {shouldShowPaywall && (
        <PaywallOverlay cardsViewed={cardsViewed} onClose={() => navigate('/decks')} />
      )}

      {/* Pass the phone overlay for couples local mode */}
      {showPassScreen && (
        <PassThePhone
          nextPlayerName={playerNames[currentPlayerIndex]}
          onReady={handlePassReady}
        />
      )}

      {/* Round comparison overlay for couples local mode */}
      {showComparison && currentCard && (
        <RoundComparison
          key={currentCard.id}
          card={currentCard}
          player1Response={{
            playerName: playerNames[0],
            ...(localResponses[currentCard.id]?.player1 || {})
          }}
          player2Response={{
            playerName: playerNames[1],
            ...(localResponses[currentCard.id]?.player2 || {})
          }}
          onContinue={handleComparisonContinue}
        />
      )}

      {/* End of round */}
      {showEnd && (
        <EndOfGame
          items={recapItems}
          loading={!!sessionId && remoteRecap === null}
          totalCards={Math.min(currentIndex + 1, totalCards)}
          skipped={skipped}
          favorites={cards.filter(c => favorites.includes(c.id)).length}
          deckId={currentCard.deckId}
          onHome={() => navigate('/home')}
          onPlayAgain={() => {
            if (sessionId) {
              navigate('/decks');
              return;
            }
            setShowEnd(false);
            setSkipped(0);
            setSoloAnswers({});
            setLocalResponses({});
            setCurrentPlayerIndex(0);
            setPendingChoice(null);
            loadSoloSession();
          }}
        />
      )}

      {/* Exit confirmation dialog */}
      <AlertDialog open={showExitConfirm} onOpenChange={setShowExitConfirm}>
        <AlertDialogContent className="bg-background border-border">
          <AlertDialogHeader>
            <AlertDialogTitle>{t('gameplay.exitTitle')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('gameplay.exitDesc')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('gameplay.keepPlaying')}</AlertDialogCancel>
            <AlertDialogAction onClick={() => navigate('/home')}>
              {t('gameplay.exitGame')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Gameplay;