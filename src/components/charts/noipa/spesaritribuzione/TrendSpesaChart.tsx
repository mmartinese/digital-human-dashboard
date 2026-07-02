import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import type { TooltipProps } from 'recharts';
import type { ValueType, NameType } from 'recharts/types/component/DefaultTooltipContent';
import { TrendingUp } from 'lucide-react';
import { ChartInfo } from '@/components/ui/ChartInfo';
import { ChartEmptyState } from '@/components/ui/ChartDataState';
import type { TrendSpesaPunto } from '@/data/noipa/spesaritribuzione/spesaRetribuzioneMock';
import { MACRO_VOCE_COLORS } from './voceColors';

// Macro-voci con la palette condivisa della dashboard (torta, waterfall, dettaglio).
const VOCI: { key: keyof TrendSpesaPunto; color: string }[] = [
  { key: 'Netto',         color: MACRO_VOCE_COLORS.Netto },
  { key: 'Erariali',      color: MACRO_VOCE_COLORS.Erariali },
  { key: 'Previdenziali', color: MACRO_VOCE_COLORS.Previdenziali },
  { key: 'Varie',         color: MACRO_VOCE_COLORS.Varie },
];

const fmtAxis = (v: number) => {
  const a = Math.abs(v);
  return a >= 1e9 ? `${(v / 1e9).toLocaleString('it-IT', { maximumFractionDigits: 1 })} Mld`
       : a >= 1e6 ? `${(v / 1e6).toLocaleString('it-IT', { maximumFractionDigits: 0 })} Mln`
       : new Intl.NumberFormat('it-IT').format(Math.round(v));
};
const fmtEuro = (v: number) => `€ ${v.toLocaleString('it-IT', { maximumFractionDigits: 0 })}`;

const TooltipContent = ({ active, payload, label }: TooltipProps<ValueType, NameType>) => {
  if (!active || !payload?.length) return null;
  const tot = payload.reduce((s, p) => s + (Number(p.value) || 0), 0);
  return (
    <div className="bg-card border border-border rounded-xl px-4 py-3 text-xs shadow-xl">
      <p className="font-bold text-foreground mb-1">{label}</p>
      {payload.map(p => (
        <p key={String(p.dataKey)} className="text-muted-foreground">
          <span style={{ color: p.color }}>●</span> {String(p.dataKey)}:{' '}
          <span className="font-bold text-foreground">{fmtEuro(Number(p.value) || 0)}</span>
        </p>
      ))}
      <p className="text-muted-foreground mt-1 pt-1 border-t border-border/60">
        Totale: <span className="font-bold text-foreground">{fmtEuro(tot)}</span>
      </p>
    </div>
  );
};

interface Props {
  data: { mensile: boolean; punti: TrendSpesaPunto[] };
  height?: number;
}

export function TrendSpesaChart({ data, height = 320 }: Props) {
  const { mensile, punti } = data;
  const hasData = punti.some(p => p.Netto + p.Erariali + p.Previdenziali + p.Varie > 0);
  const title = 'Trend temporale della spesa';

  return (
    <div className="apple-card p-6 flex flex-col gap-4">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <TrendingUp className="w-4 h-4 text-primary" />
          <h3 className="text-base font-semibold">{title}</h3>
          <ChartInfo
            title={title}
            description="Andamento della spesa per retribuzioni nel tempo, scomposta per macro-voce (Netto, Erariali, Previdenziali, Varie)."
            details={[
              'Un solo anno selezionato → andamento mensile · più anni → andamento annuale',
              'Barre impilate per macro-voce di spesa',
              'Reagisce ai filtri: Anno, Mese, Voce, Amministrazione',
            ]}
          />
        </div>
        <p className="text-xs text-muted-foreground">
          {mensile ? 'Andamento mensile dell\'anno selezionato' : 'Andamento annuale'} · scomposto per macro-voce · reagisce ai filtri
        </p>
      </div>

      {!hasData ? (
        <ChartEmptyState height={height - 40} />
      ) : (
        <>
          <div role="img" aria-label={title}>
            <ResponsiveContainer width="100%" height={height}>
              <BarChart data={punti} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis dataKey="periodo" tick={{ fontSize: 11 }} interval={0} />
                <YAxis tickFormatter={fmtAxis} tick={{ fontSize: 11 }} width={64} />
                <Tooltip content={<TooltipContent />} cursor={{ fill: 'hsl(var(--muted) / 0.3)' }} />
                <Legend
                  iconType="circle" iconSize={8}
                  wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }}
                  formatter={(value) => <span style={{ color: 'hsl(var(--foreground))' }}>{value}</span>}
                />
                {VOCI.map((v, i) => (
                  <Bar
                    key={v.key} dataKey={v.key} name={v.key} stackId="spesa"
                    fill={v.color} maxBarSize={46} animationDuration={800}
                    radius={i === VOCI.length - 1 ? [4, 4, 0, 0] : undefined}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>

          <table className="sr-only">
            <caption>{title}</caption>
            <thead>
              <tr><th>Periodo</th>{VOCI.map(v => <th key={v.key}>{v.key}</th>)}</tr>
            </thead>
            <tbody>
              {punti.map(p => (
                <tr key={p.periodo}>
                  <td>{p.periodo}</td>
                  {VOCI.map(v => <td key={v.key}>{fmtEuro(Number(p[v.key]) || 0)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}
