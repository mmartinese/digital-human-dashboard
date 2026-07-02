import { X } from "lucide-react";

export interface FilterChipGroup {
  items: string[];
  /** HSL channel string, e.g. "221 90% 31%" */
  color: string;
  /** Transform an item value into its display label. Defaults to identity. */
  getLabel?: (item: string) => string;
  /** Truncate label at this character count (adds "…"). Optional. */
  maxLength?: number;
  /** Minimum number of items that must remain selected; X is hidden when items.length <= minItems. Defaults to 0. */
  minItems?: number;
  onRemove: (item: string) => void;
}

export interface ActiveFilterChipsProps {
  groups: FilterChipGroup[];
}

export function ActiveFilterChips({ groups }: ActiveFilterChipsProps) {
  const hasAny = groups.some(g => g.items.length > 0);
  if (!hasAny) return null;

  return (
    <div className="flex flex-wrap gap-1.5 mt-3 pt-3 border-t border-border/50">
      {groups.map((group, gi) => {
        const bg    = `hsl(${group.color} / 0.1)`;
        const color = `hsl(${group.color})`;
        return group.items.map(item => {
          const rawLabel = group.getLabel ? group.getLabel(item) : item;
          const label    = group.maxLength && rawLabel.length > group.maxLength
            ? rawLabel.slice(0, group.maxLength) + "…"
            : rawLabel;
          const canRemove = group.items.length > (group.minItems ?? 0);
          return (
            <span
              key={`${gi}-${item}`}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium"
              style={{ backgroundColor: bg, color }}
            >
              {label}
              {canRemove && (
                <button onClick={() => group.onRemove(item)} className="hover:opacity-60" aria-label={`Rimuovi ${label}`}>
                  <X className="w-2.5 h-2.5" />
                </button>
              )}
            </span>
          );
        });
      })}
    </div>
  );
}
