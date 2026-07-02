import { motion } from 'framer-motion';

export type DashboardTab = 'amministrazioni' | 'amministrati' | 'spesaRetribuzione' | 'rapportiLavoro';

interface HeroProps {
  activeTab: DashboardTab;
  setActiveTab: (tab: DashboardTab) => void;
  tabs: { key: DashboardTab; label: string }[];
}

// Hero section "MEF / NoiPA" replicata dal progetto sorgente (portale-dati-fe).
// Rispetto all'originale, la spaziatura superiore è ridotta perché qui l'header
// è in flusso normale (non fixed).
export function HeroSectionDashboard({ activeTab, setActiveTab, tabs }: HeroProps) {
  return (
    <section className="relative pt-10 pb-4 md:pt-12 md:pb-6 overflow-hidden bg-gradient-to-br from-blue-50 via-white to-blue-50">
      <div className="relative z-10 max-w-4xl mx-auto text-center px-6">
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-4xl md:text-5xl font-bold text-foreground mb-3 mt-2"
        >
          <span className="text-primary">Dati Stipendiali</span>{' '}
          <span className="text-gold-dark">NoiPA</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.15 }}
          className="text-sm text-muted-foreground mb-3 max-w-2xl mx-auto"
        >
          Esplora dati pubblici interattivi e statistiche dettagliate di NoiPA.
        </motion.p>

        {/* Tab selector */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.6 }}
          className="flex flex-wrap gap-3 justify-center items-center"
        >
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`px-7 py-3 rounded-xl font-semibold text-sm transition-all duration-200 shadow-sm ${
                activeTab === tab.key
                  ? 'bg-primary text-primary-foreground shadow-md scale-105'
                  : 'bg-white/80 text-foreground hover:bg-white border border-primary/20 hover:shadow'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
