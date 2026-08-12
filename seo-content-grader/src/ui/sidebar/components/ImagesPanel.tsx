import type { Report } from '../../../types';
import { Badge, Card, SectionTitle, Stat } from './ui';

export function ImagesPanel({
  report,
  onHighlight
}: {
  report: Report;
  onHighlight: (sel: string) => void;
}) {
  const imgs = report.images;
  return (
    <Card id="section-images">
      <SectionTitle title="Image SEO" sub={`${imgs.total} image(s) detected`} />
      <div className="grid grid-cols-2 gap-2">
        <Stat label="With alt text" value={`✓ ${imgs.withAlt}`} />
        <Stat label="Missing alt text" value={imgs.missingAlt > 0 ? `⚠ ${imgs.missingAlt}` : 'none'} />
        <Stat label="Descriptive filenames" value={`✓ ${imgs.descriptiveFilename}`} />
        <Stat label="Generic filenames" value={imgs.genericFilename > 0 ? `⚠ ${imgs.genericFilename}` : 'none'} />
        <Stat label="Lazy loading" value={`✓ ${imgs.lazy}`} />
        <Stat label="Not lazy" value={imgs.notLazy > 0 ? `⚠ ${imgs.notLazy}` : 'none'} />
      </div>
      {imgs.problems.length > 0 && (
        <div className="mt-3">
          <div className="mb-1.5 text-[11px] font-medium text-white/60">Problematic images</div>
          <div className="space-y-1.5">
            {imgs.problems.slice(0, 6).map((img, i) => (
              <div key={i} className="flex items-center justify-between gap-2 rounded-lg bg-white/[0.03] border border-white/8 px-2.5 py-1.5">
                <div className="min-w-0">
                  <div className="truncate font-mono text-[10.5px] text-white/60">{img.filename || img.src || '(inline)'}</div>
                  <div className="mt-0.5 flex flex-wrap gap-1">
                    {!img.hasAlt && <Badge tone="warn">no alt</Badge>}
                    {img.genericFilename && <Badge tone="warn">generic name</Badge>}
                    {img.missing && <Badge tone="bad">broken</Badge>}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onHighlight(img.selector)}
                  className="shrink-0 rounded-md border border-accent-500/30 bg-accent-500/10 px-1.5 py-0.5 text-[10px] text-accent-300 hover:bg-accent-500/20"
                >
                  View
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}
