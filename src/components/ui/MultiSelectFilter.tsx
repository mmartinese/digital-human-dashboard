import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Checkbox }    from "@/components/ui/checkbox";
import { ScrollArea }  from "@/components/ui/scroll-area";
import {
  Popover, PopoverContent, PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export interface MultiSelectFilterOption {
  value: string;
  label: string;
}

export interface MultiSelectFilterProps {
  label: string;
  options: MultiSelectFilterOption[];
  selected: string[];
  onToggle: (value: string) => void;
  onClearAll: () => void;
  /** Tailwind width class for the dropdown panel, default "w-72" */
  contentWidth?: string;
  /** HSL channel string, e.g. "221 90% 31%". Default: "221 90% 31%" */
  color?: string;
  /** Mostra uno spinner al posto delle opzioni mentre i dati vengono caricati */
  isLoading?: boolean;
  /** Mostra la riga "Tutti" (deseleziona tutto = filtro implicito). Default: true */
  showAllOption?: boolean;
  /** Testo informativo opzionale mostrato nell'intestazione del pannello (es. "Massimo 5 selezionabili") */
  hint?: string;
}

export function MultiSelectFilter({
  label,
  options,
  selected,
  onToggle,
  onClearAll,
  contentWidth = "w-72",
  color = "221 90% 31%",
  isLoading = false,
  showAllOption = true,
  hint,
}: MultiSelectFilterProps) {
  const [open,    setOpen]    = useState(false);
  const [hovered, setHovered] = useState(false);

  const isActive = selected.length > 0;
  // "Tutti" è attivo quando nulla è selezionato (filtro implicito = tutti)
  const allSelected = selected.length === 0;

  const solid       = `hsl(${color})`;
  const faint       = `hsl(${color} / 0.07)`;
  const medium      = `hsl(${color} / 0.15)`;
  const showAccent  = isActive || hovered || open;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          style={{
            borderColor:     showAccent ? solid : "hsl(var(--border))",
            backgroundColor: isActive   ? faint : undefined,
            color:           isActive   ? solid : "hsl(var(--foreground))",
          }}
          className="h-9 inline-flex items-center rounded-md border border-dashed px-3 text-sm gap-1 transition-colors"
        >
          {label}
          {isActive && (
            <span
              className="ml-1 h-5 px-1.5 text-xs rounded-full inline-flex items-center font-semibold"
              style={{ backgroundColor: medium, color: solid }}
            >
              {selected.length}
            </span>
          )}
          <ChevronDown className="ml-1 h-3 w-3 opacity-50" />
        </button>
      </PopoverTrigger>

      <PopoverContent className={cn(contentWidth, "p-0")} align="start">
        <div className="p-2 border-b border-border" style={{ borderColor: `hsl(${color} / 0.3)` }}>
          <span className="text-xs font-semibold uppercase tracking-wide px-1" style={{ color: solid }}>
            {label}
          </span>
          {hint && (
            <p className="text-[11px] font-normal normal-case text-muted-foreground px-1 mt-0.5">
              {hint}
            </p>
          )}
        </div>
        <ScrollArea className="h-64">
          <div className="p-2 space-y-0.5">
            {isLoading && (
              <div className="flex items-center justify-center py-8 text-sm text-muted-foreground gap-2">
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                </svg>
                Caricamento…
              </div>
            )}
            {!isLoading && (
            <>
            {/* "Tutti" row */}
            {showAllOption && (
              <>
                <label
                  htmlFor={`${label}-tutti`}
                  style={allSelected ? { backgroundColor: faint, color: solid } : undefined}
                  className="flex items-center gap-2.5 px-2 py-1.5 rounded-md cursor-pointer transition-colors text-sm font-medium hover:bg-muted"
                >
                  <Checkbox
                    id={`${label}-tutti`}
                    checked={allSelected}
                    onCheckedChange={() => {
                      if (!allSelected) onClearAll();
                    }}
                    aria-label="Tutti"
                  />
                  <span>Tutti</span>
                </label>

                <div className="h-px bg-border mx-2 my-1" />
              </>
            )}

            {options.map(opt => {
              const checkId    = `${label}-${opt.value}`;
              const isSelected = selected.includes(opt.value);
              return (
                <label
                  key={opt.value}
                  htmlFor={checkId}
                  style={isSelected ? { backgroundColor: faint, color: solid } : undefined}
                  className="flex items-center gap-2.5 px-2 py-1.5 rounded-md cursor-pointer transition-colors text-sm hover:bg-muted"
                >
                  <Checkbox
                    id={checkId}
                    checked={isSelected}
                    onCheckedChange={() => onToggle(opt.value)}
                    aria-label={opt.label}
                  />
                  <span className="whitespace-normal leading-snug">{opt.label}</span>
                </label>
              );
            })}
            </>
            )}
          </div>
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
