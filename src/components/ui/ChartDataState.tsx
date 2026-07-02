import { Inbox, TriangleAlert } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Stato "nessun dato" da mostrare al posto di un grafico quando il dataset
 * calcolato è vuoto o tutto-zero per la selezione corrente.
 */
export function ChartEmptyState({
  message = 'Nessun dato disponibile per la selezione corrente',
  height,
  className,
}: {
  message?: string;
  height?: number | string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center gap-2 text-muted-foreground',
        className,
      )}
      style={{ minHeight: height ?? 240 }}
      role="status"
    >
      <Inbox className="w-8 h-8 opacity-40" />
      <p className="text-sm max-w-xs">{message}</p>
    </div>
  );
}

/**
 * Banner che elenca le voci selezionate (regioni, province, amministrazioni…)
 * che NON hanno dati disponibili nel grafico per il periodo/filtri correnti.
 * Non renderizza nulla se `missing` è vuoto.
 */
export function MissingDataNotice({
  missing,
  label = 'Nessun dato disponibile per',
  className,
}: {
  missing: string[];
  label?: string;
  className?: string;
}) {
  if (!missing.length) return null;
  return (
    <div
      className={cn(
        'flex items-start gap-2 rounded-lg border border-amber-300/60 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-500/30 dark:bg-amber-900/20 dark:text-amber-300 mb-3',
        className,
      )}
      role="status"
    >
      <TriangleAlert className="w-3.5 h-3.5 mt-0.5 shrink-0" />
      <span>
        {label}: <strong>{missing.join(', ')}</strong>
      </span>
    </div>
  );
}
