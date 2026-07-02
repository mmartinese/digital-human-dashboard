// ───────────────────────────────────────────────────────────────────────────
// Dati MOCKUP temporanei per la dashboard "Spesa per Retribuzione" (NoiPA).
// TODO: rimuovere quando sarà disponibile l'integrazione con le API reali.
// ───────────────────────────────────────────────────────────────────────────

export interface SpesaRetribuzioneKpi {
  /** Spesa complessiva per le retribuzioni, in miliardi di € (Mld) */
  spesaRetribuzioni: number;
  /** Variazione % della spesa rispetto al mese precedente */
  variazioneSpesa: number;
  /** Numero di voci di spesa distinte */
  vociDiSpesa: number;
  /** Numero di ministeri coinvolti */
  numeroMinisteri: number;
  /** Cedolini elaborati, in milioni (Mln) — 4° KPI provvisorio */
  cedoliniElaborati: number;
  /** Variazione % dei cedolini rispetto al mese precedente */
  variazioneCedolini: number;
  /** Costo medio per cedolino, in € (spesa totale / n° cedolini) */
  costoMedioCedolino: number;
  /** Variazione % del costo medio rispetto al mese precedente */
  variazioneCostoMedio: number;
  /** Incidenza delle trattenute (erariali + previdenziali) sul lordo, in % */
  incidenzaTrattenute: number;
  /** Variazione (punti %) dell'incidenza rispetto al mese precedente */
  variazioneIncidenza: number;
  /** Tasso di versamento: importo versato / importo dovuto, in % */
  tassoVersamento: number;
  /** Variazione (punti %) del tasso di versamento rispetto al mese precedente */
  variazioneVersamento: number;
  /** Periodo di riferimento dei KPI (formato "YYYY-MM"), non influenzato dai filtri */
  periodoCorrente: string;
}

export const SPESA_RETRIBUZIONE_KPI: SpesaRetribuzioneKpi = {
  spesaRetribuzioni:    7.83,
  variazioneSpesa:      0.71,
  vociDiSpesa:          4,
  numeroMinisteri:      5,
  cedoliniElaborati:    1.24,
  variazioneCedolini:   1.3,
  costoMedioCedolino:   2_980,
  variazioneCostoMedio: 0.9,
  incidenzaTrattenute:  38.4,
  variazioneIncidenza:  -0.3,
  tassoVersamento:      96.7,
  variazioneVersamento: 0.4,
  periodoCorrente:      '2026-05', // Maggio 2026
};

/** Anno/mese selezionati di default nei filtri della dashboard (Maggio 2026). */
export const SPESA_RETRIBUZIONE_DEFAULT_PERIODO = {
  anno: 2026,
  mese: 5,
};

/** Anni disponibili nel filtro Anno (2018–2026). */
export const SPESA_RETRIBUZIONE_ANNI: number[] = [
  2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026,
];

/** Mesi disponibili nel filtro Mese (1–12). */
export const SPESA_RETRIBUZIONE_MESI: number[] = [
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12,
];

/** Voci di spesa selezionabili ("Tutte" = nessuna selezione nel filtro). */
export const SPESA_RETRIBUZIONE_VOCI: string[] = [
  'Netto',
  'Varie',
  'Previdenziali',
  'Erariali',
];

/** Amministrazioni selezionabili (massimo 5 contemporaneamente). */
export const SPESA_RETRIBUZIONE_AMMINISTRAZIONI: string[] = [
  'Agenzia del Demanio',
  'Agenzia delle Dogane',
  'Agenzia delle Entrate',
  'Agenzia Industria Difese - AID',
  'Agenzia Italiana del Farmaco - AIFA',
  "Agenzia per l'Italia Digitale",
];

/** Numero massimo di amministrazioni selezionabili contemporaneamente. */
export const SPESA_RETRIBUZIONE_MAX_AMMINISTRAZIONI = 5;

// ── Ripartizione della spesa per voce (MOCKUP) ──────────────────────────────

export interface VoceSpesa {
  /** Voce di spesa: Netto | Erariali | Previdenziali | Varie */
  voce: string;
  /** Importo in euro */
  importo: number;
}

