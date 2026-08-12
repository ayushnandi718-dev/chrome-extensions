import { useState } from 'react';
import type { Report } from '../../../types';
import { readableJson } from '../../../utils/helpers';
import { Card, SectionTitle } from './ui';

export function SchemaViewer({ report }: { report: Report }) {
  const s = report.schema;
  const [open, setOpen] = useState<string | null>(null);
  const present = s.present.filter((p) => p.found);

  return (
    <Card id="section-schema">
      <SectionTitle
        title="Structured Data"
        sub="JSON-LD detected on the page"
        right={
          present.length > 0 ? (
            <span className="rounded-lg bg-emerald-500/15 px-2 py-1 text-[11px] font-semibold text-emerald-300">
              {present.length} found
            </span>
          ) : undefined
        }
      />
      {s.entries.length === 0 && <div className="text-[11.5px] text-white/40 italic">No JSON-LD structured data detected.</div>}
      <div className="flex flex-wrap gap-1.5">
        {s.present.map((p) => (
          <span
            key={p.type}
            className={`rounded-full border px-2 py-0.5 text-[10.5px] ${p.found ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300' : 'border-white/10 bg-white/[0.04] text-white/35'}`}
          >
            {p.found ? '✓ ' : ''}
            {p.type}
          </span>
        ))}
      </div>
      {s.warnings.length > 0 && (
        <ul className="mt-3 space-y-1">
          {s.warnings.map((w, i) => (
            <li key={i} className="text-[11px] text-amber-300/85">⚠ {w}</li>
          ))}
        </ul>
      )}
      {s.entries.length > 0 && (
        <div className="mt-3 space-y-2">
          {s.entries.map((e, i) => (
            <div key={i} className="overflow-hidden rounded-lg border border-white/10">
              <button
                type="button"
                onClick={() => setOpen(open === e.raw ? null : e.raw)}
                className="flex w-full items-center justify-between bg-white/[0.04] px-2.5 py-1.5 text-left"
                aria-expanded={open === e.raw}
              >
                <span className="font-mono text-[11px] text-accent-300">{e.type || 'JSON-LD'}</span>
                <span className="text-[10px] text-white/40">{open === e.raw ? 'collapse' : 'expand'}</span>
              </button>
              {open === e.raw && (
                <pre className="max-h-56 overflow-auto bg-ink-950/60 px-3 py-2 font-mono text-[10px] leading-relaxed text-emerald-100/80">
                  {readableJson(e.raw)}
                </pre>
              )}
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
