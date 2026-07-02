/**
 * PALETTE COLORI UNIFICATA
 * Applicata a tutte le dashboard: Amministrati, Amministrazioni, Rapporti, Trattamento Economico
 * Tema: Bianco, Blu, Oro, Nero
 */

export const UNIFIED_COLORS = {
  // Colori primari del tema
  primary: '#0066CC',        // Blu principale
  gold: '#C69400',          // Oro
  white: '#FFFFFF',         // Bianco
  black: '#1A1A1A',         // Nero (quasi nero per migliore leggibilità)

  // Colori secondari per variazioni
  secondary: '#0052A3',     // Blu scuro
  lightBlue: '#3399FF',     // Blu chiaro
  darkGold: '#A37800',      // Oro scuro
  lightGold: '#FFD700',     // Oro chiaro

  // Grigi per supporto
  gray50: '#F9FAFB',
  gray100: '#F3F4F6',
  gray200: '#E5E7EB',
  gray300: '#D1D5DB',
  gray400: '#9CA3AF',
  gray500: '#6B7280',
  gray600: '#4B5563',
  gray700: '#374151',
  gray800: '#1F2937',
  gray900: '#111827',

  // Array di colori per grafici multipli (basato su blu e oro)
  chart: [
    '#0066CC',   // Blu principale
    '#C69400',   // Oro
    '#0052A3',   // Blu scuro
    '#FFD700',   // Oro chiaro
    '#3399FF',   // Blu chiaro
    '#A37800',   // Oro scuro
    '#005580',   // Blu-teal
    '#E6B800',   // Giallo oro
  ],

  // Colori di stato (usando il tema principale)
  success: '#0066CC',       // Blu per successo
  warning: '#C69400',       // Oro per warning
  danger: '#1A1A1A',        // Nero per danger/errore
  info: '#3399FF',          // Blu chiaro per info
};

/**
 * PALETTE HSL (per compatibilità con Recharts e animazioni)
 */
export const UNIFIED_COLORS_HSL = {
  primary: 'hsl(210, 100%, 40%)',      // Blu
  gold: 'hsl(45, 100%, 39%)',          // Oro
  white: 'hsl(0, 0%, 100%)',           // Bianco
  black: 'hsl(0, 0%, 10%)',            // Nero

  secondary: 'hsl(210, 100%, 32%)',    // Blu scuro
  lightBlue: 'hsl(210, 100%, 60%)',    // Blu chiaro
  darkGold: 'hsl(45, 100%, 32%)',      // Oro scuro
  lightGold: 'hsl(45, 100%, 50%)',     // Oro chiaro

  // Array per grafici
  chart: [
    'hsl(210, 100%, 40%)',   // Blu principale
    'hsl(45, 100%, 39%)',    // Oro
    'hsl(210, 100%, 32%)',   // Blu scuro
    'hsl(45, 100%, 50%)',    // Oro chiaro
    'hsl(210, 100%, 60%)',   // Blu chiaro
    'hsl(45, 100%, 32%)',    // Oro scuro
    'hsl(195, 100%, 26%)',   // Blu-teal
    'hsl(48, 100%, 45%)',    // Giallo oro
  ]
};

/**
 * Gradients per effetti visivi
 */
export const GRADIENTS = {
  bluePrimary: 'linear-gradient(135deg, #0066CC 0%, #3399FF 100%)',
  goldPrimary: 'linear-gradient(135deg, #C69400 0%, #FFD700 100%)',
  blueGold: 'linear-gradient(135deg, #0066CC 0%, #C69400 100%)',
  subtle: 'linear-gradient(135deg, #F9FAFB 0%, #E5E7EB 100%)',
};

/**
 * Opacità per overlay e stati
 */
export const OPACITY = {
  disabled: 0.5,
  hover: 0.8,
  pressed: 0.9,
  overlay: 0.1,
  tooltip: 0.95,
};

// ─── Colori brand MEF (hex) per inline styles e contesti non-Tailwind ────────

export const MEF_COLORS = {
  blue:        '#00297a',  // MEF Primary Blue
  blueMid:     '#003399',  // MEF Blue Medium
  blueLight:   '#004db3',  // MEF Blue Light
  blueAccent:  '#4d6fa8',  // MEF Blue Accent
  gold:        '#C69400',  // MEF Gold
  goldDark:    '#bf8000',  // MEF Gold Dark
};

// ─── Decoratori visivi Hero Section ──────────────────────────────────────────

