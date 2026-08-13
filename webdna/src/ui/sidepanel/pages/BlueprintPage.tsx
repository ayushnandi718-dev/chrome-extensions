import { Database } from 'lucide-react';
import type { Blueprint } from '../../../shared/types';
import { BlueprintSections } from '../components/BlueprintSections';
import { Empty } from '../components/ui';

export function BlueprintPage({ blueprint }: { blueprint: Blueprint | null }) {
  if (!blueprint) {
    return (
      <Empty
        icon={<Database className="h-5 w-5" />}
        title="No blueprint yet"
        body="Analyze a website first to see its structure, design system, layout, assets and more."
      />
    );
  }
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="text-[13px] font-semibold text-fg">Website DNA</div>
        <div className="text-[11px] text-faint">completeness {blueprint.quality}/100</div>
      </div>
      <BlueprintSections bp={blueprint} />
    </div>
  );
}
