import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import type { TooltipProps } from 'recharts';
import type { ValueType, NameType } from 'recharts/types/component/DefaultTooltipContent';
import { Banknote } from 'lucide-react';
import { ChartInfo } from '@/components/ui/ChartInfo';
import { ChartEmptyState } from '@/components/ui/ChartDataState';
import type { DovutoVersato } from '@/data/noipa/spesaritribuzione/spesaRetribuzioneMock';
import { BRAND_BLU, BRAND_ORO } from './voceColors';

const COL_DOVUTO  = BRAND_BLU; // blu brand
const COL_VERSATO = BRAND_ORO; // oro brand

const fmtAxis = (v: number) => {
  const a = Math.abs(v);
  return a >= 1e9 ? `${(v / 1e9).toLocaleString('it-IT', { maximumFractionDigits: 1 })} Mld`
       : a >= 1e6 ? `${(v / 1e6).toLocaleString('it-IT', { maximumFractionDigits: 0 })} Mln`
       : new Intl.NumberFormat('it-IT').format(Math.round(v));
};
const fmtEuro = (v: number) => `€ ${v.toLocaleString('it-IT', { maximumFractionDigits: 0 })}`;
const fmtPct = (n: number) => `${n.toLocaleString('it-IT', { maximumFractionDigits: 1 })}%`;
const short = (s: string) => (s.length > 22 ? `${s.slice(0, 21)}…` : s);

const TooltipContent = ({ active, payload }: TooltipProps<ValueType, NameType>) => {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload as DovutoVersato;
  const tasso = d.dovuto > 0 ? (d.versato / d.dovuto) * 100 : 0;
  return (
    <div className="bg-card border border-border rounded-xl px-4 py-3 text-xs shadow-xl">
      <p className="font-bold text-foreground mb-1">{d.amministrazione}</p>
      <p className="text-muted-foreground"><span style={{ color: COL_DOVUTO }}>●</span> Dovuto: <span className="font-bold text-foreground">{fmtEuro(d.dovuto)}</span></p>
      <p className="text-muted-foreground"><span style={{ color: COL_VERSATO }}>●</span> Versato: <span className="font-bold text-foreground">{fmtEuro(d.versato)}</span></p>
      <p className="text-muted-foreground mt-1 pt-1 border-t border-border/60">
        Scarto: <span className="font-bold text-foreground">{fmtEuro(d.scarto)}</span> · Tasso: <span className="font-bold text-foreground">{fmtPct(tasso)}</span>
      </p>
    </div>
  );
};

interface Props {
  data: DovutoVersato[];
  height?: number;
}

export function DovutoVersatoChart({ data, height = 340 }: Props) {
  const hasData = data.some(d => d.dovuto > 0 || d.versato > 0);
  const title = 'Dovuto vs Versato per amministrazione';

  return (
    <div className="apple-card p-6 flex flex-col gap-4">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <Banknote className="w-4 h-4 text-primary" />
          <h3 className="text-base font-semibold">{title}</h3>
          <ChartInfo
            title={title}
            description="Confronto tra oneri dovuti e importi effettivamente versati per amministrazione (tabella versamenti)."
            details={[
              'Blu: importo dovuto · Oro: importo versato',
              'Tooltip con scarto e tasso di versamento (versato/dovuto)',
              'Reagisce ai filtri: Anno, Mese, Voce, Amministrazione',
            ]}
          />
        </div>
        <p className="text-xs text-muted-foreground">Oneri dovuti e versati a confronto · reagisce ai filtri</p>
      </div>

      {!hasData ? (
        <ChartEmptyState height={height - 40} />
      ) : (
        <>
          <div role="img" aria-label={title}>
            <ResponsiveContainer width="100%" height={height}>
              <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="hsl(var(--border))" />
                <XAxis type="number" tickFormatter={fmtAxis} tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="amministrazione" width={150} tick={{ fontSize: 11 }} interval={0} tickFormatter={short} />
                <Tooltip content={<TooltipContent />} cursor={{ fill: 'hsl(var(--muted) / 0.3)' }} />
                <Legend
                  iconType="circle" iconSize={8}
                  wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }}
                  formatter={(value) => <span style={{ color: 'hsl(var(--foreground))' }}>{value}</span>}
                />
                <Bar dataKey="dovuto"  name="Dovuto"  fill={COL_DOVUTO}  radius={[0, 4, 4, 0]} maxBarSize={16} animationDuration={800} />
                <Bar dataKey="versato" name="Versato" fill={COL_VERSATO} radius={[0, 4, 4, 0]} maxBarSize={16} animationDuration={800} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <table className="sr-only">
            <caption>{title}</caption>
            <thead>
              <tr><th>Amministrazione</th><th>Dovuto</th><th>Versato</th><th>Scarto</th></tr>
            </thead>
            <tbody>
              {data.map(d => (
                <tr key={d.amministrazione}>
                  <td>{d.amministrazione}</td><td>{fmtEuro(d.dovuto)}</td><td>{fmtEuro(d.versato)}</td><td>{fmtEuro(d.scarto)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}
