// ─────────────────────────────────────────────────────────────────────────────
// Palette condivisa della dashboard "Spesa per Retribuzione".
// Blu e oro sono ESATTAMENTE quelli delle dashboard Amministrazioni / Amministrati
// (blu hue 212, oro hue 43 sat 96%); teal/verde/viola sono usati solo dove non
// esiste un equivalente brand. Le sotto-voci sono tonalità della loro famiglia.
// ─────────────────────────────────────────────────────────────────────────────

/** Blu brand (= Amministrazioni BLUE / Amministrati blue). */
export const BRAND_BLU = 'hsl(212,70%,28%)';
/** Oro brand (= Amministrazioni GOLD). */
export const BRAND_ORO = 'hsl(43,96%,50%)';

/** Colore fisso per macro-voce. */
export const MACRO_VOCE_COLORS: Record<string, string> = {
  Netto:         BRAND_BLU,            // blu brand
  Erariali:      BRAND_ORO,            // oro brand
  Previdenziali: 'hsl(172,100%,26%)',  // teal (nessun equivalente brand)
  Varie:         'hsl(120,45%,38%)',   // verde (nessun equivalente brand)
};

/**
 * Colore base per ogni amministrazione (corona interna della torta).
 * Le voci della corona esterna sono tonalità di questo colore (vedi shadeVoce).
 * Blu e oro coincidono con i colori brand di Amministrazioni / Amministrati.
 */
export const MINISTERO_BASE: { h: number; s: number; l: number }[] = [
  { h: 212, s: 70, l: 28 }, // blu brand
  { h: 43,  s: 96, l: 50 }, // oro brand
  { h: 172, s: 70, l: 33 }, // teal
  { h: 280, s: 50, l: 53 }, // viola
  { h: 130, s: 42, l: 42 }, // verde
];

/** Variazione di luminosità per voce: dal Netto (più scuro) alle Varie (più chiaro). */
const VOCE_LIGHT_DELTA: Record<string, number> = {
  Netto:         -4,
  Erariali:       10,
  Previdenziali:  24,
  Varie:          36,
};

const clampL = (l: number) => Math.max(18, Math.min(86, l));

/** Colore pieno dell'amministrazione i-esima. */
export const ministeroColor = (i: number): string => {
  const c = MINISTERO_BASE[i % MINISTERO_BASE.length];
  return `hsl(${c.h}, ${c.s}%, ${clampL(c.l)}%)`;
};

/** Tonalità della voce come shade del colore dell'amministrazione i-esima. */
export const shadeVoce = (i: number, voce: string): string => {
  const c = MINISTERO_BASE[i % MINISTERO_BASE.length];
  return `hsl(${c.h}, ${c.s}%, ${clampL(c.l + (VOCE_LIGHT_DELTA[voce] ?? 12))}%)`;
};

/** Colore fisso per ogni sotto-voce, come tonalità della macro-voce di appartenenza. */
export const SOTTO_VOCE_COLORS: Record<string, string> = {
  // Netto (blu brand)
  'Netto':                                       BRAND_BLU,
  // Erariali (oro brand + tonalità)
  'IRPEF':                                       'hsl(43,96%,40%)',
  'Addizionali Regionali':                       'hsl(43,96%,52%)',
  'Addizionali Comunali':                        'hsl(43,90%,64%)',
  'IRAP':                                        'hsl(40,85%,74%)',
  // Previdenziali (teal)
  'Previdenziali a carico del datore di lavoro': 'hsl(172,100%,24%)',
  'Previdenziali a carico del lavoratore':       'hsl(174,55%,44%)',
  // Varie (verde)
  'Riscatti':                                    'hsl(120,45%,30%)',
  'Ritenute Sindacali':                          'hsl(122,38%,44%)',
  'Prestiti':                                    'hsl(130,33%,57%)',
  'Altre voci':                                  'hsl(105,38%,70%)',
};
