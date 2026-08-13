import type { ReactNode } from 'react';
import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type {
  Blueprint,
  ColorToken,
  DomNode,
  LayoutInfo,
  ResponsiveAnalysis,
  TypographyToken
} from '../../../shared/types';
import { SectionTitle } from './ui';

/* Renders the entire blueprint as a set of collapsible sections. */

export function BlueprintSections({ bp }: { bp: Blueprint }) {
  const [open, setOpen] = useState<Record<string, boolean>>({
    overview: true,
    'design-system': true,
    layout: false,
    components: true,
    responsive: false,
    assets: false,
    interactions: false,
    animations: false,
    technology: false,
    warnings: false
  });
  const toggle = (k: string) => setOpen((o) => ({ ...o, [k]: !o[k] }));

  return (
    <div className="space-y-2">
      <Section title="Overview" open={open.overview} onToggle={() => toggle('overview')}>
        <Overview bp={bp} />
      </Section>
      <Section title="Design System" open={open['design-system']} onToggle={() => toggle('design-system')}>
        <DesignSystem bp={bp} />
      </Section>
      <Section title="Layout" open={open.layout} onToggle={() => toggle('layout')}>
        <LayoutView layout={bp.layout} />
      </Section>
      <Section title="Components" open={open.components} onToggle={() => toggle('components')}>
        <Components bp={bp} />
      </Section>
      <Section title="Responsive" open={open.responsive} onToggle={() => toggle('responsive')}>
        <ResponsiveView r={bp.responsive} />
      </Section>
      <Section title="Assets" open={open.assets} onToggle={() => toggle('assets')}>
        <Assets bp={bp} />
      </Section>
      <Section title="Interactions" open={open.interactions} onToggle={() => toggle('interactions')}>
        <Interactions bp={bp} />
      </Section>
      <Section title="Animations" open={open.animations} onToggle={() => toggle('animations')}>
        <Animations bp={bp} />
      </Section>
      <Section title="Technology" open={open.technology} onToggle={() => toggle('technology')}>
        <Technology bp={bp} />
      </Section>
      {bp.warnings.length > 0 && (
        <Section
          title={`Warnings (${bp.warnings.length})`}
          open={open.warnings}
          onToggle={() => toggle('warnings')}
        >
          <ul className="space-y-1 text-[12px] text-warn">
            {bp.warnings.map((w, i) => (
              <li key={i}>• {w}</li>
            ))}
          </ul>
        </Section>
      )}
    </div>
  );
}

function Section({
  title,
  open,
  onToggle,
  children
}: {
  title: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-bg-1">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between px-3 py-2.5 text-left transition-colors hover:bg-bg-2"
      >
        <span className="text-[12.5px] font-semibold text-fg">{title}</span>
        <ChevronDown className={`h-4 w-4 text-faint transition-transform ${open ? '' : '-rotate-90'}`} />
      </button>
      {open && <div className="border-t border-line px-3 py-3">{children}</div>}
    </div>
  );
}

function Overview({ bp }: { bp: Blueprint }) {
  return (
    <div className="space-y-2 text-[12.5px]">
      <div className="flex items-center justify-between">
        <div className="truncate pr-2 font-medium text-fg">{bp.meta.hostname}</div>
        <Badge>{bp.meta.mode.toUpperCase()}</Badge>
      </div>
      <div className="text-[11.5px] text-faint">
        {bp.meta.viewportWidth}×{bp.meta.viewportWidth && '…'} viewport · scroll {bp.meta.scrollHeight}px ·{' '}
        {bp.meta.lang || 'lang unknown'}
      </div>
      {bp.meta.description && <div className="text-muted">{bp.meta.description.slice(0, 160)}</div>}
      <div className="break-all font-mono text-[11px] text-faint">{bp.meta.url}</div>
    </div>
  );
}

function Badge({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-md border border-accent/20 bg-accent-dim px-1.5 py-0.5 text-[10px] font-medium text-accent-hi">
      {children}
    </span>
  );
}

