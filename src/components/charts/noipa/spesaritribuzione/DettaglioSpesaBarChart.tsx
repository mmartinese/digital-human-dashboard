import { useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import type { TooltipProps } from 'recharts';
import type { ValueType, NameType } from 'recharts/types/component/DefaultTooltipContent';
import { BarChart3 } from 'lucide-react';
import { ChartInfo } from '@/components/ui/ChartInfo';
import { ChartEmptyState } from '@/components/ui/ChartDataState';
import { SOTTO_VOCI } from '@/data/noipa/spesaritribuzione/spesaRetribuzioneMock';
import type { DettaglioAmministrazione } from '@/data/noipa/spesaritribuzione/spesaRetribuzioneMock';
import { SOTTO_VOCE_COLORS } from './voceColors';

const truncate = (s: string, n = 14) => (s.length > n ? s.slice(0, n) + '…' : s);

interface Props {
  data: DettaglioAmministrazione[];
  height?: number;
}

export function DettaglioSpesaBarChart({ data, height = 340 }: Props) {
  // Sotto-voce attualmente sotto al mouse → il tooltip mostra solo quel segmento.
  const [hovered, setHovered] = useState<string | null>(null);

  const hasData = data.some(d => d.totale > 0);

  // Righe in percentuale (100% stacked): { amministrazione, [sottoVoce]: % }
  const rows = data.map(d => {
    const row: Record<string, string | number> = { amministrazione: d.amministrazione };
    d.sottoVoci.forEach(sv => {
      row[sv.sottoVoce] = d.totale > 0 ? (sv.importo / d.totale) * 100 : 0;
    });
    return row;
  });

  const TooltipContent = ({ active, payload }: TooltipProps<ValueType, NameType>) => {
    if (!active || !payload?.length || !hovered) return null;
    const entry = payload.find(p => p.dataKey === hovered);
    if (!entry) return null;
    const amm = (entry.payload as { amministrazione: string }).amministrazione;
    return (
      <div className="bg-card border border-border rounded-xl px-4 py-3 text-xs shadow-xl max-w-[260px]">
        <p className="font-bold text-foreground">{amm}</p>
        <p className="text-muted-foreground">
          <span style={{ color: SOTTO_VOCE_COLORS[hovered] }}>●</span>{' '}
          {hovered}: <span className="font-bold text-foreground">{Number(entry.value).toFixed(2)} %</span>
        </p>
      </div>
    );
  };

  return (
    <div className="apple-card p-6 flex flex-col gap-4">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <BarChart3 className="w-4 h-4 text-primary" />
          <h3 className="text-base font-semibold">Percentuale del dettaglio della spesa</h3>
          <ChartInfo
            title="Percentuale del dettaglio della spesa"
            description="Per ciascuna amministrazione (fino a 5), composizione percentuale della spesa nelle sue sotto-voci di dettaglio."
            details={[
              'Una barra per amministrazione · ogni barra somma al 100%',
              'Sotto-voci: Netto, IRPEF, Addizionali, IRAP, Previdenziali (datore/lavoratore), Riscatti, Ritenute Sindacali, Prestiti, Altre voci',
              'Passa il mouse su un segmento per vedere amministrazione, voce e percentuale',
            ]}
          />
        </div>
        <p className="text-xs text-muted-foreground">Composizione % per amministrazione · arrotondato alla seconda cifra decimale</p>
      </div>

      {!hasData ? (
        <ChartEmptyState height={height - 40} />
      ) : (
        <>
          <div role="img" aria-label="Grafico a barre impilate al 100% della composizione percentuale della spesa per amministrazione">
            <ResponsiveContainer width="100%" height={height}>
              <BarChart data={rows} margin={{ top: 8, right: 12, left: 0, bottom: 0 }} onMouseLeave={() => setHovered(null)}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis dataKey="amministrazione" tick={{ fontSize: 10 }} tickFormatter={(v) => truncate(String(v))} interval={0} />
                <YAxis
                  domain={[0, 100]}
                  ticks={[0, 25, 50, 75, 100]}
                  allowDecimals={false}
                  tickFormatter={(v) => `${Math.round(Number(v))}%`}
                  tick={{ fontSize: 11 }}
                />
                <Tooltip content={<TooltipContent />} cursor={{ fill: 'hsl(var(--muted) / 0.3)' }} />
                {SOTTO_VOCI.map(v => (
                  <Bar
                    key={v}
                    dataKey={v}
                    stackId="spesa"
                    fill={SOTTO_VOCE_COLORS[v]}
                    maxBarSize={70}
                    onMouseEnter={() => setHovered(v)}
                  />
                ))}
                <Legend
                  iconType="circle" iconSize={8}
                  wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }}
                  formatter={(value) => <span style={{ color: 'hsl(var(--foreground))' }}>{value}</span>}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Tabella accessibile per screen reader */}
          <table className="sr-only">
            <caption>Composizione percentuale della spesa per amministrazione</caption>
            <thead>
              <tr><th>Amministrazione</th><th>Sotto-voce</th><th>Percentuale</th></tr>
            </thead>
            <tbody>
              {data.flatMap(d =>
                d.sottoVoci.map(sv => (
                  <tr key={`${d.amministrazione}-${sv.sottoVoce}`}>
                    <td>{d.amministrazione}</td>
                    <td>{sv.sottoVoce}</td>
                    <td>{d.totale > 0 ? ((sv.importo / d.totale) * 100).toFixed(2) : '0.00'}%</td>
                  </tr>
                )),
              )}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}