/** Importi base (€) per voce — riferiti a un mese, tutte le amministrazioni. */
const BASE_VOCE: Record<string, number> = {
  Netto:         4_300_000_000,
  Erariali:      1_570_000_000,
  Previdenziali: 1_410_000_000,
  Varie:           550_000_000,
};

function hashStr(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 1000;
  return h;
}

// Fattori deterministici: fanno variare importi e ripartizione al cambio dei filtri.
const annoFactor = (anno: number) => 0.80 + (anno - 2018) * 0.025;         // 2018→0.80 … 2026→0.98
const meseFactor = (mese: number) => 0.9 + 0.2 * (((mese * 7) % 12) / 11); // 0.9 … 1.1
const ammWeight  = (a: string) => {
  const idx = SPESA_RETRIBUZIONE_AMMINISTRAZIONI.indexOf(a);
  return idx >= 0 ? 1 / 6 + (idx - 2.5) * 0.012 : 0.05; // quote distinte, somma ≈ 1
};

/**
 * Ripartizione MOCKUP della spesa per voce, in risposta ai filtri selezionati.
 * TODO: sostituire con la chiamata API reale.
 */
export function getSpesaRipartizione(params: {
  anni: number[];             // vuoto = tutti gli anni
  mesi: number[];             // vuoto = tutti i mesi
  voce: string | null;        // null = tutte le voci
  amministrazioni: string[];  // vuoto = tutte
}): VoceSpesa[] {
  const { anni, mesi, voce, amministrazioni } = params;

  const anniList = anni.length > 0 ? anni : SPESA_RETRIBUZIONE_ANNI;
  const mesiList = mesi.length > 0 ? mesi : SPESA_RETRIBUZIONE_MESI;

  const fAnno = anniList.reduce((s, a) => s + annoFactor(a), 0);
  const fMese = mesiList.reduce((s, m) => s + meseFactor(m), 0);
  const fAmm = amministrazioni.length === 0
    ? 1
    : amministrazioni.reduce((s, a) => s + ammWeight(a), 0);

  const scale = fAnno * fMese * fAmm;
  const periodSeed =
    mesiList.reduce((s, m) => s + m, 0) * 3 +
    anniList.reduce((s, a) => s + (a - 2018), 0) * 5 +
    amministrazioni.reduce((s, a) => s + hashStr(a), 0);

  const voci = voce !== null ? [voce] : ['Netto', 'Erariali', 'Previdenziali', 'Varie'];

  return voci.map(v => {
    // Variazione per-voce così cambia la ripartizione (non solo il totale) coi filtri.
    const wobble = 1 + 0.18 * Math.sin((hashStr(v) + periodSeed) * 0.7);
    return { voce: v, importo: Math.max(0, Math.round((BASE_VOCE[v] ?? 0) * scale * wobble)) };
  });
}

export interface VociPerAmministrazione {
  amministrazione: string;
  /** Spesa totale dell'amministrazione (corona interna) */
  totale: number;
  /** Ripartizione per voce dell'amministrazione (corona esterna) */
  voci: VoceSpesa[];
}

/**
 * Spesa per amministrazione (corona interna) con ripartizione per voce
 * (corona esterna). Usa le amministrazioni selezionate (max 5) oppure,
 * se nessuna è selezionata, le prime 5 di default.
 * TODO: sostituire con la chiamata API reale.
 */
export function getSpesaPerAmministrazione(params: {
  anni: number[];
  mesi: number[];
  voce: string | null;
  amministrazioni: string[];
}): VociPerAmministrazione[] {
  const { anni, mesi, voce, amministrazioni } = params;
  const lista = amministrazioni.length > 0
    ? amministrazioni.slice(0, SPESA_RETRIBUZIONE_MAX_AMMINISTRAZIONI)
    : SPESA_RETRIBUZIONE_AMMINISTRAZIONI.slice(0, 5);

  return lista.map(a => {
    const voci = getSpesaRipartizione({ anni, mesi, voce, amministrazioni: [a] });
    const totale = voci.reduce((s, v) => s + v.importo, 0);
    return { amministrazione: a, totale, voci };
  });
}

