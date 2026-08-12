import type { Report } from '../../../types';
import { formatNumber } from '../../../utils/helpers';
import { Card, ProgressBar, SectionTitle, Stat } from './ui';

export function ContentPanel({ report }: { report: Report }) {
  const c = report.content;
  const q = report.contentQuality;
  const qualities = [
    ['Depth', q.depth],
    ['Structure', q.structure],
    ['Readability', q.readability],
    ['Topical coverage', q.topical],
    ['Repetition', q.repetition],
    ['Usefulness', q.usefulness]
  ] as const;

  return (
    <Card id="section-content">
      <SectionTitle title="Content Analysis" sub="Heuristic estimates of body text" />
      <div className="grid grid-cols-2 gap-2">
        <Stat label="Words" value={formatNumber(c.words)} />
        <Stat label="Characters" value={formatNumber(c.characters)} />
        <Stat label="Reading time" value={`${c.readingTimeMin} min`} />
        <Stat label="Paragraphs" value={formatNumber(c.paragraphs)} />
        <Stat label="Headings" value={formatNumber(c.headings)} />
        <Stat label="Images" value={formatNumber(c.images)} />
        <Stat label="Links" value={formatNumber(c.links)} />
        <Stat label="Sentences" value={formatNumber(c.sentences)} />
      </div>

      <div className="mt-4">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[11px] font-medium text-white/60">Quality assessment</span>
          <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${q.label === 'Excellent' ? 'bg-emerald-500/15 text-emerald-300' : q.label === 'Good' ? 'bg-accent-500/15 text-accent-300' : 'bg-amber-500/15 text-amber-300'}`}>
            {q.label}
          </span>
        </div>
        <div className="space-y-2">
          {qualities.map(([label, value]) => (
            <div key={label}>
              <div className="mb-0.5 flex justify-between text-[10.5px] text-white/50">
                <span>{label}</span>
                <span>{value}</span>
              </div>
              <ProgressBar value={value} tone={value >= 80 ? 'good' : value >= 60 ? 'accent' : 'warn'} />
            </div>
          ))}
        </div>
      </div>

      {q.notes.length > 0 && (
        <ul className="mt-3 space-y-1">
          {q.notes.map((n, i) => (
            <li key={i} className="flex gap-1.5 text-[11px] text-white/50">
              <span className="text-accent-400">·</span>
              {n}
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-[10px] text-white/30">
        Word counts, reading time and quality signals are estimated from the main content block only.
      </p>
    </Card>
  );
}
