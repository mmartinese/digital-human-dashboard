// Header MEF snello (slim bar + wordmark OpenDAG), self-contained: niente asset
// SVG né logica di scroll. Riproduce gli elementi riconoscibili del progetto
// sorgente (fascia "Ministero dell'Economia e delle Finanze" + marchio OpenDAG).
export function MefHeader() {
  return (
    <header className="sticky top-0 z-40">
      {/* ── Fascia slim MEF ───────────────────────────────────────────────── */}
      <div style={{ backgroundColor: '#062466' }} className="w-full">
        <div className="max-w-[1400px] mx-auto px-6 md:px-10 h-12 flex items-center">
          <a
            href="https://www.mef.gov.it/"
            target="_blank"
            rel="noopener"
            className="text-white text-sm md:text-base no-underline"
            style={{ fontFamily: "'Titillium Web', sans-serif", fontWeight: 400 }}
          >
            <span className="hidden md:inline">Ministero dell'Economia e delle Finanze</span>
            <span className="md:hidden">MEF</span>
          </a>
        </div>
      </div>

      {/* ── Fascia brand: logo DAG–MEF + wordmark OpenDAG ─────────────────── */}
      <div className="w-full bg-white/95 backdrop-blur-md border-b border-primary/10">
        <div className="max-w-[1400px] mx-auto px-6 md:px-10 h-[88px] flex items-center justify-between gap-4">
          {/* Logo ufficiale DAG – MEF */}
          <a
            href="https://www.dag.mef.gov.it/index.html"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Vai al sito del DAG – Ministero dell'Economia e delle Finanze"
            className="flex items-center shrink-0"
          >
            <img
              src="/logo-dag-colore.svg"
              alt="DAG – MEF"
              className="h-12 md:h-[64px] w-auto object-contain"
            />
          </a>

          {/* Wordmark OpenDAG */}
          <a href="/" className="flex items-center gap-3 no-underline" style={{ textDecoration: 'none' }}>
            <span className="hidden md:block h-7 border-l border-primary/20" />
            <span
              className="select-none"
              style={{
                fontFamily: "'Titillium Web', sans-serif",
                fontSize: '1.75rem',
                letterSpacing: '0.02em',
                lineHeight: 1.2,
              }}
            >
              <span style={{ fontWeight: 300, color: '#26358c' }}>Open</span>
              <span style={{ fontWeight: 700, color: '#c69400' }}>DAG</span>
            </span>
          </a>
        </div>
      </div>
    </header>
  );
}
