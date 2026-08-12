import type { Report } from '../../../types';
import { Card, ProgressBar, SectionTitle, Stat } from './ui';

export function ReadabilityPanel({
  report,
  onHighlight
}: {
  report: Report;
  onHighlight: (sel: string) => void;
}) {
  const r = report.readability;
  const tone = r.rating === 'Excellent' ? 'good' : r.rating === 'Good' ? 'accent' : 'warn';

  return (
    <Card id="section-readability">
      <SectionTitle
        title="Readability"
        sub={`${r.level} reading level`}
        right={
          <span className={`rounded-lg px-2 py-1 text-[11px] font-semibold ${tone === 'good' ? 'bg-emerald-500/15 text-emerald-300' : tone === 'accent' ? 'bg-accent-500/15 text-accent-300' : 'bg-amber-500/15 text-amber-300'}`}>
            {r.rating}
          </span>
        }
      />
      <div className="mb-3">
        <div className="mb-1 flex justify-between text-[11px] text-white/55">
          <span>Readability score</span>
          <span>{r.score}/100</span>
        </div>
        <ProgressBar value={r.score} tone={tone} />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Stat label="Avg sentence" value={`${r.avgSentenceWords} words`} hint="ideal ~15-20" />
        <Stat label="Long sentences" value={r.longSentences} hint=">30 words" />
        <Stat label="Complex sentences" value={r.complexSentences} />
        <Stat label="Complex words" value={r.complexWords} />
        <Stat label="Avg paragraph" value={`${r.avgParagraphWords} words`} hint="ideal <90" />
        <Stat label="Passive voice est." value={`~${r.passiveEstimate}%`} />
      </div>
      {r.longSentenceSelectors.length > 0 && (
        <button
          type="button"
          onClick={() => onHighlight(r.longSentenceSelectors[0])}
          className="btn-ghost mt-3 w-full px-3 py-1.5 text-[11px]"
        >
          Highlight a long passage
        </button>
      )}
      <p className="mt-2 text-[10px] text-white/30">Readability is a heuristic (grade + counts), not a ranking factor.</p>
    </Card>
  );
}
