import {
  PieChart, Pie, Cell, Legend, Tooltip, ResponsiveContainer,
} from 'recharts';
import type { TooltipProps } from 'recharts';
import type { ValueType, NameType } from 'recharts/types/component/DefaultTooltipContent';
import { PieChart as PieIcon } from 'lucide-react';
import { ChartInfo } from '@/components/ui/ChartInfo';
import { ChartEmptyState } from '@/components/ui/ChartDataState';
import type { VociPerAmministrazione } from '@/data/noipa/spesaritribuzione/spesaRetribuzioneMock';
import { ministeroColor, shadeVoce } from './voceColors';

const fmtEuro = (v: number) =>
  v.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// Corona interna: un colore per amministrazione. Corona esterna: voci come tonalità di quel colore.

interface InnerDatum { amministrazione: string; totale: number; }
interface OuterDatum { amministrazione: string; voce: string; importo: number; color: string; }

// ─── Tooltip (gestisce entrambe le corone) ───────────────────────────────────
const TooltipContent = ({ active, payload }: TooltipProps<ValueType, NameType>) => {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload as InnerDatum & Partial<OuterDatum>;
  const isOuter = typeof p.voce === 'string';
  const nome   = isOuter ? p.voce! : p.amministrazione;
  const valore = isOuter ? p.importo! : p.totale;
  return (
    <div className="bg-card border border-border rounded-xl px-4 py-3 text-xs shadow-xl">
      {isOuter && <p className="text-[10px] text-muted-foreground">{p.amministrazione}</p>}
      <p className="font-bold text-foreground">{nome}</p>
      <p className="text-primary font-bold">€ {fmtEuro(valore)}</p>
    </div>
  );
};

interface Props {
  data: VociPerAmministrazione[];
  height?: number;
  /** Highlight pilotato dall'assistente vocale: attenua gli elementi non pertinenti. */
  highlight?: { amministrazione?: string; voce?: string } | null;
}

export function RipartizioneSpesaPieChart({ data, height = 340, highlight }: Props) {
  const total = data.reduce((s, d) => s + d.totale, 0);
  const hasData = total > 0;

  const hasAmm = !!highlight?.amministrazione;
  const hasVoce = !!highlight?.voce;
  const DIM = 0.22;
  const innerOpacity = (amministrazione: string) =>
    hasAmm ? (amministrazione === highlight!.amministrazione ? 1 : DIM) : 1;
  const outerOpacity = (d: OuterDatum) => {
    if (!hasAmm && !hasVoce) return 1;
    const ammOk = !hasAmm || d.amministrazione === highlight!.amministrazione;
    const voceOk = !hasVoce || d.voce === highlight!.voce;
    return ammOk && voceOk ? 1 : DIM;
  };

  const inner: InnerDatum[] = data.map(d => ({ amministrazione: d.amministrazione, totale: d.totale }));
  const outer: OuterDatum[] = data.flatMap((d, i) =>
    d.voci.map(v => ({
      amministrazione: d.amministrazione,
      voce:            v.voce,
      importo:         v.importo,
      color:           shadeVoce(i, v.voce),
    })),
  );

  return (
    <div className="apple-card p-6 flex flex-col gap-4">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <PieIcon className="w-4 h-4 text-primary" />
          <h3 className="text-base font-semibold">Ripartizione della spesa</h3>
          <ChartInfo
            title="Ripartizione della spesa"
            description="Spesa per retribuzioni delle amministrazioni selezionate (fino a 5), con la ripartizione per tipologia di voce."
            details={[
              'Corona interna: spesa totale per amministrazione (un colore per amministrazione)',
              'Corona esterna: voci come tonalità dello stesso colore (dal Netto, più scuro, alle Varie, più chiaro)',
              'Se non selezioni alcuna amministrazione, vengono mostrate le prime 5 di default',
            ]}
          />
        </div>
        <p className="text-xs text-muted-foreground">Anello interno: totale per amministrazione · anello esterno: voci come tonalità dello stesso colore</p>
      </div>

      {!hasData ? (
        <ChartEmptyState height={height - 40} />
      ) : (
        <>
          <div role="img" aria-label="Grafico ad anelli annidati: spesa totale per amministrazione e ripartizione per voce">
            <ResponsiveContainer width="100%" height={height}>
              <PieChart>
                {/* Corona interna: amministrazioni */}
                <Pie
                  data={inner}
                  dataKey="totale" nameKey="amministrazione"
                  cx="50%" cy="50%"
                  innerRadius={46} outerRadius={78}
                >
                  {inner.map((d, i) => (
                    <Cell
                      key={i}
                      fill={ministeroColor(i)}
                      stroke="#fff"
                      strokeWidth={2}
                      fillOpacity={innerOpacity(d.amministrazione)}
                    />
                  ))}
                </Pie>
                {/* Corona esterna: voci di spesa */}
                <Pie
                  data={outer}
                  dataKey="importo" nameKey="voce"
                  cx="50%" cy="50%"
                  innerRadius={82} outerRadius={120}
                >
                  {outer.map((d, i) => (
                    <Cell key={i} fill={d.color} stroke="#fff" strokeWidth={1} fillOpacity={outerOpacity(d)} />
                  ))}
                </Pie>
                <Tooltip content={<TooltipContent />} />
                <Legend
                  iconType="circle" iconSize={8}
                  wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }}
                  payload={inner.map((d, i) => ({
                    value: d.amministrazione,
                    type: 'circle' as const,
                    id: d.amministrazione,
                    color: ministeroColor(i),
                  }))}
                  formatter={(value) => <span style={{ color: 'hsl(var(--foreground))' }}>{value}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Tabella accessibile per screen reader */}
          <table className="sr-only">
            <caption>Spesa per amministrazione e ripartizione per voce</caption>
            <thead>
              <tr><th>Amministrazione</th><th>Voce</th><th>Importo (€)</th></tr>
            </thead>
            <tbody>
              {data.flatMap(d => [
                <tr key={`${d.amministrazione}-tot`}>
                  <td>{d.amministrazione}</td>
                  <td>Totale</td>
                  <td>{fmtEuro(d.totale)}</td>
                </tr>,
                ...d.voci.map(v => (
                  <tr key={`${d.amministrazione}-${v.voce}`}>
                    <td>{d.amministrazione}</td>
                    <td>{v.voce}</td>
                    <td>{fmtEuro(v.importo)}</td>
                  </tr>
                )),
              ])}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}
