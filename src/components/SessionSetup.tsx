import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Copy, Check } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface SessionSetupProps {
  onCreateSession: () => void;
  onJoinSession: (code: string) => void;
  onBack: () => void;
  isCreating?: boolean;
}

const SessionSetup = ({ onCreateSession, onJoinSession, onBack, isCreating }: SessionSetupProps) => {
  const [joinCode, setJoinCode] = useState('');
  const { toast } = useToast();
  const { t } = useTranslation();

  const handleJoin = () => {
    if (joinCode.length === 6) {
      onJoinSession(joinCode.toUpperCase());
    } else {
      toast({
        title: t('session.invalidCode'),
        description: t('session.invalidCodeDesc'),
        variant: "destructive"
      });
    }
  };

  return (
    <div className="space-y-6">
      <Button variant="ghost" onClick={onBack} className="mb-4">
        {t('session.back')}
      </Button>

      <Card className="glass-card border-0 p-6 space-y-4">
        <div>
          <h3 className="font-semibold text-lg mb-2">{t('session.createNew')}</h3>
          <p className="text-sm text-muted-foreground mb-4">
            {t('session.createNewDesc')}
          </p>
          <Button onClick={onCreateSession} className="w-full" disabled={isCreating}>
            {isCreating ? t('session.creatingSession') : t('session.createSession')}
          </Button>
        </div>
      </Card>

      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="px-2 text-muted-foreground">{t('session.or')}</span>
        </div>
      </div>

      <Card className="glass-card border-0 p-6 space-y-4">
        <div>
          <h3 className="font-semibold text-lg mb-2">{t('session.joinExisting')}</h3>
          <p className="text-sm text-muted-foreground mb-4">
            {t('session.joinExistingDesc')}
          </p>
          <div className="space-y-3">
            <Input
              placeholder={t('session.enterCode')}
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              maxLength={6}
              className="text-center text-lg tracking-wider font-mono"
            />
            <Button onClick={handleJoin} className="w-full" disabled={joinCode.length !== 6}>
              {t('session.joinSession')}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default SessionSetup;
