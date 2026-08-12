import type { HeadingNode, Report } from '../../../types';
import { Badge, Card, SectionTitle } from './ui';

function Tree({ nodes, onHighlight }: { nodes: HeadingNode[]; onHighlight: (sel: string) => void }) {
  const roots = nodes.filter((n) => n.level === 1);
  const nonH1 = nodes.filter((n) => n.level > 1);

  const renderItem = (n: HeadingNode) => {
    const children = nonH1.filter((c) => c.level === n.level + 1);
    const childKeys = new Set(children.map((c) => nonH1.indexOf(c)));
    return (
      <div key={`${n.tag}-${n.selector}`}>
        <div className="group flex items-center gap-2 rounded-md px-1.5 py-0.5 hover:bg-white/5">
          <span className="w-8 shrink-0 font-mono text-[10px] text-accent-400">{n.tag}</span>
          <button
            type="button"
            onClick={() => onHighlight(n.selector)}
            className="truncate text-[11px] text-white/75 hover:text-accent-300"
            title="View on page"
          >
            {n.text || <span className="italic text-white/30">(empty)</span>}
          </button>
        </div>
        {children.length > 0 && (
          <div className="ml-4 border-l border-white/10 pl-2">
            {children.map((c) => renderItem(c))}
          </div>
        )}
      </div>
    );
  };

  const heads = roots.length ? roots : nonH1.filter((n) => n.level === 2);
  return (
    <div className="space-y-0.5">
      {heads.length === 0 && <div className="text-[11px] text-white/35 italic">No headings detected.</div>}
      {heads.map(renderItem)}
    </div>
  );
}

export function HeadingsTree({
  report,
  onHighlight
}: {
  report: Report;
  onHighlight: (sel: string) => void;
}) {
  const h = report.headings;
  const flags: { tone: 'bad' | 'warn' | 'good'; text: string }[] = [];
  if (h.missingH1) flags.push({ tone: 'bad', text: 'Missing H1' });
  if (h.multipleH1) flags.push({ tone: 'warn', text: 'Multiple H1s' });
  if (h.emptyCount) flags.push({ tone: 'warn', text: `${h.emptyCount} empty` });
  if (h.genericCount) flags.push({ tone: 'warn', text: `${h.genericCount} generic` });
  if (h.brokenHierarchy) flags.push({ tone: 'warn', text: 'Broken hierarchy' });
  if (!h.missingH1 && !h.multipleH1) flags.push({ tone: 'good', text: 'Single H1' });

  return (
    <Card id="section-headings">
      <SectionTitle title="Heading Structure" sub="Outline of the page" />
      <div className="mb-3 flex flex-wrap gap-1.5">
        {flags.map((f) => (
          <Badge key={f.text} tone={f.tone}>{f.text}</Badge>
        ))}
      </div>
      <div className="rounded-xl border border-white/8 bg-white/[0.02] p-2">
        <Tree nodes={h.nodes} onHighlight={onHighlight} />
      </div>
      {h.issues.length > 0 && (
        <ul className="mt-3 space-y-1">
          {h.issues.map((i, idx) => (
            <li key={idx} className="flex gap-1.5 text-[11px] text-amber-300/85">
              <span>⚠</span> {i}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
