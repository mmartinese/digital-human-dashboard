import { useEffect, useRef } from 'react';

/**
 * Avatar locale animato (presenter 2D). Il lip-sync è pilotato dall'ampiezza
 * dell'audio in riproduzione (AnalyserNode). Nessun WebRTC, nessun servizio
 * esterno: funziona ovunque, offline e senza costi.
 */
export function AvatarFace({
  speaking,
  analyser,
  className,
}: {
  speaking: boolean;
  analyser: AnalyserNode | null;
  className?: string;
}) {
  const mouthRef = useRef<SVGEllipseElement>(null);
  const leftEyeRef = useRef<SVGGElement>(null);
  const rightEyeRef = useRef<SVGGElement>(null);
  const ringRef = useRef<SVGCircleElement>(null);

  const speakingRef = useRef(speaking);
  speakingRef.current = speaking;

  useEffect(() => {
    let raf = 0;
    let data: Uint8Array | null = null;
    let level = 0;
    let phase = 0;
    let frame = 0;

    const loop = () => {
      frame++;
      let target = 0;

      if (analyser) {
        if (!data || data.length !== analyser.fftSize) data = new Uint8Array(analyser.fftSize);
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) {
          const v = (data[i] - 128) / 128;
          sum += v * v;
        }
        const rms = Math.sqrt(sum / data.length);
        target = Math.min(1, rms * 3.4);
      }

      // Sta parlando ma l'analyser non dà segnale (voce del browser) → oscillazione sintetica.
      if (speakingRef.current && target < 0.06) {
        phase += 0.4;
        target = 0.22 + 0.18 * Math.abs(Math.sin(phase));
      }
      if (!speakingRef.current) target = 0;

      level += (target - level) * 0.4;

      if (mouthRef.current) {
        mouthRef.current.setAttribute('ry', String(1.5 + level * 13));
        mouthRef.current.setAttribute('rx', String(16 - level * 3.5));
      }
      if (ringRef.current) {
        ringRef.current.setAttribute('opacity', String(0.15 + (speakingRef.current ? level * 0.55 : 0)));
      }

      // Blink periodico (~ogni 3.5s), o occhi socchiusi quando parla ogni tanto.
      const blinking = frame % 210 > 203;
      const s = blinking ? 0.08 : 1;
      leftEyeRef.current?.setAttribute('transform', `translate(76 92) scale(1 ${s})`);
      rightEyeRef.current?.setAttribute('transform', `translate(124 92) scale(1 ${s})`);

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [analyser]);

  return (
    <svg viewBox="0 0 200 210" className={className} role="img" aria-label="Assistente virtuale">
      <defs>
        <linearGradient id="dh-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="hsl(210 100% 96%)" />
          <stop offset="100%" stopColor="hsl(210 60% 88%)" />
        </linearGradient>
        <clipPath id="dh-clip"><rect x="0" y="0" width="200" height="210" rx="14" /></clipPath>
      </defs>

      <g clipPath="url(#dh-clip)">
        <rect x="0" y="0" width="200" height="210" fill="url(#dh-bg)" />

        {/* Alone che pulsa quando parla */}
        <circle ref={ringRef} cx="100" cy="96" r="78" fill="hsl(var(--primary))" opacity="0.15" />

        {/* Spalle / abito (blu MEF) */}
        <path d="M28 210 C34 168 66 150 100 150 C134 150 166 168 172 210 Z" fill="hsl(var(--primary))" />
        <path d="M100 150 L88 176 L100 186 L112 176 Z" fill="hsl(0 0% 100% / 0.9)" />

        {/* Collo */}
        <rect x="86" y="132" width="28" height="26" rx="12" fill="#e3a878" />

        {/* Testa */}
        <ellipse cx="100" cy="96" rx="52" ry="58" fill="#efc09a" />

        {/* Capelli */}
        <path d="M48 92 C48 52 152 52 152 92 C152 74 138 44 100 44 C62 44 48 74 48 92 Z" fill="#3b2f2a" />
        <path d="M50 96 C46 78 52 60 62 54 C56 70 58 84 60 96 Z" fill="#3b2f2a" />
        <path d="M150 96 C154 78 148 60 138 54 C144 70 142 84 140 96 Z" fill="#3b2f2a" />

        {/* Sopracciglia */}
        <rect x="66" y="80" width="22" height="4" rx="2" fill="#5b4a40" />
        <rect x="112" y="80" width="22" height="4" rx="2" fill="#5b4a40" />

        {/* Occhi (g centrati sull'origine per il blink) */}
        <g ref={leftEyeRef} transform="translate(76 92)">
          <ellipse rx="9" ry="11" fill="#fff" />
          <circle cx="0" cy="1" r="4.5" fill="#2a2320" />
        </g>
        <g ref={rightEyeRef} transform="translate(124 92)">
          <ellipse rx="9" ry="11" fill="#fff" />
          <circle cx="0" cy="1" r="4.5" fill="#2a2320" />
        </g>

        {/* Naso */}
        <path d="M100 100 L95 116 Q100 120 105 116 Z" fill="#e0a074" />

        {/* Bocca (animata dal lip-sync) */}
        <ellipse ref={mouthRef} cx="100" cy="130" rx="16" ry="1.5" fill="#7d3b3b" />
      </g>
    </svg>
  );
}