function DesignSystem({ bp }: { bp: Blueprint }) {
  const ds = bp.designSystem;
  return (
    <div className="space-y-4">
      <div>
        <SectionTitle>
          Colors
          <span className="text-[10px] font-normal normal-case text-faint">{ds.mode}</span>
        </SectionTitle>
        <div className="grid grid-cols-2 gap-1.5">
          {ds.colors.map((c) => (
            <ColorChip key={c.color + c.role} c={c} />
          ))}
          {ds.colors.length === 0 && <div className="col-span-2 text-[12px] text-faint">No colors extracted.</div>}
        </div>
        {ds.gradients.length > 0 && (
          <div className="mt-2">
            <SectionTitle>Gradients</SectionTitle>
            <div className="space-y-1 font-mono text-[10.5px] text-faint">
              {ds.gradients.map((g, i) => (
                <div key={i}>• {g}</div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div>
        <SectionTitle>Typography</SectionTitle>
        <div className="space-y-1.5">
          {ds.typography.map((t, i) => (
            <TypeRow key={i} t={t} />
          ))}
          {ds.typography.length === 0 && <div className="text-[12px] text-faint">No typography extracted.</div>}
        </div>
      </div>

      {(ds.spacing.length > 0 || ds.radius.length > 0 || ds.shadows.length > 0) && (
        <div className="grid grid-cols-3 gap-2">
          {ds.spacing.length > 0 && (
            <TokenCard title="Spacing">
              {ds.spacing.slice(0, 10).map((s, i) => (
                <TokenRow key={i} name={s.value} meta={`×${s.usage}`} />
              ))}
            </TokenCard>
          )}
          {ds.radius.length > 0 && (
            <TokenCard title="Radius">
              {ds.radius.slice(0, 8).map((s, i) => (
                <TokenRow key={i} name={s.value} meta={`×${s.usage}`} />
              ))}
            </TokenCard>
          )}
          {ds.shadows.length > 0 && (
            <TokenCard title="Shadows">
              {ds.shadows.slice(0, 6).map((s, i) => (
                <div key={i} className="font-mono text-[9.5px] leading-snug text-faint">
                  {s.value}
                </div>
              ))}
            </TokenCard>
          )}
        </div>
      )}

      {ds.fonts.length > 0 && (
        <div>
          <SectionTitle>Fonts</SectionTitle>
          <div className="text-[12px] text-muted">
            {ds.fonts.map((f) => `${f.family} (${f.usage})`).join(' · ')}
          </div>
        </div>
      )}
      {ds.containerMaxWidth && (
        <div className="text-[12px] text-muted">Container max-width: ~{ds.containerMaxWidth}px</div>
      )}
    </div>
  );
}

function ColorChip({ c }: { c: ColorToken }) {
  return (
    <div className="flex items-center gap-2 rounded-lg border border-line bg-bg-2 px-2 py-1.5">
      <span className="h-5 w-5 shrink-0 rounded-md border border-white/10" style={{ background: c.color }} />
      <div className="min-w-0">
        <div className="truncate text-[11.5px] font-medium capitalize text-fg">{c.role}</div>
        <div className="font-mono text-[10.5px] text-faint">
          {c.color} {c.usage > 1 && `·×${c.usage}`}
        </div>
      </div>
    </div>
  );
}

function TypeRow({ t }: { t: TypographyToken }) {
  return (
    <div className="rounded-lg border border-line bg-bg-2 px-2.5 py-2">
      <div className="flex items-baseline justify-between">
        <span className="text-[11.5px] font-medium text-fg">{t.role}</span>
        <span className="font-mono text-[10.5px] text-faint">
          {t.sizePx}px/{t.lineHeight}/{t.weight}
          {t.letterSpacing ? ` · ${t.letterSpacing}` : ''}
          {t.transform ? ` · ${t.transform}` : ''}
        </span>
      </div>
      <div className="mt-0.5 truncate text-[11px] text-faint">
        {t.family}
        {t.samples.length > 0 && ` — “${t.samples[0].slice(0, 40)}”`}
      </div>
    </div>
  );
}

function TokenCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-lg border border-line bg-bg-2 p-2">
      <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-faint">{title}</div>
      {children}
    </div>
  );
}

function TokenRow({ name, meta }: { name: string; meta: string }) {
  return (
    <div className="flex items-baseline justify-between gap-1 text-[11px]">
      <span className="truncate font-mono text-muted">{name}</span>
      <span className="shrink-0 text-[10px] text-faint">{meta}</span>
    </div>
  );
}

function LayoutView({ layout }: { layout: LayoutInfo }) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2 text-[12px]">
        <div className="rounded-lg border border-line bg-bg-2 p-2">
          <div className="text-faint">Viewport</div>
          <div className="text-fg">
            {layout.viewport.width}×{layout.viewport.height}
          </div>
        </div>
        <div className="rounded-lg border border-line bg-bg-2 p-2">
          <div className="text-faint">Scroll height</div>
          <div className="text-fg">{layout.scrollHeight}px</div>
        </div>
      </div>
      <div>
        <SectionTitle>Sections in order</SectionTitle>
        <div className="space-y-1">
          {layout.sections.map((s, i) => (
            <div
              key={i}
              className="flex items-center justify-between rounded-lg border border-line bg-bg-2 px-2.5 py-1.5 text-[12px]"
            >
              <span className="font-medium text-fg">{s.role}</span>
              <span className="text-[10.5px] text-faint">
                {s.columns && s.columns > 1 ? `${s.columns}-col · ` : ''}
                {s.padTop ? `pt ${s.padTop}` : ''}
                {s.padBottom ? ` pb ${s.padBottom}` : ''}
                {s.padTop || s.padBottom ? 'px' : ''}
                {s.note ? ` · ${s.note}` : ''}
              </span>
            </div>
          ))}
        </div>
      </div>
      {(layout.sticky.length > 0 || layout.fixed.length > 0) && (
        <div className="grid grid-cols-2 gap-2 text-[11.5px]">
          {layout.sticky.length > 0 && (
            <TokenCard title="Sticky">
              {layout.sticky.map((s, i) => (
                <div key={i} className="mt-1 text-muted">
                  {s.label} · top {s.top ?? 'auto'}
                </div>
              ))}
            </TokenCard>
          )}
          {layout.fixed.length > 0 && (
            <TokenCard title="Fixed">
              {layout.fixed.map((s, i) => (
                <div key={i} className="mt-1 text-muted">
                  {s.label} · z {s.z ?? 'auto'}
                </div>
              ))}
            </TokenCard>
          )}
        </div>
      )}
      {layout.grids.length > 0 && (
        <div>
          <SectionTitle>Grids</SectionTitle>
          {layout.grids.slice(0, 8).map((g, i) => (
            <div key={i} className="text-[11.5px] text-muted">
              {g.sample} — {g.columns} cols, gap {g.gap}px
            </div>
          ))}
        </div>
      )}
      {layout.routes.length > 0 && (
        <div>
          <SectionTitle>Routes</SectionTitle>
          <div className="flex flex-wrap gap-1">
            {layout.routes.map((r, i) => (
              <span key={i} className="rounded-md border border-line bg-bg-2 px-1.5 py-0.5 font-mono text-[10.5px] text-muted">
                {r.href}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function Components({ bp }: { bp: Blueprint }) {
  return (
    <div className="space-y-2">
      <div className="font-mono text-[11px] text-faint">tree.tsx</div>
      <TreeView node={bp.componentTree} depth={0} />
      <div className="pt-2">
        <SectionTitle>Detected component types</SectionTitle>
        <div className="flex flex-wrap gap-1.5">
          {bp.components.slice(0, 18).map((c, i) => (
            <span
              key={i}
              className="inline-flex items-center gap-1 rounded-md border border-accent/20 bg-accent-dim px-1.5 py-0.5 text-[10.5px] font-medium text-accent-hi"
            >
              {c.type} ×{c.count}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function TreeView({ node, depth }: { node: DomNode; depth: number }) {
  const [collapsed, setCollapsed] = useState<Record<number, boolean>>({});
  const nodeCollapsed = collapsed[node.id];
  const count = node.count && node.count > 1 ? ` ×${node.count}` : '';
  const label = node.label ? ` — ${node.label}` : '';
  const children = node.children ?? [];

  return (
    <div>
      <div className="flex items-start font-mono text-[11.5px] text-fg" style={{ paddingLeft: depth * 14 }}>
        {depth > 0 && <span className="mr-1 text-faint">└</span>}
        {children.length > 0 && (
          <button
            type="button"
            onClick={() => setCollapsed((c) => ({ ...c, [node.id]: !c[node.id] }))}
            className="mr-1 w-3 text-faint hover:text-fg"
          >
            {nodeCollapsed ? '▸' : '▾'}
          </button>
        )}
        <span className="text-accent-hi">{node.type}</span>
        <span className="text-faint">
          {count}
          {label}
        </span>
      </div>
      {!nodeCollapsed &&
        children.slice(0, 60).map((c) => <TreeView key={c.id} node={c} depth={depth + 1} />)}
    </div>
  );
}

function ResponsiveView({ r }: { r: ResponsiveAnalysis }) {
  const points = [r.desktop, r.tablet, r.mobile].filter(Boolean) as NonNullable<
    ResponsiveAnalysis['tablet' | 'mobile']
  >[];
  return (
    <div className="space-y-3">
      {r.summary.length > 0 && (
        <div className="rounded-lg border border-good/20 bg-good/5 p-2.5 text-[12px] text-good">
          {r.summary.map((s, i) => (
            <div key={i} className="flex gap-1.5">
              <span>→</span>
              <span>{s}</span>
            </div>
          ))}
        </div>
      )}
      <div className="grid gap-2">
        {points.map((p, i) => (
          <div key={i} className="rounded-lg border border-line bg-bg-2 p-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-semibold text-fg">
                {p.label} · {p.width}px
              </span>
              <span className="text-[11px] text-muted">{p.nav}</span>
            </div>
            {p.overflow && <div className="mt-1 text-[11px] text-bad">⚠ Horizontal overflow</div>}
            {p.headingSizes.length > 0 && (
              <div className="mt-1 text-[11px] text-faint">
                {p.headingSizes.map((h) => `${h.label} ${h.size}px`).join(' · ')}
              </div>
            )}
            {p.hidden.length > 0 && (
              <div className="mt-1 text-[11px] text-warn">
                Hidden: {p.hidden.map((h) => `${h.label} (${h.count})`).join(', ')}
              </div>
            )}
            {p.columns.filter((c) => c.count > 0).length > 0 && (
              <div className="mt-1 text-[11px] text-faint">
                Columns:{' '}
                {p.columns
                  .filter((c) => c.count > 0)
                  .map((c) => `${c.label}: ${c.count}`)
                  .join(' · ')}
              </div>
            )}
            {p.notes.length > 0 && (
              <div className="mt-1 space-y-0.5 text-[11px] text-muted">
                {p.notes.map((n, j) => (
                  <div key={j}>• {n}</div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
      {r.breakpoints.length > 0 && (
        <div className="text-[11.5px] text-faint">Breakpoints: {r.breakpoints.join('px, ')}px</div>
      )}
    </div>
  );
}

function Assets({ bp }: { bp: Blueprint }) {
  return (
    <div className="space-y-1">
      {bp.assets.slice(0, 40).map((a, i) => (
        <div
          key={i}
          className="flex items-center justify-between gap-2 rounded-lg border border-line bg-bg-2 px-2.5 py-1.5 text-[11.5px]"
        >
          <div className="flex min-w-0 items-center gap-2">
            <span
              className={`inline-flex shrink-0 items-center rounded border px-1 text-[9.5px] font-medium ${
                a.reusable ? 'border-good/25 bg-good/10 text-good' : 'border-line bg-bg-3 text-faint'
              }`}
            >
              {a.kind}
            </span>
            <span className="truncate text-muted">{shortUrl(a.url)}</span>
          </div>
          <span className="shrink-0 text-[10.5px] text-faint">
            {a.width ? `${a.width}×${a.height ?? '?'}` : a.type}
          </span>
        </div>
      ))}
      {bp.assets.length === 0 && <div className="text-[12px] text-faint">No external assets detected.</div>}
    </div>
  );
}

function shortUrl(url: string): string {
  const last = url.split('/').pop();
  const clean = (last || url).slice(0, 42);
  return clean || url.slice(0, 42);
}

function Interactions({ bp }: { bp: Blueprint }) {
  return (
    <div className="space-y-1.5">
      {bp.interactions.map((it, i) => (
        <div key={i} className="rounded-lg border border-line bg-bg-2 p-2.5 text-[12px]">
          <div className="font-medium capitalize text-accent-hi">{it.kind}</div>
          <div className="break-words text-fg">{it.element}</div>
          {it.details.map((d, j) => (
            <div key={j} className="text-[11.5px] text-faint">
              • {d}
            </div>
          ))}
        </div>
      ))}
      {bp.interactions.length === 0 && <div className="text-[12px] text-faint">No interactions detected.</div>}
    </div>
  );
}

function Animations({ bp }: { bp: Blueprint }) {
  return (
    <div className="space-y-1.5">
      {bp.animations.slice(0, 12).map((a, i) => (
        <div key={i} className="rounded-lg border border-line bg-bg-2 p-2.5 text-[12px]">
          <div className="font-mono text-[11px] text-accent-hi">{a.element}</div>
          <div className="text-fg">
            {a.kind}: {a.property}
          </div>
          {(a.duration || a.easing) && (
            <div className="text-[11px] text-faint">
              {a.duration ? `${Math.round(a.duration)}ms` : ''}
              {a.easing ? ` · ${a.easing}` : ''}
            </div>
          )}
        </div>
      ))}
      {bp.animations.length === 0 && <div className="text-[12px] text-faint">No animations detected.</div>}
    </div>
  );
}

function Technology({ bp }: { bp: Blueprint }) {
  return (
    <div className="space-y-2">
      {bp.technology.map((t, i) => (
        <div key={i} className="rounded-lg border border-line bg-bg-2 p-2.5">
          <div className="flex items-center justify-between text-[12px]">
            <span className="font-medium text-fg">{t.name}</span>
            <span className="text-faint">
              {t.category} · {t.confidence}%
            </span>
          </div>
          <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-bg-3">
            <div className="h-full rounded-full bg-accent" style={{ width: `${t.confidence}%` }} />
          </div>
        </div>
      ))}
      {bp.technology.length === 0 && (
        <div className="text-[12px] text-faint">Framework: Unknown — no reliable signals found.</div>
      )}
    </div>
  );
}
