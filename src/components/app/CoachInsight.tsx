import { Sparkles } from 'lucide-react';
import type { CoachResult } from '@/lib/coach';

/** Coach output: one-word tag line, THEMES, insight paragraphs, then "Try this:". */
const CoachInsight = ({ result }: { result: CoachResult }) => (
  <div className="glass-card p-5 text-left space-y-4 animate-fade-in">
    <div className="flex items-center gap-2">
      <Sparkles className="w-4 h-4 text-crimson-glow" />
      <span className="font-display text-xl text-foreground capitalize">{result.tag}</span>
    </div>
    {result.themes.length > 0 && (
      <div>
        <p className="text-[11px] tracking-[0.2em] text-muted-foreground mb-2">THEMES</p>
        <div className="flex flex-wrap gap-2">
          {result.themes.map((theme) => (
            <span key={theme} className="chip chip-on px-3 py-1 text-xs">{theme}</span>
          ))}
        </div>
      </div>
    )}
    <div className="space-y-3">
      {result.sections.map((section, i) => (
        <div key={i}>
          {section.heading && <p className="text-sm font-semibold text-crimson-soft mb-1">{section.heading}</p>}
          <p className="font-card text-lg leading-relaxed text-foreground/90">{section.body}</p>
        </div>
      ))}
    </div>
    {result.tryThis && (
      <div className="rounded-xl border border-crimson-vivid/30 bg-crimson-vivid/10 p-3">
        <p className="text-sm text-foreground">
          <span className="font-semibold text-crimson-glow">Try this: </span>
          {result.tryThis}
        </p>
      </div>
    )}
  </div>
);

export default CoachInsight;
