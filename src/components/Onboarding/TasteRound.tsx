import { useState } from 'react';
import { Heart, Smartphone } from 'lucide-react';
import HeartBurst from '@/components/app/HeartBurst';
import { DailyCard, DAILY } from '@/data/daily';
import { hapticSuccess } from '@/lib/haptics';

/** The free taste: three gentle cards from the Daily list. */
const TASTE: DailyCard[] = [DAILY[1], DAILY[0], DAILY[15]];

interface TasteRoundProps {
  names: [string, string];
  onDone: () => void;
}

const TasteRound = ({ names, onDone }: TasteRoundProps) => {
  const [index, setIndex] = useState(0);
  const [picks, setPicks] = useState<[string | null, string | null]>([null, null]);
  const [handed, setHanded] = useState(false);
  const [burst, setBurst] = useState(0);
  const card = TASTE[index];
  const both = picks[0] !== null && picks[1] !== null;
  const matched = both && picks[0] === picks[1];
  const picker: 0 | 1 = picks[0] === null ? 0 : 1;

  const next = () => {
    if (index + 1 >= TASTE.length) return onDone();
    setIndex(index + 1);
    setPicks([null, null]);
    setHanded(false);
  };

  const pick = (option: string) => {
    const nextPicks: [string | null, string | null] = picker === 0 ? [option, null] : [picks[0], option];
    setPicks(nextPicks);
    if (picker === 1) {
      hapticSuccess();
      if (nextPicks[0] === nextPicks[1]) setBurst((b) => b + 1);
    }
  };

  return (
    <div className="flex-1 flex flex-col gap-5">
      <div>
        <p className="text-[11px] uppercase tracking-[0.25em] text-crimson-soft text-center mb-2">Free taste · card {index + 1} of {TASTE.length}</p>
        <div className="h-1.5 rounded-full bg-white/10 overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={TASTE.length} aria-valuenow={index + 1} aria-label="Taste round progress">
          <div className="h-full bg-gradient-to-r from-crimson-vivid to-crimson-glow rounded-full transition-all duration-500" style={{ width: `${((index + 1) / TASTE.length) * 100}%` }} />
        </div>
      </div>

      <div className="flex-1 flex flex-col justify-center gap-5">
        <div key={index} className="relative deal-in glass-card p-7 text-center">
          <HeartBurst burstKey={burst} />
          <p className="font-card text-2xl leading-snug text-foreground">{card.q}</p>
        </div>

        {card.t === 'oe' ? (
          <div className="space-y-3 text-center">
            <p className="text-sm text-muted-foreground">Take turns answering out loud. No rush.</p>
            <button type="button" onClick={next} className="press btn-crimson w-full h-14 rounded-2xl text-lg font-semibold">
              {index + 1 >= TASTE.length ? 'We answered' : 'Next card'}
            </button>
          </div>
        ) : both ? (
          <div className="space-y-3 page-enter">
            <div className={`mx-auto w-fit flex items-center gap-2 px-4 py-2 rounded-full font-semibold ${matched ? 'pop-in bg-crimson-vivid/20 border border-crimson-vivid/40 text-foreground' : 'bg-white/5 border border-white/10 text-muted-foreground'}`}>
              {matched ? <><Heart className="w-4 h-4 text-crimson-glow" fill="currentColor" /> You matched!</> : 'Different picks. Talk it out!'}
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[0, 1].map((i) => (
                <div key={i} className="glass-card p-4 text-center">
                  <p className="text-[11px] uppercase tracking-widest text-muted-foreground mb-1">{names[i]}</p>
                  <p className="font-card text-lg text-foreground">{picks[i]}</p>
                </div>
              ))}
            </div>
            <button type="button" onClick={next} className="press btn-crimson w-full h-14 rounded-2xl text-lg font-semibold">
              {index + 1 >= TASTE.length ? 'Finish' : 'Next card'}
            </button>
          </div>
        ) : picker === 1 && !handed ? (
          <div className="glass-card p-6 text-center space-y-3 page-enter">
            <Smartphone className="w-8 h-8 mx-auto text-crimson-glow" />
            <p className="text-muted-foreground font-card text-lg">Pass to</p>
            <p className="font-display text-3xl text-foreground">{names[1]}</p>
            <button type="button" onClick={() => setHanded(true)} className="press btn-crimson w-full h-12 rounded-xl font-semibold">I'm {names[1]}, ready</button>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-center text-sm text-muted-foreground">{names[picker]}, pick in secret</p>
            {[card.a!, card.b!].map((option) => (
              <button key={option} type="button" onClick={() => pick(option)} className="press glass-card w-full py-5 px-4 font-card text-xl text-foreground">
                {option}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default TasteRound;
