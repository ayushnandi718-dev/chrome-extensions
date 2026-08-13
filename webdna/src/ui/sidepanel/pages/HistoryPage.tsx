import { useEffect, useState } from 'react';
import { Copy, FilePlus2, FolderOpen, Trash2 } from 'lucide-react';
import type { HistoryEntry } from '../../../shared/types';
import { deleteHistoryEntry, duplicateHistoryEntry, updateHistoryEntry } from '../lib/storage';
import { copyText, formatDateShort } from '../lib/format';
import { Badge, Button, Empty, IconButton } from '../components/ui';

export function HistoryPage({
  entries,
  onRefresh,
  onOpen,
  onPrompt
}: {
  entries: HistoryEntry[];
  onRefresh: () => void;
  onOpen: (id: string) => void;
  onPrompt: (id: string) => void;
}) {
  const [renaming, setRenaming] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (renaming) {
      const e = entries.find((x) => x.id === renaming);
      setName(e?.name ?? '');
    }
  }, [renaming, entries]);

  if (entries.length === 0) {
    return (
      <Empty
        icon={<FolderOpen className="h-5 w-5" />}
        title="No analyses yet"
        body="Every website you analyze is saved here so you can reopen it, copy its prompt or compare later versions."
      />
    );
  }

  const commitRename = async (id: string, raw: string) => {
    await updateHistoryEntry(id, { name: raw.trim() || (entries.find((x) => x.id === id)?.name ?? '') });
    onRefresh();
    setRenaming(null);
  };

  return (
    <div className="flex flex-col gap-2">
      {entries.map((e) => (
        <div key={e.id} className="rounded-xl border border-line bg-bg-1 p-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              {renaming === e.id ? (
                <input
                  autoFocus
                  value={name}
                  onChange={(ev) => setName(ev.target.value)}
                  onKeyDown={(ev) => {
                    if (ev.key === 'Enter') void commitRename(e.id, name);
                    if (ev.key === 'Escape') setRenaming(null);
                  }}
                  onBlur={() => void commitRename(e.id, name)}
                  className="w-full rounded-md border border-accent/40 bg-bg-0 px-2 py-1 text-[12.5px] text-fg focus:outline-none"
                />
              ) : (
                <button
                  type="button"
                  onClick={() => onOpen(e.id)}
                  className="truncate text-[13px] font-semibold text-fg hover:text-accent-hi"
                >
                  {e.name}
                </button>
              )}
              <div className="mt-0.5 text-[11px] text-faint">
                {formatDateShort(e.savedAt)} · {e.blueprint.meta.mode} analysis · {e.blueprint.quality}% completeness
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-0.5">
              <IconButton title="Rename" onClick={() => setRenaming(e.id)}>
                <span className="text-[11px]">✎</span>
              </IconButton>
              <IconButton
                title="Copy prompt"
                onClick={async () => {
                  if (e.prompt) {
                    await copyText(e.prompt);
                    setCopiedId(e.id);
                    setTimeout(() => setCopiedId(null), 1500);
                  }
                }}
              >
                {copiedId === e.id ? <span className="text-good">✓</span> : <Copy className="h-3.5 w-3.5" />}
              </IconButton>
              <IconButton
                title="Duplicate"
                onClick={async () => {
                  await duplicateHistoryEntry(e.id);
                  onRefresh();
                }}
              >
                <FilePlus2 className="h-3.5 w-3.5" />
              </IconButton>
              <IconButton
                title="Delete"
                onClick={async () => {
                  await deleteHistoryEntry(e.id);
                  onRefresh();
                }}
              >
                <Trash2 className="h-3.5 w-3.5 text-bad/70" />
              </IconButton>
            </div>
          </div>
          <div className="mt-2 flex items-center gap-2">
            <Badge tone="neutral">{e.blueprint.designSystem.mode}</Badge>
            <Badge tone="neutral">{e.blueprint.layout.viewport.width}px</Badge>
            {e.prompt && <Badge tone="good">prompt saved</Badge>}
            <Button
              variant="ghost"
              className="ml-auto px-2 py-0.5 text-[11px]"
              onClick={() => onPrompt(e.id)}
              disabled={!e.prompt}
            >
              Prompt
            </Button>
            <Button variant="ghost" className="px-2 py-0.5 text-[11px]" onClick={() => onOpen(e.id)}>
              Open
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}