// ── Dettaglio spesa per sotto-voce (MOCKUP, per il 100% stacked bar) ─────────

/** Le 11 sotto-voci in cui si scompongono le macro-voci di spesa. */
export const SOTTO_VOCI: string[] = [
  'Netto',
  'IRPEF',
  'Addizionali Regionali',
  'Addizionali Comunali',
  'IRAP',
  'Previdenziali a carico del datore di lavoro',
  'Previdenziali a carico del lavoratore',
  'Riscatti',
  'Ritenute Sindacali',
  'Prestiti',
  'Altre voci',
];

/** Scomposizione di ciascuna macro-voce nelle relative sotto-voci (quote). */
const SUB_SPLIT: Record<string, { sottoVoce: string; quota: number }[]> = {
  Netto: [{ sottoVoce: 'Netto', quota: 1 }],
  Erariali: [
    { sottoVoce: 'IRPEF',                 quota: 0.70 },
    { sottoVoce: 'Addizionali Regionali', quota: 0.12 },
    { sottoVoce: 'Addizionali Comunali',  quota: 0.06 },
    { sottoVoce: 'IRAP',                  quota: 0.12 },
  ],
  Previdenziali: [
    { sottoVoce: 'Previdenziali a carico del datore di lavoro', quota: 0.65 },
    { sottoVoce: 'Previdenziali a carico del lavoratore',       quota: 0.35 },
  ],
  Varie: [
    { sottoVoce: 'Riscatti',           quota: 0.25 },
    { sottoVoce: 'Ritenute Sindacali', quota: 0.20 },
    { sottoVoce: 'Prestiti',           quota: 0.30 },
    { sottoVoce: 'Altre voci',         quota: 0.25 },
  ],
};

export interface DettaglioAmministrazione {
  amministrazione: string;
  totale: number;
  sottoVoci: { sottoVoce: string; importo: number }[];
}

/**
 * Dettaglio MOCKUP della spesa per sotto-voce, per amministrazione.
 * Una barra per amministrazione (selezionate o 5 di default), scomposta
 * nelle 11 sotto-voci. TODO: sostituire con la chiamata API reale.
 */
export function getDettaglioSpesa(params: {
  anni: number[];
  mesi: number[];
  voce: string | null;
  amministrazioni: string[];
}): DettaglioAmministrazione[] {
  return getSpesaPerAmministrazione(params).map(a => {
    const sottoVoci: { sottoVoce: string; importo: number }[] = [];
    a.voci.forEach(macro => {
      const splits = SUB_SPLIT[macro.voce] ?? [{ sottoVoce: macro.voce, quota: 1 }];
      splits.forEach(s => {
        const w = 1 + 0.10 * Math.sin(hashStr(a.amministrazione + s.sottoVoce) * 0.5);
        sottoVoci.push({
          sottoVoce: s.sottoVoce,
          importo:   Math.max(0, Math.round(macro.importo * s.quota * w)),
        });
      });
    });
    const totale = sottoVoci.reduce((s, v) => s + v.importo, 0);
    return { amministrazione: a.amministrazione, totale, sottoVoci };
  });
}

// ── Parametri comuni dei grafici (alias del tipo usato sopra) ────────────────

export interface SpesaParams {
  anni: number[];             // vuoto = tutti gli anni
  mesi: number[];             // vuoto = tutti i mesi
  voce: string | null;        // null = tutte le voci
  amministrazioni: string[];  // vuoto = tutte
}

const MONTH_ABBR = ['Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu', 'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic'];

// ── Grafico A · Trend temporale della spesa (MOCKUP) ─────────────────────────

export interface TrendSpesaPunto {
  /** Etichetta periodo: anno ("2026") o mese abbreviato ("Mag") */
  periodo: string;
  Netto: number;
  Erariali: number;
  Previdenziali: number;
  Varie: number;
}

