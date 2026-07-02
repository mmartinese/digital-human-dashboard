import {
  BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LabelList,
} from 'recharts';
import type { TooltipProps } from 'recharts';
import type { ValueType, NameType } from 'recharts/types/component/DefaultTooltipContent';
import { Filter } from 'lucide-react';
import { ChartInfo } from '@/components/ui/ChartInfo';
import { ChartEmptyState } from '@/components/ui/ChartDataState';
import type { WaterfallStep } from '@/data/noipa/spesaritribuzione/spesaRetribuzioneMock';
import { BRAND_BLU, BRAND_ORO } from './voceColors';

const COL_TOTALE     = BRAND_BLU; // blu brand (Lordo / Netto)
const COL_TRATTENUTA = BRAND_ORO; // oro brand (trattenute)

const fmtAxis = (v: number) => {
  const a = Math.abs(v);
  return a >= 1e9 ? `${(v / 1e9).toLocaleString('it-IT', { maximumFractionDigits: 1 })} Mld`
       : a >= 1e6 ? `${(v / 1e6).toLocaleString('it-IT', { maximumFractionDigits: 0 })} Mln`
       : new Intl.NumberFormat('it-IT').format(Math.round(v));
};
const fmtEuro = (v: number) => `€ ${v.toLocaleString('it-IT', { maximumFractionDigits: 0 })}`;

interface Row {
  label: string;
  base: number;   // parte invisibile (offset dal basso)
  bar: number;    // altezza visibile della barra
  delta: number;  // valore con segno (per tooltip/label)
  color: string;
}

// Trasforma i passi in barre "fluttuanti": base trasparente + barra visibile.
function toRows(steps: WaterfallStep[]): Row[] {
  let cum = 0;
  return steps.map(s => {
    if (s.tipo === 'totale') {
      cum = s.delta;
      return { label: s.label, base: 0, bar: s.delta, delta: s.delta, color: COL_TOTALE };
    }
    const top = cum;
    const bottom = cum + s.delta; // delta negativo → scende
    cum = bottom;
    return { label: s.label, base: bottom, bar: top - bottom, delta: s.delta, color: COL_TRATTENUTA };
  });
}

const TooltipContent = ({ active, payload }: TooltipProps<ValueType, NameType>) => {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload as Row;
  return (
    <div className="bg-card border border-border rounded-xl px-4 py-3 text-xs shadow-xl">
      <p className="font-bold text-foreground mb-1">{d.label}</p>
      <p className="font-bold" style={{ color: d.color }}>
        {d.delta < 0 ? '−' : ''}{fmtEuro(Math.abs(d.delta))}
      </p>
    </div>
  );
};

interface Props {
  data: WaterfallStep[];
  height?: number;
}

export function WaterfallLordoNettoChart({ data, height = 320 }: Props) {
  const rows = toRows(data);
  const hasData = rows.some(r => r.bar > 0);
  const title = 'Dal lordo al netto';

  return (
    <div className="apple-card p-6 flex flex-col gap-4">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <Filter className="w-4 h-4 text-primary" />
          <h3 className="text-base font-semibold">{title}</h3>
          <ChartInfo
            title={title}
            description="Scomposizione della spesa lorda nelle trattenute (erariali, previdenziali, varie) fino ad arrivare al netto erogato."
            details={[
              'Blu: lordo iniziale e netto finale',
              'Oro: trattenute che riducono il lordo (erariali, previdenziali, varie)',
              'Reagisce ai filtri: Anno, Mese, Amministrazione',
            ]}
          />
        </div>
        <p className="text-xs text-muted-foreground">Composizione del lordo: dove va lo stipendio · reagisce ai filtri</p>
      </div>

      {!hasData ? (
        <ChartEmptyState height={height - 40} />
      ) : (
        <>
          <div role="img" aria-label={title}>
            <ResponsiveContainer width="100%" height={height}>
              <BarChart data={rows} margin={{ top: 16, right: 8, left: 8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} interval={0} />
                <YAxis tickFormatter={fmtAxis} tick={{ fontSize: 11 }} width={64} />
                <Tooltip content={<TooltipContent />} cursor={{ fill: 'hsl(var(--muted) / 0.3)' }} />
                {/* Base invisibile per far "fluttuare" le barre */}
                <Bar dataKey="base" stackId="wf" fill="transparent" />
                <Bar dataKey="bar" stackId="wf" radius={[4, 4, 0, 0]} maxBarSize={64} animationDuration={800}>
                  {rows.map(r => <Cell key={r.label} fill={r.color} />)}
                  <LabelList
                    dataKey="delta" position="top"
                    formatter={(v: number) => fmtAxis(Math.abs(v))}
                    style={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <table className="sr-only">
            <caption>{title}</caption>
            <thead><tr><th>Passo</th><th>Importo</th></tr></thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.label}><td>{r.label}</td><td>{fmtEuro(r.delta)}</td></tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}
