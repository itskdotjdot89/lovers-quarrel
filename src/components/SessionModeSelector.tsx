import { useTranslation } from 'react-i18next';
import { ChevronRight, Smartphone, User, Users, Zap } from 'lucide-react';

interface SessionModeSelectorProps {
  onSelect: (mode: 'solo' | 'couples' | 'couples_local') => void;
  onTruthOrDare?: () => void;
}

const SessionModeSelector = ({ onSelect, onTruthOrDare }: SessionModeSelectorProps) => {
  const { t } = useTranslation();

  const modes = [
    { id: 'couples_local' as const, icon: Smartphone, title: t('modes.couplesLocal'), desc: t('modes.couplesLocalDesc') },
    { id: 'couples' as const, icon: Users, title: t('modes.couplesRemote'), desc: t('modes.couplesRemoteDesc') },
    { id: 'solo' as const, icon: User, title: t('modes.solo'), desc: t('modes.soloDesc') },
  ];

  return (
    <div className="space-y-4">
      <h1 className="font-display text-3xl text-foreground">{t('modes.choosePlayMode')}</h1>
      {modes.map(({ id, icon: Icon, title, desc }) => (
        <button key={id} type="button" onClick={() => onSelect(id)} className="press glass-card w-full p-6 flex items-center gap-4 text-left">
          <span className="w-14 h-14 rounded-2xl bg-crimson-vivid/20 flex items-center justify-center shrink-0">
            <Icon className="w-7 h-7 text-crimson-glow" />
          </span>
          <span className="flex-1 min-w-0">
            <span className="block font-display text-xl text-foreground">{title}</span>
            <span className="block text-sm text-muted-foreground">{desc}</span>
          </span>
          <ChevronRight className="w-5 h-5 text-muted-foreground shrink-0" />
        </button>
      ))}
      {onTruthOrDare && (
        <button type="button" onClick={onTruthOrDare} className="press glass-card w-full p-6 flex items-center gap-4 text-left">
          <span className="w-14 h-14 rounded-2xl bg-gold/15 flex items-center justify-center shrink-0">
            <Zap className="w-7 h-7 text-gold" />
          </span>
          <span className="flex-1 min-w-0">
            <span className="block font-display text-xl text-foreground">Truth or Dare</span>
            <span className="block text-sm text-muted-foreground">In person or long distance. Four levels of heat.</span>
          </span>
          <ChevronRight className="w-5 h-5 text-muted-foreground shrink-0" />
        </button>
      )}
    </div>
  );
};

export default SessionModeSelector;
