import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Copy, Check, Users, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface WaitingRoomProps {
  sessionCode: string;
  sessionId: string;
  isHost: boolean;
  onStart: () => void;
  onCancel: () => void;
}

const WaitingRoom = ({ sessionCode, sessionId, isHost, onStart, onCancel }: WaitingRoomProps) => {
  const [participants, setParticipants] = useState<any[]>([]);
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();
  const { t } = useTranslation();
  const navigate = useNavigate();

  useEffect(() => {
    loadParticipants();

    const channel = supabase
      .channel(`session_${sessionId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'session_participants',
          filter: `session_id=eq.${sessionId}`
        },
        (payload) => {
          // Add new participant directly to state instead of refetching
          setParticipants(prev => [...prev, payload.new]);
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'game_sessions',
          filter: `id=eq.${sessionId}`
        },
        (payload) => {
          // When session status changes to 'active', navigate to gameplay
          if (payload.new.status === 'active') {
            navigate(`/play?session=${sessionId}`);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [sessionId]);

  const loadParticipants = async () => {
    const { data } = await supabase
      .from('session_participants')
      .select('*')
      .eq('session_id', sessionId);
    
    if (data) {
      setParticipants(data);
    }
  };

  const shareCode = () => {
    const message = `I challenge you to a Lovers Quarrel! Are you in?\n\nJoin code: ${sessionCode}`;
    const smsUrl = `sms:?&body=${encodeURIComponent(message)}`;
    
    // Try to open SMS on mobile, fall back to clipboard
    if (/iPhone|iPad|iPod|Android/i.test(navigator.userAgent)) {
      window.open(smsUrl, '_blank');
    } else {
      navigator.clipboard.writeText(message);
    }
    
    setCopied(true);
    toast({
      title: t('waitingRoom.codeReady'),
      description: t('waitingRoom.sharePartner')
    });
    setTimeout(() => setCopied(false), 2000);
  };

  const canStart = participants.length >= 2;

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background/95 to-primary/5 flex items-center justify-center p-4">
      <Card className="w-full max-w-md p-8 space-y-6">
        <div className="text-center">
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
            <Users className="w-8 h-8 text-primary" />
          </div>
          <h2 className="text-2xl font-bold mb-2">{t('waitingRoom.title')}</h2>
          <p className="text-muted-foreground">
            {isHost ? t('waitingRoom.shareCode') : t('waitingRoom.waitingHost')}
          </p>
        </div>

        <Card 
          className="p-6 bg-muted/50 cursor-pointer hover:bg-muted/70 transition-colors"
          onClick={shareCode}
        >
          <div className="text-center">
            <p className="text-sm text-muted-foreground mb-2">{t('waitingRoom.sessionCode')}</p>
            <div className="flex items-center justify-center gap-2">
              <span className="text-3xl font-bold font-mono tracking-wider">{sessionCode}</span>
              <div className="h-8 w-8 flex items-center justify-center">
                {copied ? <Check className="h-5 w-5 text-primary" /> : <Copy className="h-5 w-5 text-muted-foreground" />}
              </div>
            </div>
          </div>
        </Card>

        <div className="space-y-2">
          <p className="text-sm font-medium">{t('waitingRoom.participants', { count: participants.length })}</p>
          <div className="space-y-2">
            {participants.map((p) => (
              <Card key={p.id} className="p-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                    <span className="text-sm font-medium">
                      {p.display_name?.[0]?.toUpperCase() || '?'}
                    </span>
                  </div>
                  <span className="text-sm">{p.display_name || 'Player'}</span>
                </div>
              </Card>
            ))}
            {participants.length < 2 && (
              <Card className="p-3 border-dashed">
                <div className="flex items-center gap-2 opacity-50">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span className="text-sm">{t('waitingRoom.waitingPartner')}</span>
                </div>
              </Card>
            )}
          </div>
        </div>

        <div className="space-y-2">
          {isHost && (
            <Button
              onClick={onStart}
              disabled={!canStart}
              className="w-full"
            >
              {canStart ? t('waitingRoom.startGame') : t('waitingRoom.waitingForPartner')}
            </Button>
          )}
          <Button
            variant="outline"
            onClick={onCancel}
            className="w-full"
          >
            {t('waitingRoom.cancel')}
          </Button>
        </div>
      </Card>
    </div>
  );
};

export default WaitingRoom;
