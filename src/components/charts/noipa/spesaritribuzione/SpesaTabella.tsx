import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Download, Table as TableIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { DettaglioAmministrazione } from '@/data/noipa/spesaritribuzione/spesaRetribuzioneMock';

interface ColGroup { group: string | null; cols: string[]; }

// Struttura colonne: Netto (singola) + gruppi Erariali / Previdenziali / Varie.
const GROUPS: ColGroup[] = [
  { group: null,            cols: ['Netto'] },
  { group: 'Erariali',      cols: ['IRPEF', 'IRAP', 'Addizionali Regionali', 'Addizionali Comunali'] },
  { group: 'Previdenziali', cols: ['Previdenziali a carico del datore di lavoro', 'Previdenziali a carico del lavoratore'] },
  { group: 'Varie',         cols: ['Riscatti', 'Ritenute Sindacali', 'Prestiti', 'Altre voci'] },
];

// Etichette più corte per le colonne dal nome lungo.
const COL_LABEL: Record<string, string> = {
  'Previdenziali a carico del datore di lavoro': 'A carico datore',
  'Previdenziali a carico del lavoratore':       'A carico lavoratore',
};

const thBase = 'px-3 py-2 font-semibold text-muted-foreground border-b border-border whitespace-nowrap';
const tdBase = 'px-3 py-1.5 whitespace-nowrap';

const fmtNum = (v: number) =>
  v.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

interface Props {
  title: string;
  data: DettaglioAmministrazione[];
  /** 'euro' = importi in €, 'percent' = quota % sul totale di riga */
  mode: 'euro' | 'percent';
  /** Mostra la colonna Totale (di norma solo in modalità euro) */
  showTotale?: boolean;
  /** Nota informativa opzionale sotto i pulsanti */
  note?: string;
}

export function SpesaTabella({ title, data, mode, showTotale = false, note }: Props) {
  const [open, setOpen] = useState(false);

  // Colonne effettivamente presenti nei dati (con un Voce filtrato resta solo quella macro-voce).
  const present = new Set<string>();
  data.forEach(d => d.sottoVoci.forEach(sv => present.add(sv.sottoVoce)));

  const groups = GROUPS
    .map(g => ({ ...g, cols: g.cols.filter(c => present.has(c)) }))
    .filter(g => g.cols.length > 0);

  const visibleCols    = groups.flatMap(g => g.cols);
  const groupStartCols = new Set(groups.map(g => g.cols[0]));
  const hasSubGroups   = groups.some(g => g.group !== null);
  const rowSpanTop     = hasSubGroups ? 2 : 1;

  const fmt = (v: number) => (mode === 'percent' ? `${fmtNum(v)}%` : fmtNum(v));

  const rows = data.map(d => {
    const totaleRow = d.sottoVoci.reduce((s, sv) => s + sv.importo, 0);
    const byVoce = new Map(d.sottoVoci.map(sv => [sv.sottoVoce, sv.importo]));
    const valori = visibleCols.map(c => {
      const imp = byVoce.get(c) ?? 0;
      return mode === 'percent' ? (totaleRow > 0 ? (imp / totaleRow) * 100 : 0) : imp;
    });
    return { amministrazione: d.amministrazione, valori, totale: totaleRow };
  });

  return (
    <div className="apple-card overflow-hidden">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between gap-2 px-4 py-3 text-sm font-medium text-foreground hover:bg-muted/40 transition-colors"
        aria-expanded={open}
      >
        <span className="flex items-center gap-2 text-left">
          <TableIcon className="w-4 h-4 text-primary shrink-0" />
          {title}
        </span>
        <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 pt-1 space-y-3">
              {/* Download (placeholder, non ancora attivi) */}
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="outline" size="sm" className="flex items-center gap-2" title="Download in arrivo">
                  <Download className="h-4 w-4" /> CSV
                </Button>
                <Button variant="outline" size="sm" className="flex items-center gap-2" title="Download in arrivo">
                  <Download className="h-4 w-4" /> XLSX
                </Button>
              </div>
              {note && <p className="text-xs text-muted-foreground">{note}</p>}

              {/* Tabella */}
              <div className="overflow-x-auto rounded-lg border border-border">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-muted/50">
                      <th rowSpan={rowSpanTop} className={`${thBase} text-left`}>Amministrazione</th>
                      {groups.map(g =>
                        g.group === null
                          ? g.cols.map(c => (
                              <th key={c} rowSpan={rowSpanTop} className={`${thBase} text-right border-l border-border`}>
                                {COL_LABEL[c] ?? c}
                              </th>
                            ))
                          : (
                            <th key={g.group} colSpan={g.cols.length} className={`${thBase} text-center border-l border-border`}>
                              {g.group}
                            </th>
                          ),
                      )}
                      {showTotale && (
                        <th rowSpan={rowSpanTop} className={`${thBase} text-right border-l border-border`}>Totale</th>
                      )}
                    </tr>
                    {hasSubGroups && (
                      <tr className="bg-muted/30">
                        {groups.filter(g => g.group !== null).flatMap(g =>
                          g.cols.map((c, i) => (
                            <th key={c} className={`${thBase} text-right font-medium ${i === 0 ? 'border-l border-border' : ''}`}>
                              {COL_LABEL[c] ?? c}
                            </th>
                          )),
                        )}
                      </tr>
                    )}
                  </thead>
                  <tbody>
                    {rows.map(r => (
                      <tr key={r.amministrazione} className="border-t border-border hover:bg-muted/20">
                        <td className={`${tdBase} text-left font-medium`}>{r.amministrazione}</td>
                        {r.valori.map((v, i) => (
                          <td
                            key={visibleCols[i]}
                            className={`${tdBase} text-right tabular-nums ${groupStartCols.has(visibleCols[i]) ? 'border-l border-border' : ''}`}
                          >
                            {fmt(v)}
                          </td>
                        ))}
                        {showTotale && (
                          <td className={`${tdBase} text-right font-semibold tabular-nums border-l border-border`}>{fmtNum(r.totale)}</td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
