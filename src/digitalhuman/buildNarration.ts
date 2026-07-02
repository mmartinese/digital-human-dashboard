// ───────────────────────────────────────────────────────────────────────────
// Builder DETERMINISTICO della narrazione (client-side).
//
// Regola d'oro dell'analisi: i numeri NON li tocca l'LLM. Qui costruiamo lo
// scheletro delle frasi con i valori esatti già calcolati dalla dashboard;
// l'LLM lato server potrà solo rendere la prosa più scorrevole, senza alterare
// alcuna cifra.
//
// Copre TUTTA la pagina: 4 KPI + torta (ripartizione) + barre (dettaglio) +
// trend + dovuto/versato + waterfall.
// ───────────────────────────────────────────────────────────────────────────

import type {
  SpesaRetribuzioneKpi,
  VociPerAmministrazione,
  DettaglioAmministrazione,
  TrendSpesaPunto,
  DovutoVersato,
  WaterfallStep,
} from '@/data/noipa/spesaritribuzione/spesaRetribuzioneMock';
import type { NarrationBeat, NarrationSpec } from './types';
import { euroParlato, pct, num, trendParole } from './format';

const MONTH_NAMES: Record<number, string> = {
  1: 'gennaio', 2: 'febbraio', 3: 'marzo', 4: 'aprile',
  5: 'maggio', 6: 'giugno', 7: 'luglio', 8: 'agosto',
  9: 'settembre', 10: 'ottobre', 11: 'novembre', 12: 'dicembre',
};

export interface NarrationFilters {
  anni: number[];
  mesi: number[];
  voce: string | null;
  amministrazioni: string[];
}

export interface NarrationInput {
  filters: NarrationFilters;
  kpi: SpesaRetribuzioneKpi;
  perAmministrazione: VociPerAmministrazione[];
  dettaglio: DettaglioAmministrazione[];
  trend: { mensile: boolean; punti: TrendSpesaPunto[] };
  dovutoVersato: DovutoVersato[];
  waterfall: WaterfallStep[];
}

// ── Etichette leggibili dei filtri ───────────────────────────────────────────

function periodoLabel(f: NarrationFilters): string {
  const { anni, mesi } = f;
  const mesiTxt =
    mesi.length === 1 ? MONTH_NAMES[mesi[0]]
    : mesi.length === 0 ? null
    : `${mesi.length} mesi`;

  if (anni.length === 1) {
    return mesiTxt ? `${mesiTxt} ${anni[0]}` : `tutto il ${anni[0]}`;
  }
  if (anni.length === 0) {
    return mesiTxt ? `${mesiTxt}, tutti gli anni` : 'tutti gli anni disponibili';
  }
  return `gli anni ${anni.join(', ')}`;
}

function ambitoLabel(f: NarrationFilters): string {
  const n = f.amministrazioni.length;
  if (n === 0) return 'le prime cinque amministrazioni';
  if (n === 1) return f.amministrazioni[0];
  if (n === 2) return `${f.amministrazioni[0]} e ${f.amministrazioni[1]}`;
  return `${n} amministrazioni selezionate`;
}

// ── Aggregazioni ─────────────────────────────────────────────────────────────

function aggregaVoci(per: VociPerAmministrazione[]): { voce: string; importo: number }[] {
  const map = new Map<string, number>();
  for (const a of per) for (const v of a.voci) map.set(v.voce, (map.get(v.voce) ?? 0) + v.importo);
  return [...map.entries()].map(([voce, importo]) => ({ voce, importo })).sort((a, b) => b.importo - a.importo);
}

function aggregaSottoVoci(det: DettaglioAmministrazione[]): { sottoVoce: string; importo: number }[] {
  const map = new Map<string, number>();
  for (const a of det) for (const s of a.sottoVoci) map.set(s.sottoVoce, (map.get(s.sottoVoce) ?? 0) + s.importo);
  return [...map.entries()].map(([sottoVoce, importo]) => ({ sottoVoce, importo })).sort((a, b) => b.importo - a.importo);
}

// ── Builder principale ───────────────────────────────────────────────────────

