// Helper di formattazione in italiano per la narrazione.
// I numeri vengono prodotti QUI in modo deterministico e iniettati nel testo.

const nf = (min = 0, max = 0) =>
  new Intl.NumberFormat('it-IT', { minimumFractionDigits: min, maximumFractionDigits: max });

/** Importo in euro reso leggibile a voce (miliardi / milioni / euro). */
export function euroParlato(v: number): string {
  const abs = Math.abs(v);
  if (abs >= 1_000_000_000) {
    return `${nf(0, 2).format(v / 1_000_000_000)} miliardi di euro`;
  }
  if (abs >= 1_000_000) {
    return `${nf(0, 1).format(v / 1_000_000)} milioni di euro`;
  }
  if (abs >= 1_000) {
    return `${nf(0, 0).format(v)} euro`;
  }
  return `${nf(0, 0).format(v)} euro`;
}

/** Percentuale con N decimali, virgola italiana e simbolo %. */
export function pct(v: number, decimals = 1): string {
  return `${nf(0, decimals).format(v)}%`;
}

/** Numero generico con eventuali decimali. */
export function num(v: number, decimals = 0): string {
  return nf(0, decimals).format(v);
}

/** Parola per descrivere un trend percentuale (in crescita / in calo / stabile). */
export function trendParole(variazione: number): string {
  if (variazione > 0.05) return `in crescita dello ${pct(Math.abs(variazione))}`;
  if (variazione < -0.05) return `in calo dello ${pct(Math.abs(variazione))}`;
  return 'sostanzialmente stabile';
}
