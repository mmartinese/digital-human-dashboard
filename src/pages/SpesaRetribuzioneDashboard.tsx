import { AnimatePresence, motion } from 'framer-motion';
import { Banknote, ChevronDown, Filter, Info, Percent, Receipt, Wallet, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

import { StatCard } from '@/components/ui/StatCard';
import { MultiSelectFilter } from '@/components/ui/MultiSelectFilter';
import { SingleSelectFilter } from '@/components/ui/FilterPanel';
import { ActiveFilterChips } from '@/components/charts/pensioni/ActiveFilterChips';
import { RipartizioneSpesaPieChart } from '@/components/charts/noipa/spesaritribuzione/RipartizioneSpesaPieChart';
import { DettaglioSpesaBarChart } from '@/components/charts/noipa/spesaritribuzione/DettaglioSpesaBarChart';
import { SpesaTabella } from '@/components/charts/noipa/spesaritribuzione/SpesaTabella';
import { TrendSpesaChart } from '@/components/charts/noipa/spesaritribuzione/TrendSpesaChart';
import { DovutoVersatoChart } from '@/components/charts/noipa/spesaritribuzione/DovutoVersatoChart';
import { WaterfallLordoNettoChart } from '@/components/charts/noipa/spesaritribuzione/WaterfallLordoNettoChart';
import {
  FILTER_COLOR_ANNO,
  FILTER_COLOR_MESE,
  FILTER_COLOR_MINISTERO,
  FILTER_COLOR_PENSIONE,
} from '@/constants/colors';
import {
  SPESA_RETRIBUZIONE_KPI,
  SPESA_RETRIBUZIONE_ANNI,
  SPESA_RETRIBUZIONE_MESI,
  SPESA_RETRIBUZIONE_VOCI,
  SPESA_RETRIBUZIONE_AMMINISTRAZIONI,
  SPESA_RETRIBUZIONE_MAX_AMMINISTRAZIONI,
  SPESA_RETRIBUZIONE_DEFAULT_PERIODO,
  getSpesaPerAmministrazione,
  getDettaglioSpesa,
  getTrendSpesa,
  getDovutoVersato,
  getWaterfallLordoNetto,
} from '@/data/noipa/spesaritribuzione/spesaRetribuzioneMock';
import { Highlightable } from '@/digitalhuman/Highlightable';
import { useNarration } from '@/digitalhuman/NarrationProvider';
import { buildSpesaNarration } from '@/digitalhuman/buildNarration';

const MONTH_NAMES: Record<number, string> = {
  1: 'Gennaio',  2: 'Febbraio', 3: 'Marzo',     4: 'Aprile',
  5: 'Maggio',   6: 'Giugno',   7: 'Luglio',    8: 'Agosto',
  9: 'Settembre',10: 'Ottobre', 11: 'Novembre', 12: 'Dicembre',
};

function formatPeriodo(periodo: string): string {
  const [anno, mese] = periodo.split('-');
  return `${MONTH_NAMES[Number(mese)] ?? mese} ${anno}`;
}

const toggle = <T,>(arr: T[], val: T): T[] =>
  arr.includes(val) ? arr.filter(v => v !== val) : [...arr, val];

export function SpesaRetribuzioneDashboard() {
  const [showInfo, setShowInfo] = useState(false);

  // ── Filtri (default: Maggio 2026; Anno/Mese multi, vuoto = Tutti) ─────────
  const [selAnni,            setSelAnni]            = useState<number[]>([SPESA_RETRIBUZIONE_DEFAULT_PERIODO.anno]);
  const [selMesi,            setSelMesi]            = useState<number[]>([SPESA_RETRIBUZIONE_DEFAULT_PERIODO.mese]);
  const [selVoce,            setSelVoce]            = useState<string | null>(null); // null = Tutte
  const [selAmministrazioni, setSelAmministrazioni] = useState<string[]>([]);

  // MOCKUP: KPI provvisori, da sostituire con i dati reali dall'API.
  const kpi = SPESA_RETRIBUZIONE_KPI;

  // MOCKUP: spesa per amministrazione (anelli annidati), ricalcolata coi filtri.
  const perAmministrazione = useMemo(
    () => getSpesaPerAmministrazione({
      anni:            selAnni,
      mesi:            selMesi,
      voce:            selVoce,
      amministrazioni: selAmministrazioni,
    }),
    [selAnni, selMesi, selVoce, selAmministrazioni],
  );

  // MOCKUP: dettaglio per sotto-voce e amministrazione (per il 100% stacked bar).
  const dettaglio = useMemo(
    () => getDettaglioSpesa({
      anni:            selAnni,
      mesi:            selMesi,
      voce:            selVoce,
      amministrazioni: selAmministrazioni,
    }),
    [selAnni, selMesi, selVoce, selAmministrazioni],
  );

  // MOCKUP: dati dei 3 grafici in prova (Trend, Dovuto/Versato, Waterfall).
  const filtri = { anni: selAnni, mesi: selMesi, voce: selVoce, amministrazioni: selAmministrazioni };
  const trendSpesa     = useMemo(() => getTrendSpesa(filtri),         [selAnni, selMesi, selVoce, selAmministrazioni]); // eslint-disable-line react-hooks/exhaustive-deps
  const dovutoVersato  = useMemo(() => getDovutoVersato(filtri),      [selAnni, selMesi, selVoce, selAmministrazioni]); // eslint-disable-line react-hooks/exhaustive-deps
  const waterfall      = useMemo(() => getWaterfallLordoNetto(filtri), [selAnni, selMesi, selVoce, selAmministrazioni]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Digital human: narrazione + highlight sincronizzati ai filtri ─────────
  const { submit, prepare, target } = useNarration();
  const lastSig = useRef<string | null>(null);

  useEffect(() => {
    const spec = buildSpesaNarration({
      filters: { anni: selAnni, mesi: selMesi, voce: selVoce, amministrazioni: selAmministrazioni },
      kpi,
      perAmministrazione,
      dettaglio,
      trend: trendSpesa,
      dovutoVersato,
      waterfall,
    });
    // Primo render: prepara senza far partire la voce.
    if (lastSig.current === null) {
      lastSig.current = spec.signature;
      prepare(spec);
      return;
    }
    // Cambio filtro reale: spiega (debounce per evitare narrazioni a raffica).
    if (spec.signature !== lastSig.current) {
      lastSig.current = spec.signature;
      const t = setTimeout(() => submit(spec), 300);
      return () => clearTimeout(t);
    }
  }, [perAmministrazione, dettaglio]); // eslint-disable-line react-hooks/exhaustive-deps

  // Highlight della torta quando l'assistente parla della ripartizione.
  const ripHighlight =
    target?.card === 'chart-ripartizione'
      ? { amministrazione: target.amministrazione, voce: target.voce }
      : null;

  // Amministrazione: massimo 5 selezionabili contemporaneamente.
  const toggleAmministrazione = (value: string) => {
    setSelAmministrazioni(prev => {
      if (prev.includes(value)) return prev.filter(a => a !== value);
      if (prev.length >= SPESA_RETRIBUZIONE_MAX_AMMINISTRAZIONI) return prev;
      return [...prev, value];
    });
  };

  // ── Filtri non temporali (Voce di Spesa + Amministrazione) ───────────────
  const nonTemporalCount = (selVoce !== null ? 1 : 0) + selAmministrazioni.length;
  const clearNonTemporal = () => {
    setSelVoce(null);
    setSelAmministrazioni([]);
  };

  // ── Chips filtri attivi ──────────────────────────────────────────────────
  const chipsGroups = [
    {
      items:    selAnni.map(String),
      color:    FILTER_COLOR_ANNO,
      onRemove: (v: string) => setSelAnni(prev => prev.filter(a => String(a) !== v)),
    },
    {
      items:    selMesi.map(String),
      color:    FILTER_COLOR_MESE,
      getLabel: (m: string) => MONTH_NAMES[Number(m)] ?? m,
      onRemove: (v: string) => setSelMesi(prev => prev.filter(m => String(m) !== v)),
    },
    {
      items:    selVoce !== null ? [selVoce] : [],
      color:    FILTER_COLOR_PENSIONE,
      onRemove: () => setSelVoce(null),
    },
    {
      items:     selAmministrazioni,
      color:     FILTER_COLOR_MINISTERO,
      maxLength: 30,
      onRemove:  (v: string) => setSelAmministrazioni(prev => prev.filter(a => a !== v)),
    },
  ];

  return (
    <div className="space-y-4">

      {/* ── Info categoria ──────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-2 w-full">
        <button
          onClick={() => setShowInfo(v => !v)}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-primary/20 bg-primary/5 text-xs font-medium text-primary hover:bg-primary/10 transition-colors"
        >
          <Info className="w-3.5 h-3.5 shrink-0" />
          Spesa per Retribuzione NoiPA
          <ChevronDown className={`w-3.5 h-3.5 shrink-0 transition-transform ${showInfo ? 'rotate-180' : ''}`} />
        </button>
        <AnimatePresence>
          {showInfo && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="text-xs text-muted-foreground bg-muted/40 border border-border rounded-lg px-4 py-3 w-full leading-relaxed space-y-2">
                <p>Analisi della spesa ripartita per tipologia di voce. La consultazione può essere effettuata per Amministrazione, anno/mese di competenza e voce di spesa.</p>
                <p>Per le Amministrazioni per le quali NoiPA dispone il pagamento, i dati visualizzati coincidono con i pagamenti effettuati. Per le Amministrazioni che provvedono autonomamente al pagamento delle retribuzioni, i dati visualizzati sono quelli calcolati.</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ── KPI cards (fissi, non influenzati dai filtri) ─────────────────── */}
      <div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Highlightable id="kpi-spesa">
            <StatCard
              title="Spesa per le retribuzioni"
              value={kpi.spesaRetribuzioni}
              icon={Wallet}
              suffix=" Mld"
              decimals={2}
              trend={kpi.variazioneSpesa}
              delay={0}
            />
          </Highlightable>
          <Highlightable id="kpi-costo">
            <StatCard
              title="Costo medio per cedolino"
              value={kpi.costoMedioCedolino}
              icon={Receipt}
              prefix="€ "
              trend={kpi.variazioneCostoMedio}
              delay={100}
            />
          </Highlightable>
          <Highlightable id="kpi-incidenza">
            <StatCard
              title="Incidenza trattenute"
              value={kpi.incidenzaTrattenute}
              icon={Percent}
              suffix=" %"
              decimals={1}
              trend={kpi.variazioneIncidenza}
              delay={200}
            />
          </Highlightable>
          <Highlightable id="kpi-versamento">
            <StatCard
              title="Tasso di versamento"
              value={kpi.tassoVersamento}
              icon={Banknote}
              suffix=" %"
              decimals={1}
              trend={kpi.variazioneVersamento}
              delay={300}
            />
          </Highlightable>
        </div>
        <p className="text-xs text-muted-foreground -mt-1 mb-1 flex items-center justify-start gap-1.5">
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-gold shrink-0" />
          Indicatori riferiti a <strong className="text-foreground">{formatPeriodo(kpi.periodoCorrente)}</strong> — non influenzati dai filtri di selezione.{' '}·{' '}<sup>*</sup> Il trend temporale fa riferimento al mese precedente
        </p>
      </div>

      {/* ── Filtri ──────────────────────────────────────────────────────────── */}
      <div className="apple-card p-6">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
            <Filter className="h-4 w-4" />
            <span>Filtri Dati</span>
          </div>

          {/* Anno (multi, con "Tutti") */}
          <MultiSelectFilter
            label="Anno"
            options={SPESA_RETRIBUZIONE_ANNI.map(a => ({ value: String(a), label: String(a) }))}
            selected={selAnni.map(String)}
            onToggle={v => setSelAnni(prev => toggle(prev, Number(v)))}
            onClearAll={() => setSelAnni([])}
            color={FILTER_COLOR_ANNO}
            contentWidth="w-40"
          />

          {/* Mese (multi, con "Tutti") */}
          <MultiSelectFilter
            label="Mese"
            options={SPESA_RETRIBUZIONE_MESI.map(m => ({ value: String(m), label: MONTH_NAMES[m] ?? String(m) }))}
            selected={selMesi.map(String)}
            onToggle={v => setSelMesi(prev => toggle(prev, Number(v)))}
            onClearAll={() => setSelMesi([])}
            color={FILTER_COLOR_MESE}
            contentWidth="w-52"
          />

          {/* Voce di Spesa (singola: "Tutte" oppure una sola voce) */}
          <SingleSelectFilter
            label="Voce di Spesa"
            options={[
              { value: 'tutte', label: 'Tutte' },
              ...SPESA_RETRIBUZIONE_VOCI.map(v => ({ value: v, label: v })),
            ]}
            selected={selVoce ?? 'tutte'}
            onSelect={v => setSelVoce(!v || v === 'tutte' ? null : v)}
            color={FILTER_COLOR_PENSIONE}
            contentWidth="w-52"
            required
            inactiveValue="tutte"
          />

          {/* Amministrazione (multi, max 5, senza "Tutti") */}
          <MultiSelectFilter
            label="Amministrazione"
            options={SPESA_RETRIBUZIONE_AMMINISTRAZIONI.map(a => ({ value: a, label: a }))}
            selected={selAmministrazioni}
            onToggle={toggleAmministrazione}
            onClearAll={() => setSelAmministrazioni([])}
            color={FILTER_COLOR_MINISTERO}
            contentWidth="w-80"
            showAllOption={false}
            hint={`Massimo ${SPESA_RETRIBUZIONE_MAX_AMMINISTRAZIONI} amministrazioni selezionabili`}
          />

          {nonTemporalCount > 0 && (
            <button
              onClick={clearNonTemporal}
              className="h-9 inline-flex items-center gap-1 px-3 text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              <X className="h-3 w-3" />
              Rimuovi filtri ({nonTemporalCount})
            </button>
          )}
        </div>
        <ActiveFilterChips groups={chipsGroups} />
      </div>

      {/* ── Grafici: Ripartizione (torta) + Dettaglio % (barre) ─────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
        <Highlightable id="chart-ripartizione">
          <RipartizioneSpesaPieChart data={perAmministrazione} highlight={ripHighlight} />
        </Highlightable>
        <Highlightable id="chart-dettaglio">
          <DettaglioSpesaBarChart data={dettaglio} />
        </Highlightable>
      </div>

      {/* ── Tabelle apribili (Ripartizione € + Percentuale dettaglio) ──────── */}
      <SpesaTabella
        title="Dati visualizzati in forma tabellare: Ripartizione della spesa"
        data={dettaglio}
        mode="euro"
        showTotale
      />
      <SpesaTabella
        title="Dati visualizzati in forma tabellare: Percentuale del dettaglio della spesa per il periodo selezionato"
        data={dettaglio}
        mode="percent"
        note="Dettaglio arrotondato alla seconda cifra decimale"
      />

      {/* ── Grafici in PROVA (da valutare quali tenere) ─────────────────────── */}
      <div className="pt-2">
        <p className="text-xs font-medium text-muted-foreground flex items-center gap-1.5 mb-2">
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-gold shrink-0" />
          Grafici in prova — da valutare quali mantenere
        </p>
        <div className="space-y-4">
          <Highlightable id="chart-trend">
            <TrendSpesaChart data={trendSpesa} />
          </Highlightable>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
            <Highlightable id="chart-dovutoversato">
              <DovutoVersatoChart data={dovutoVersato} />
            </Highlightable>
            <Highlightable id="chart-waterfall">
              <WaterfallLordoNettoChart data={waterfall} />
            </Highlightable>
          </div>
        </div>
      </div>

    </div>
  );
}