export function buildSpesaNarration(input: NarrationInput): NarrationSpec {
  const { filters, kpi, perAmministrazione, dettaglio, trend, dovutoVersato, waterfall } = input;
  const periodo = periodoLabel(filters);
  const ambito = ambitoLabel(filters);
  const signature = JSON.stringify(filters);

  const totalSpesa = perAmministrazione.reduce((s, a) => s + a.totale, 0);

  if (totalSpesa <= 0 || perAmministrazione.length === 0) {
    return {
      title: `${periodo} · ${ambito}`,
      signature,
      beats: [{
        id: 'b0',
        text: `Per ${periodo}, con ${ambito}, non risultano dati di spesa da illustrare. Prova a modificare i filtri.`,
        target: { card: null },
      }],
    };
  }

  const ordinate = [...perAmministrazione].sort((a, b) => b.totale - a.totale);
  const leader = ordinate[0];
  const leaderShare = (leader.totale / totalSpesa) * 100;

  const voci = aggregaVoci(perAmministrazione);
  const topVoce = voci[0];
  const topVoceShare = (topVoce.importo / totalSpesa) * 100;

  const sotto = aggregaSottoVoci(dettaglio);
  const totDettaglio = dettaglio.reduce((s, a) => s + a.totale, 0) || totalSpesa;
  const topSotto = sotto[0];
  const topSottoShare = (topSotto.importo / totDettaglio) * 100;

  const beats: NarrationBeat[] = [];
  const push = (text: string, target: NarrationBeat['target']) =>
    beats.push({ id: `b${beats.length}`, text, target });

  // 1 · Intro
  push(`Ecco la lettura dei dati per ${periodo}, considerando ${ambito}.`, { card: null });

  // 2-5 · KPI (indicatori del periodo corrente, non influenzati dai filtri)
  push(
    `La spesa per le retribuzioni si attesta a ${num(kpi.spesaRetribuzioni, 2)} miliardi di euro, ${trendParole(kpi.variazioneSpesa)} sul mese precedente.`,
    { card: 'kpi-spesa' },
  );
  push(
    `Il costo medio per cedolino è di ${num(kpi.costoMedioCedolino)} euro, ${trendParole(kpi.variazioneCostoMedio)}.`,
    { card: 'kpi-costo' },
  );
  push(
    `L'incidenza delle trattenute sul lordo è del ${pct(kpi.incidenzaTrattenute)}, ${trendParole(kpi.variazioneIncidenza)}.`,
    { card: 'kpi-incidenza' },
  );
  push(
    `Il tasso di versamento è del ${pct(kpi.tassoVersamento)}, ${trendParole(kpi.variazioneVersamento)}.`,
    { card: 'kpi-versamento' },
  );

  // 6 · Ripartizione (torta): totale + amministrazione leader
  push(
    filters.amministrazioni.length === 1
      ? `Per ${leader.amministrazione}, la spesa ripartita ammonta a ${euroParlato(leader.totale)}.`
      : `Sulle amministrazioni considerate la spesa ripartita vale ${euroParlato(totalSpesa)}. La quota maggiore è di ${leader.amministrazione}, con ${euroParlato(leader.totale)}, pari al ${pct(leaderShare)} del totale.`,
    { card: 'chart-ripartizione', amministrazione: leader.amministrazione },
  );

  // 7 · Mix per voce (torta, corona esterna)
  push(
    filters.voce !== null
      ? `La vista è limitata alla sola voce ${filters.voce}, che per questa selezione pesa ${euroParlato(topVoce.importo)}.`
      : `La voce più rilevante è ${topVoce.voce}: da sola vale ${euroParlato(topVoce.importo)}, ovvero il ${pct(topVoceShare)} della spesa.`,
    { card: 'chart-ripartizione', voce: filters.voce ?? topVoce.voce },
  );

  // 8 · Dettaglio per sotto-voce (barre)
  push(
    `Nel dettaglio per sotto-voce, la componente principale è "${topSotto.sottoVoce}", che incide per il ${pct(topSottoShare)} della spesa.`,
    { card: 'chart-dettaglio' },
  );

  // 9 · Trend temporale
  if (trend?.punti?.length > 1) {
    const totali = trend.punti.map((p) => ({
      periodo: p.periodo,
      tot: p.Netto + p.Erariali + p.Previdenziali + p.Varie,
    }));
    const peak = totali.reduce((a, b) => (b.tot > a.tot ? b : a), totali[0]);
    const scala = trend.mensile ? 'mensile' : 'annuale';
    push(
      `Guardando l'andamento ${scala}, il picco di spesa si registra a ${peak.periodo}, con ${euroParlato(peak.tot)}.`,
      { card: 'chart-trend' },
    );
  }

  // 10 · Dovuto vs Versato
  if (dovutoVersato?.length) {
    const totDovuto = dovutoVersato.reduce((s, d) => s + d.dovuto, 0);
    const totVersato = dovutoVersato.reduce((s, d) => s + d.versato, 0);
    const tasso = totDovuto > 0 ? (totVersato / totDovuto) * 100 : 0;
    const maxScarto = dovutoVersato.reduce((a, b) => (b.scarto > a.scarto ? b : a), dovutoVersato[0]);
    push(
      `Confrontando dovuto e versato, il tasso di versamento è del ${pct(tasso)}. Lo scarto più ampio è di ${maxScarto.amministrazione}, con ${euroParlato(maxScarto.scarto)} ancora da versare.`,
      { card: 'chart-dovutoversato', amministrazione: maxScarto.amministrazione },
    );
  }

  // 11 · Waterfall dal lordo al netto
  if (waterfall?.length) {
    const lordo = waterfall.find((s) => s.label === 'Lordo')?.delta ?? 0;
    const netto = waterfall.find((s) => s.label === 'Netto')?.delta ?? 0;
    const inc = lordo > 0 ? ((lordo - netto) / lordo) * 100 : 0;
    push(
      `Dal lordo al netto: su un lordo di ${euroParlato(lordo)}, le trattenute incidono per il ${pct(inc)}, lasciando un netto di ${euroParlato(netto)}.`,
      { card: 'chart-waterfall' },
    );
  }

  // 12 · Sintesi
  push(
    `In sintesi, per ${periodo} la spesa si concentra soprattutto su ${leader.amministrazione}${filters.voce === null ? ` e sulla voce ${topVoce.voce}` : ''}.`,
    { card: null },
  );

  return { title: `${periodo} · ${ambito}`, signature, beats };
}
