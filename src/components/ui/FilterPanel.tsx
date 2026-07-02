import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';

// NOTA: estratto dal progetto sorgente — qui serve solo SingleSelectFilter.
// Il FilterPanel completo (con regioni/mappa) non è necessario per questa dashboard.

// ── SingleSelectFilter ────────────────────────────────────────────────────────
export interface SingleSelectFilterProps {
  label: string;
  options: { value: string; label: string }[];
  selected: string | null;
  onSelect: (value: string | null) => void;
  color?: string;
  contentWidth?: string;
  /** Se true, non è possibile deselezionare il valore corrente */
  required?: boolean;
  /** Valore "neutro" (es. "Tutte"): quando selezionato, il filtro resta visivamente inattivo */
  inactiveValue?: string;
}

export function SingleSelectFilter({
  label,
  options,
  selected,
  onSelect,
  color = '221 90% 31%',
  contentWidth = 'w-40',
  required = false,
  inactiveValue,
}: SingleSelectFilterProps) {
  const [open, setOpen] = useState(false);
  const [hovered, setHovered] = useState(false);
  const isActive = selected !== null && selected !== inactiveValue;

  const solid = `hsl(${color})`;
  const faint = `hsl(${color} / 0.07)`;
  const showAccent = isActive || hovered || open;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          style={{
            borderColor: showAccent ? solid : 'hsl(var(--border))',
            backgroundColor: isActive ? faint : undefined,
            color: isActive ? solid : 'hsl(var(--foreground))',
          }}
          className="h-9 inline-flex items-center rounded-md border border-dashed px-3 text-sm gap-1 transition-colors"
        >
          {label}
          <ChevronDown className="ml-1 h-3 w-3 opacity-50" />
        </button>
      </PopoverTrigger>
      <PopoverContent className={cn(contentWidth, 'p-0')} align="start">
        <div className="p-2 border-b border-border" style={{ borderColor: `hsl(${color} / 0.3)` }}>
          <span className="text-xs font-semibold uppercase tracking-wide px-1" style={{ color: solid }}>
            {label}
          </span>
        </div>
        <ScrollArea className="h-64">
          <div className="p-2 space-y-0.5">
            {options.map((opt) => {
              const isSelected = selected === opt.value;
              return (
                <label
                  key={opt.value}
                  style={isSelected ? { backgroundColor: faint, color: solid } : undefined}
                  className="flex items-center gap-2.5 px-2 py-1.5 rounded-md cursor-pointer transition-colors text-sm hover:bg-muted"
                >
                  <Checkbox
                    checked={isSelected}
                    onCheckedChange={() => {
                      if (isSelected && required) {
                        setOpen(false);
                        return;
                      }
                      onSelect(isSelected ? null : opt.value);
                      setOpen(false);
                    }}
                  />
                  <span className="whitespace-normal leading-snug">{opt.label}</span>
                </label>
              );
            })}
          </div>
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