export const HERO_DECORATIVE = {
  orbBlue1:          'radial-gradient(circle, rgba(96, 165, 250, 0.4) 0%, rgba(59, 130, 246, 0) 70%)',
  orbBlue2:          'radial-gradient(circle, rgba(147, 197, 253, 0.3) 0%, rgba(59, 130, 246, 0) 70%)',
  orbBlue3:          'radial-gradient(circle, rgba(191, 219, 254, 0.4) 0%, rgba(96, 165, 250, 0) 70%)',
  orbGold:           'radial-gradient(circle, rgba(198, 148, 0, 0.3) 0%, transparent 70%)',
  gridLine:          'rgba(255, 255, 255, 0.05)',
  svgStrokeStrong:   'rgba(255,255,255,0.3)',
  svgStrokeMedium:   'rgba(255,255,255,0.2)',
  svgStrokeMedLight: 'rgba(255,255,255,0.15)',
  svgStrokeLight:    'rgba(255,255,255,0.1)',
};

// ─── Colori SVG per grafici (fill su elementi SVG) ───────────────────────────

export const CHART_SVG_COLORS = {
  white:       '#ffffff',
  whiteSubtle: 'rgba(255,255,255,0.6)',
  whiteShadow: 'rgba(255,255,255,0.3)',
};

// ─── Palette home page (donut chart blu/oro, 17 voci) ────────────────────────

export const HOME_CHART_PALETTE: string[] = [
  UNIFIED_COLORS_HSL.primary,    // Blu principale
  UNIFIED_COLORS_HSL.gold,       // Oro
  UNIFIED_COLORS_HSL.secondary,  // Blu scuro
  UNIFIED_COLORS_HSL.lightGold,  // Oro chiaro
  UNIFIED_COLORS_HSL.lightBlue,  // Blu chiaro
  UNIFIED_COLORS_HSL.darkGold,   // Oro scuro
  'hsl(210, 100%, 50%)',         // Blu medio
  'hsl(45, 100%, 55%)',          // Oro luminoso
  'hsl(210, 100%, 35%)',         // Blu profondo
  'hsl(45, 100%, 45%)',          // Oro dorato
  'hsl(210, 80%, 65%)',          // Blu pastello
  'hsl(45, 80%, 60%)',           // Oro pastello
  'hsl(210, 100%, 28%)',         // Blu navy
  'hsl(45, 100%, 35%)',          // Oro scurissimo
  'hsl(210, 60%, 70%)',          // Blu lavanda
  'hsl(45, 60%, 65%)',           // Oro tenue
  'hsl(210, 100%, 22%)',         // Blu notte
];

// ─── Palette MEF per grafici pensioni ─────────────────────────────────────────

export const CHART_COLORS = [
  "hsl(221,90%,31%)",  // blu MEF
  "hsl(43,93%,40%)",   // oro MEF
  "hsl(172,100%,26%)", // teal
  "hsl(120,45%,38%)",  // verde
  "hsl(280,60%,50%)",  // viola
  "hsl(30,90%,50%)",   // arancio
  "hsl(200,80%,45%)",  // celeste
  "hsl(155,50%,35%)",  // verde scuro
  "hsl(340,70%,50%)",  // rosa
  "hsl(50,85%,40%)",   // giallo scuro
];

export const MICRO_COLORS = [
  "hsl(221,90%,31%)",
  "hsl(43,93%,40%)",
  "hsl(172,100%,26%)",
  "hsl(120,45%,38%)",
  "hsl(280,60%,50%)",
  "hsl(30,90%,50%)",
  "hsl(200,80%,45%)",
  "hsl(155,50%,35%)",
];

export const TREND_YEAR_COLORS = [
  "hsl(221,90%,31%)",
  "hsl(43,93%,40%)",
  "hsl(172,100%,26%)",
  "hsl(0,60%,55%)",
  "hsl(280,60%,50%)",
  "hsl(30,90%,50%)",
  "hsl(200,80%,45%)",
  "hsl(120,45%,38%)",
  "hsl(340,70%,50%)",
  "hsl(50,85%,40%)",
];

export const COLOR_DIRETTA   = "hsl(221,90%,31%)";
export const COLOR_INDIRETTA = "hsl(43,93%,40%)";

/**
 * Colori raw HSL (senza hsl()) per MultiSelectFilter / ActiveFilterChips.
 * Usati nei campi `color` che costruiscono stili inline via template string.
 */
export const FILTER_COLOR_ANNO      = "221 90% 31%";  // blu MEF
export const FILTER_COLOR_MESE      = "172 100% 26%"; // teal
export const FILTER_COLOR_REGIONE   = "30 90% 50%";   // arancio
export const FILTER_COLOR_TIPO      = "0 60% 55%";    // rosso
export const FILTER_COLOR_PENSIONE  = "280 60% 50%";  // viola
// Alias semantici per il dashboard Amministrazione (stessi valori cromatici)
export const FILTER_COLOR_MINISTERO = FILTER_COLOR_REGIONE;  // arancio
export const FILTER_COLOR_CAPITOLO  = FILTER_COLOR_TIPO;     // rosso