function puntoSpesa(periodo: string, anni: number[], mesi: number[], p: SpesaParams): TrendSpesaPunto {
  const voci = getSpesaRipartizione({ anni, mesi, voce: p.voce, amministrazioni: p.amministrazioni });
  const map = Object.fromEntries(voci.map(v => [v.voce, v.importo]));
  return {
    periodo,
    Netto:         map.Netto ?? 0,
    Erariali:      map.Erariali ?? 0,
    Previdenziali: map.Previdenziali ?? 0,
    Varie:         map.Varie ?? 0,
  };
}

/**
 * Trend della spesa nel tempo, scomposto per macro-voce (stacked).
 * Con un solo anno selezionato → andamento MENSILE (12 mesi di quell'anno).
 * Con più anni (o nessuno) → andamento ANNUALE (un punto per anno).
 * TODO: sostituire con la chiamata API reale.
 */
export function getTrendSpesa(p: SpesaParams): { mensile: boolean; punti: TrendSpesaPunto[] } {
  const anniSel = p.anni.length > 0 ? [...p.anni].sort((a, b) => a - b) : SPESA_RETRIBUZIONE_ANNI;
  if (anniSel.length === 1) {
    const anno = anniSel[0];
    const punti = SPESA_RETRIBUZIONE_MESI.map(m => puntoSpesa(MONTH_ABBR[m - 1], [anno], [m], p));
    return { mensile: true, punti };
  }
  const punti = anniSel.map(a => puntoSpesa(String(a), [a], p.mesi, p));
  return { mensile: false, punti };
}

// ── Grafico B · Dovuto vs Versato per amministrazione (MOCKUP) ───────────────

export interface DovutoVersato {
  amministrazione: string;
  dovuto: number;
  versato: number;
  /** Scarto = dovuto − versato */
  scarto: number;
}

/**
 * Confronto tra oneri dovuti e versati per amministrazione (tabella versamenti).
 * Il dovuto è stimato dalle voci Erariali + Previdenziali; il versato applica un
 * tasso < 1 deterministico per amministrazione. TODO: sostituire con API reale.
 */
export function getDovutoVersato(p: SpesaParams): DovutoVersato[] {
  return getSpesaPerAmministrazione(p).map(a => {
    const dovuto = a.voci
      .filter(v => v.voce === 'Erariali' || v.voce === 'Previdenziali')
      .reduce((s, v) => s + v.importo, 0);
    const ratio = 0.90 + (hashStr(a.amministrazione) % 90) / 1000; // 0.90 … 0.989
    const versato = Math.round(dovuto * ratio);
    return { amministrazione: a.amministrazione, dovuto, versato, scarto: dovuto - versato };
  });
}

// ── Grafico C · Waterfall "dal lordo al netto" (MOCKUP) ──────────────────────

export interface WaterfallStep {
  label: string;
  /** Variazione del passo: positiva (lordo iniziale) o negativa (trattenute) */
  delta: number;
  /** Tipo di passo: totale (start/end) oppure trattenuta */
  tipo: 'totale' | 'trattenuta';
}

/**
 * Scomposizione dal lordo al netto per il periodo selezionato:
 * Lordo → −Erariali → −Previdenziali → −Varie → Netto.
 * TODO: sostituire con la chiamata API reale.
 */
export function getWaterfallLordoNetto(p: SpesaParams): WaterfallStep[] {
  const voci = getSpesaRipartizione({ ...p, voce: null }); // sempre tutte le voci
  const map = Object.fromEntries(voci.map(v => [v.voce, v.importo]));
  const lordo = (map.Netto ?? 0) + (map.Erariali ?? 0) + (map.Previdenziali ?? 0) + (map.Varie ?? 0);
  return [
    { label: 'Lordo',         delta: lordo,                    tipo: 'totale' },
    { label: 'Erariali',      delta: -(map.Erariali ?? 0),     tipo: 'trattenuta' },
    { label: 'Previdenziali', delta: -(map.Previdenziali ?? 0), tipo: 'trattenuta' },
    { label: 'Varie',         delta: -(map.Varie ?? 0),        tipo: 'trattenuta' },
    { label: 'Netto',         delta: map.Netto ?? 0,           tipo: 'totale' },
  ];
}
