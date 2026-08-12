import type { Report } from '../../../types';
import { ScoreRing } from './ScoreRing';
import { Checklist } from './Checklist';
import { ContentPanel } from './ContentPanel';
import { KeywordPanel } from './KeywordPanel';
import { IntentPanel } from './IntentPanel';
import { TitleMeta } from './TitleMeta';
import { HeadingsTree } from './HeadingsTree';
import { ReadabilityPanel } from './ReadabilityPanel';
import { LinksPanel } from './LinksPanel';
import { ImagesPanel } from './ImagesPanel';
import { TechnicalPanel } from './TechnicalPanel';
import { SchemaViewer } from './SchemaViewer';
import { GapsPanel } from './GapsPanel';
import { AiAssistant } from './AiAssistant';
import type { Settings } from '../../../types';
import { Card, SectionTitle } from './ui';

const CATEGORIES: { label: string; key: keyof Report['scores']['categories']; anchor: string }[] = [
  { label: 'Content', key: 'content', anchor: 'section-content' },
  { label: 'Keywords', key: 'keywords', anchor: 'section-keywords' },
  { label: 'Readability', key: 'readability', anchor: 'section-readability' },
  { label: 'On-Page SEO', key: 'onpage', anchor: 'section-title' },
  { label: 'Technical', key: 'technical', anchor: 'section-technical' }
];

export function Dashboard({
  report,
  settings,
  onHighlight,
  highlightAutoReturn
}: {
  report: Report;
  settings: Settings;
  onHighlight: (selector: string) => void;
  highlightAutoReturn: boolean;
}) {
  const scrollTo = (anchor: string) => {
    document.getElementById(anchor)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleHighlight = (selector: string) => onHighlight(selector);

  return (
    <div className="space-y-3 pb-6">
      <div className="flex justify-center pt-6 pb-2">
        <ScoreRing score={report.scores.overall} label={report.scores.label} delta={report.scores.delta} />
      </div>

      <Card className="p-3">
        <div className="mb-2 text-[10px] uppercase tracking-widest text-white/40">Category scores</div>
        <div className="grid grid-cols-5 gap-1.5">
          {CATEGORIES.map((c) => {
            const v = report.scores.categories[c.key];
            return (
              <button
                key={c.key}
                type="button"
                onClick={() => scrollTo(c.anchor)}
                className="group rounded-xl bg-white/[0.04] px-1 py-2 text-center hover:bg-accent-500/10"
                title={`Open ${c.label} analysis`}
              >
                <div className={`text-[15px] font-bold ${v >= 80 ? 'text-emerald-400' : v >= 60 ? 'text-accent-400' : v >= 40 ? 'text-amber-400' : 'text-rose-400'}`}>
                  {v}
                </div>
                <div className="mt-0.5 text-[9px] text-white/45 group-hover:text-accent-300">{c.label}</div>
              </button>
            );
          })}
        </div>
      </Card>

      <Card>
        <SectionTitle title="Action Checklist" sub="What to do next, in priority order" />
        <Checklist
          critical={report.checklist.critical}
          improvements={report.checklist.improvements}
          passed={report.checklist.passed}
          onHighlight={handleHighlight}
        />
      </Card>

      <ContentPanel report={report} />
      <KeywordPanel report={report} />
      <IntentPanel report={report} />
      <TitleMeta report={report} settings={settings} onHighlight={handleHighlight} />
      <HeadingsTree report={report} onHighlight={handleHighlight} />
      <ReadabilityPanel report={report} onHighlight={handleHighlight} />
      <LinksPanel report={report} />
      <ImagesPanel report={report} onHighlight={handleHighlight} />
      <TechnicalPanel report={report} />
      <SchemaViewer report={report} />
      <GapsPanel report={report} />
      <AiAssistant report={report} settings={settings} />

      <div className="px-2 text-center text-[10px] text-white/25">
        SEO Content Score is a heuristic estimate — not an official Google ranking score.
      </div>
    </div>
  );
}
