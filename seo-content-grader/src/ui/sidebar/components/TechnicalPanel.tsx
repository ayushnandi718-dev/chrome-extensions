import type { Report, TechCheckStatus } from '../../../types';
import { Card, SectionTitle } from './ui';

const ICONS: Record<TechCheckStatus, string> = {
  pass: '✓',
  warn: '⚠',
  fail: '✕',
  na: '–'
};

const TONES: Record<TechCheckStatus, string> = {
  pass: 'text-emerald-400',
  warn: 'text-amber-400',
  fail: 'text-rose-400',
  na: 'text-white/30'
};

export function TechnicalPanel({ report }: { report: Report }) {
  const t = report.technical;
  const passCount = t.checks.filter((c) => c.status === 'pass').length;
  return (
    <Card id="section-technical">
      <SectionTitle
        title="Technical SEO"
        sub="Lightweight client-side checks"
        right={
          <span className="rounded-lg bg-white/8 px-2 py-1 text-[11px] font-semibold text-white/85">
            {passCount}/{t.checks.length}
          </span>
        }
      />
      <div className="space-y-1.5">
        {t.checks.map((c) => (
          <div key={c.id} className="rounded-lg bg-white/[0.03] px-2.5 py-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-[11.5px] text-white/75">
                <span className={`text-[12px] ${TONES[c.status]}`}>{ICONS[c.status]}</span>
                {c.label}
              </span>
              <span className="max-w-[45%] truncate font-mono text-[10px] text-white/40" title={c.value}>
                {c.value || c.status.toUpperCase()}
              </span>
            </div>
            {c.note && <div className="mt-0.5 pl-5 text-[10px] text-white/35">{c.note}</div>}
          </div>
        ))}
      </div>
      {t.robotsInfo && (
        <p className="mt-2 text-[10px] text-white/35">robots.txt: {t.robotsInfo}</p>
      )}
      {t.sitemapInfo && <p className="text-[10px] text-white/35">sitemap: {t.sitemapInfo}</p>}
      <p className="mt-2 text-[10px] text-white/30">{t.legacyNote}</p>
    </Card>
  );
}
