import { useEffect, useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { LucideIcon, ArrowUp, ArrowDown, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StatCardProps {
  title: string;
  value: number | string;
  icon: LucideIcon;
  description?: string;

  /** Prefisso da mostrare prima del numero (es. "€") */
  prefix?: string;
  /** Suffisso da mostrare dopo il numero (es. "Mld", "M") */
  suffix?: string;
  /** Numero di decimali per l'animazione (default: 0) */
  decimals?: number;

  /** Crescita percentuale MoM */
  trend?: number;

  delay?: number;
}

function AnimatedNumber({ value, decimals = 0 }: { value: number; decimals?: number }) {
  const [displayValue, setDisplayValue] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  const displayRef = useRef(0);   // ultimo valore mostrato, per animare da → a
  const inViewRef = useRef(false); // la card è già entrata in viewport almeno una volta

  // Tiene aggiornato displayRef con l'ultimo valore renderizzato
  useEffect(() => { displayRef.current = displayValue; }, [displayValue]);

  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;

    const animateTo = (target: number) => {
      const from = displayRef.current;
      if (from === target) return;
      const duration = 1200;
      const steps = 60;
      let step = 0;
      timer = setInterval(() => {
        step++;
        const current = from + (target - from) * (step / steps);
        setDisplayValue(step >= steps ? target : parseFloat(current.toFixed(decimals)));
        if (step >= steps && timer) clearInterval(timer);
      }, duration / steps);
    };

    // Se la card è già stata vista, i dati arrivati dopo (es. KPI dall'API)
    // animano subito senza dover rientrare in viewport.
    if (inViewRef.current) {
      animateTo(value);
      return () => { if (timer) clearInterval(timer); };
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          inViewRef.current = true;
          animateTo(value);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );
    if (ref.current) observer.observe(ref.current);

    return () => {
      observer.disconnect();
      if (timer) clearInterval(timer);
    };
  }, [value, decimals]);

  return (
    <span ref={ref}>
      {decimals > 0
        ? displayValue.toFixed(decimals)
        : new Intl.NumberFormat('it-IT').format(displayValue)
      }
    </span>
  );
}

function formatTrend(v: number): string {
  const abs = Math.abs(v);
  if (abs >= 0.1)  return v.toFixed(1);
  if (abs >= 0.01) return v.toFixed(2);
  return v.toFixed(3);
}

export function StatCard({
  title,
  value,
  icon: Icon,
  description,
  prefix,
  suffix,
  decimals = 0,
  trend,
  delay = 0
}: StatCardProps) {
  const numericValue = typeof value === 'number' ? value : null;

  return (
    <motion.div
      className="apple-card p-4 relative overflow-hidden group"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: delay / 1000 }}
      whileHover={{ y: -4 }}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-primary/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

      <div className="relative">
        <div className="flex items-start justify-between mb-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
            <Icon className="w-5 h-5 text-primary" />
          </div>

          {/* TREND INDICATOR */}
          {trend !== undefined && (
            <motion.div
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              className={cn(
                'flex items-center gap-1 text-xs font-medium px-3 py-1.5 rounded-full',
                trend > 0
                  ? ''
                  : trend < 0
                  ? 'bg-red-500/10 text-red-600'
                  : 'bg-gray-500/10 text-gray-600'
              )}
              style={trend > 0 ? {
                backgroundColor: 'rgba(16, 185, 129, 0.1)',
                color: 'hsl(172, 100%, 26%)'
              } : {}}
            >
              {trend > 0 ? (
                <>
                  <ArrowUp className="w-3.5 h-3.5" />
                  +{formatTrend(trend)}%<sup>*</sup>
                </>
              ) : trend < 0 ? (
                <>
                  <ArrowDown className="w-3.5 h-3.5" />
                  {formatTrend(trend)}%<sup>*</sup>
                </>
              ) : (
                <span className="text-sm font-bold">=</span>
              )}
            </motion.div>
          )}
        </div>

        <div className="space-y-1">
          <p className="text-sm font-medium text-muted-foreground">{title}</p>

          <p className="text-3xl font-bold text-foreground tracking-tight">
            {numericValue !== null ? (
              <>{prefix}<AnimatedNumber value={numericValue} decimals={decimals} />{suffix}</>
            ) : value}
          </p>

          {description && (
            <p className="text-xs text-muted-foreground">{description}</p>
          )}

        </div>
      </div>
    </motion.div>
  );
}
