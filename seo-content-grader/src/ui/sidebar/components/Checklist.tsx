import type { Recommendation } from '../../../types';
import { Collapsible, SeverityDot } from './ui';

export function Checklist({
  critical,
  improvements,
  passed,
  onHighlight
}: {
  critical: Recommendation[];
  improvements: Recommendation[];
  passed: Recommendation[];
  onHighlight: (selector: string) => void;
}) {
  return (
    <div className="space-y-3">
      <ChecklistGroup
        title={`Critical${critical.length ? ` (${critical.length})` : ''}`}
        items={critical}
        onHighlight={onHighlight}
        defaultOpen
      />
      <ChecklistGroup
        title={`Improvements${improvements.length ? ` (${improvements.length})` : ''}`}
        items={improvements}
        onHighlight={onHighlight}
      />
      <ChecklistGroup title={`Passed (${passed.length})`} items={passed} onHighlight={onHighlight} />
    </div>
  );
}

function ChecklistGroup({
  title,
  items,
  onHighlight,
  defaultOpen
}: {
  title: string;
  items: Recommendation[];
  onHighlight: (selector: string) => void;
  defaultOpen?: boolean;
}) {
  return (
    <Collapsible title={title} defaultOpen={defaultOpen}>
      <div className="space-y-2.5">
        {items.length === 0 && <div className="text-[11.5px] text-white/40 py-1">Nothing here.</div>}
        {items.map((item) => (
          <div key={item.id} className="rounded-xl border border-white/8 bg-white/[0.03] p-3">
            <div className="flex items-start gap-2">
              <span className="mt-0.5 shrink-0">
                <SeverityDot severity={item.severity} />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[12px] font-semibold text-white/90">{item.title}</span>
                  {item.selector && item.action === 'highlight' && (
                    <button
                      type="button"
                      onClick={() => onHighlight(item.selector!)}
                      className="rounded-md border border-accent-500/30 bg-accent-500/10 px-1.5 py-0.5 text-[10px] font-medium text-accent-300 hover:bg-accent-500/20"
                    >
                      View on page
                    </button>
                  )}
                </div>
                <div className="mt-1.5 space-y-1 text-[11px] leading-relaxed text-white/55">
                  <p>
                    <span className="text-white/35 font-medium">What: </span>
                    {item.what}
                  </p>
                  <p>
                    <span className="text-white/35 font-medium">Why: </span>
                    {item.why}
                  </p>
                  <p>
                    <span className="text-white/35 font-medium">How: </span>
                    <span className="text-accent-300/90">{item.how}</span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </Collapsible>
  );
}
