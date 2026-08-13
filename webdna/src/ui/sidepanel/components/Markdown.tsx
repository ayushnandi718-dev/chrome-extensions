import type { ReactNode } from 'react';

/* A tiny safe markdown renderer: headings, lists, tables, code blocks,
 * inline code, bold/italic, quotes, rules. No dangerouslySetInnerHTML. */

export function Markdown({ text }: { text: string }) {
  const lines = text.split('\n');
  const out: ReactNode[] = [];
  let i = 0;
  let key = 0;

  while (i < lines.length) {
    const line = lines[i];

    const fence = line.match(/^```(\w*)\s*$/);
    if (fence) {
      const lang = fence[1];
      const buf: string[] = [];
      i++;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) {
        buf.push(lines[i]);
        i++;
      }
      i++; // closing fence
      out.push(
        <pre
          key={key++}
          className="overflow-x-auto rounded-lg border border-line bg-bg-0 p-2.5 font-mono text-[11.5px] leading-relaxed text-fg"
        >
          <code data-lang={lang}>{buf.join('\n')}</code>
        </pre>
      );
      continue;
    }

    const table =
      line.trim().startsWith('|') && i + 1 < lines.length && /^\|?[\s:\-|]+\|?\s*$/.test(lines[i + 1]);
    if (table) {
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        const cells = lines[i]
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((c) => c.trim());
        rows.push(cells);
        i++;
      }
      const header = rows[0] ?? [];
      const body = rows.slice(2);
      out.push(
        <div key={key++} className="overflow-x-auto rounded-lg border border-line">
          <table className="w-full border-collapse text-[11.5px]">
            <thead className="bg-bg-2 text-muted">
              <tr>
                {header.map((cell, ci) => (
                  <th key={ci} className="border-b border-line px-2 py-1.5 text-left font-medium">
                    {inline(cell, key++)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {body.map((row, ri) => (
                <tr key={ri} className="odd:bg-bg-1">
                  {row.map((cell, ci) => (
                    <td key={ci} className="border-b border-line/60 px-2 py-1.5 align-top">
                      {inline(cell, key++)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    if (!line.trim()) {
      i++;
      continue;
    }

    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      const level = heading[1].length;
      const sizes: Record<number, string> = {
        1: 'text-[16px] font-semibold mt-3',
        2: 'text-[14px] font-semibold mt-3',
        3: 'text-[13px] font-semibold mt-2',
        4: 'text-[12.5px] font-semibold mt-2',
        5: 'text-[12px] font-semibold mt-2',
        6: 'text-[12px] font-semibold mt-2'
      };
      out.push(
        <div key={key++} className={`${sizes[level]} text-fg first:mt-0`}>
          {inline(heading[2], key++)}
        </div>
      );
      i++;
      continue;
    }

    if (/^---+$/.test(line) || /^\*\*\*+$/.test(line)) {
      out.push(<hr key={key++} className="my-3 border-line" />);
      i++;
      continue;
    }

    if (/^>\s?/.test(line)) {
      const buf: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) {
        buf.push(lines[i].replace(/^>\s?/, ''));
        i++;
      }
      out.push(
        <blockquote
          key={key++}
          className="border-l-2 border-accent/50 pl-2.5 text-[12.5px] italic text-muted"
        >
          {inline(buf.join(' '), key++)}
        </blockquote>
      );
      continue;
    }

    const ul = line.match(/^\s*[-*]\s+(.*)$/);
    if (ul) {
      const items: string[] = [];
      while (i < lines.length) {
        const m = lines[i].match(/^\s*[-*]\s+(.*)$/);
        if (!m) break;
        items.push(m[1]);
        i++;
      }
      out.push(
        <ul key={key++} className="my-1 space-y-0.5 pl-4 text-[12.5px] text-fg">
          {items.map((it, ii) => (
            <li key={ii} className="list-disc pl-1">
              {inline(it, key++)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    const ol = line.match(/^\s*\d+\.\s+(.*)$/);
    if (ol) {
      const items: string[] = [];
      while (i < lines.length) {
        const m = lines[i].match(/^\s*\d+\.\s+(.*)$/);
        if (!m) break;
        items.push(m[1]);
        i++;
      }
      out.push(
        <ol key={key++} className="my-1 space-y-0.5 pl-4 text-[12.5px] text-fg">
          {items.map((it, ii) => (
            <li key={ii} className="list-decimal pl-1">
              {inline(it, key++)}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    out.push(
      <p key={key++} className="my-1 text-[12.5px] leading-relaxed text-fg">
        {inline(line, key++)}
      </p>
    );
    i++;
  }

  return <div className="space-y-1">{out}</div>;
}

function inline(text: string, keyBase: number): ReactNode[] {
  const parts: ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*|\[([^\]]+)\]\(([^)]+)\))/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = keyBase * 100;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    const tok = m[0];
    if (tok.startsWith('**')) {
      parts.push(
        <strong key={k++} className="font-semibold">
          {tok.slice(2, -2)}
        </strong>
      );
    } else if (tok.startsWith('`')) {
      parts.push(
        <code key={k++} className="rounded bg-bg-3 px-1 py-0.5 font-mono text-[11px] text-accent-hi">
          {tok.slice(1, -1)}
        </code>
      );
    } else if (tok.startsWith('*')) {
      parts.push(
        <em key={k++} className="italic">
          {tok.slice(1, -1)}
        </em>
      );
    } else {
      const lm = tok.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (lm)
        parts.push(
          <a
            key={k++}
            href={lm[2]}
            className="text-accent-hi underline decoration-accent/40 underline-offset-2"
          >
            {lm[1]}
          </a>
        );
      else parts.push(tok);
    }
    last = m.index + tok.length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}
