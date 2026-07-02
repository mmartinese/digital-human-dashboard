// ───────────────────────────────────────────────────────────────────────────
// Tipi condivisi del layer "digital human" (Fase 1: voce + highlight).
// ───────────────────────────────────────────────────────────────────────────

/** Id delle card/grafici evidenziabili nella dashboard. */
export type CardId =
  | 'kpi-spesa'
  | 'kpi-costo'
  | 'kpi-incidenza'
  | 'kpi-versamento'
  | 'chart-ripartizione'
  | 'chart-dettaglio'
  | 'chart-trend'
  | 'chart-dovutoversato'
  | 'chart-waterfall';

/** Bersaglio dell'highlight per un singolo "beat" della narrazione. */
export interface BeatTarget {
  /** Card/grafico da evidenziare (null = nessun highlight, es. intro/sintesi). */
  card: CardId | null;
  /** Elemento specifico dentro al grafico (es. una fetta della torta). */
  amministrazione?: string;
  voce?: string;
}

/**
 * Un "beat" = una frase della narrazione + ciò che evidenzia.
 * Il `text` è lo scheletro DETERMINISTICO: i numeri sono già iniettati qui,
 * l'LLM (lato server) può solo rifinire la prosa senza toccarli.
 */
export interface NarrationBeat {
  id: string;
  text: string;
  target: BeatTarget;
}

/** Output del builder client-side: tutto ciò che serve per narrare uno stato. */
export interface NarrationSpec {
  /** Etichetta leggibile dello stato (periodo + ambito). */
  title: string;
  beats: NarrationBeat[];
  /** Firma dello stato dei filtri: usata per la cache. */
  signature: string;
}

// ── Contratto con la dev API /api/narrate ────────────────────────────────────

export interface NarrateRequestBeat {
  id: string;
  text: string;
}

export interface NarrateRequest {
  beats: NarrateRequestBeat[];
  voice?: string;
  /** false quando la voce la fa l'avatar HeyGen → il server salta il TTS. */
  audio?: boolean;
}

export interface NarrateResponseBeat {
  id: string;
  /** Testo effettivamente pronunciato (eventualmente rifinito, numeri invariati). */
  text: string;
  /** Audio MP3 in base64, oppure null se TTS non disponibile (→ voce browser). */
  audioBase64: string | null;
  mime: string;
}

export interface NarrateResponse {
  /**
   * 'openai'   = voce sintetica reale (TTS)
   * 'text'     = solo testo rifinito (voce fornita dall'avatar HeyGen)
   * 'fallback' = nessuna chiave → voce del browser
   */
  engine: 'openai' | 'text' | 'fallback';
  model?: string;
  beats: NarrateResponseBeat[];
  error?: string;
}

/** Beat pronto per la riproduzione: spec (con target) + audio dal server. */
export interface PlayableBeat extends NarrationBeat {
  audioBase64: string | null;
  mime: string;
}
