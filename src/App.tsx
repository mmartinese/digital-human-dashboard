import { useState } from 'react';
import { BarChart3 } from 'lucide-react';

import { SpesaRetribuzioneDashboard } from '@/pages/SpesaRetribuzioneDashboard';
import { MefHeader } from '@/components/layout/MefHeader';
import { HeroSectionDashboard, type DashboardTab } from '@/components/layout/HeroSectionDashboard';
import { NarrationProvider } from '@/digitalhuman/NarrationProvider';
import { NarrationPlayer } from '@/digitalhuman/NarrationPlayer';
import { LiveAvatarTest } from '@/digitalhuman/LiveAvatarTest';

const heroTabs: { key: DashboardTab; label: string }[] = [
  { key: 'amministrazioni', label: 'Amministrazioni' },
  { key: 'amministrati', label: 'Amministrati' },
  { key: 'spesaRetribuzione', label: 'Spesa per Retribuzione' },
  { key: 'rapportiLavoro', label: 'Rapporti di Lavoro' },
];

function ComingSoon({ label }: { label: string }) {
  return (
    <div className="apple-card p-12 flex flex-col items-center justify-center text-center gap-2 text-muted-foreground">
      <BarChart3 className="w-8 h-8 opacity-40" />
      <p className="text-sm">
        La sezione <strong className="text-foreground">{label}</strong> non è inclusa in questa demo.
      </p>
      <p className="text-xs">L'assistente vocale è attivo sulla dashboard “Spesa per Retribuzione”.</p>
    </div>
  );
}

export default function App() {
  // Di default mostriamo la dashboard su cui è attivo l'assistente vocale.
  const [activeTab, setActiveTab] = useState<DashboardTab>('spesaRetribuzione');

  // Pagina di test isolata per lo streaming LiveAvatar: apri con #avatar-test
  if (typeof window !== 'undefined' && window.location.hash === '#avatar-test') {
    return <LiveAvatarTest />;
  }

  return (
    <NarrationProvider>
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-50">
        <MefHeader />
        <HeroSectionDashboard activeTab={activeTab} setActiveTab={setActiveTab} tabs={heroTabs} />

        <main className="max-w-[1400px] mx-auto px-6 pt-2 pb-28">
          {activeTab === 'spesaRetribuzione' ? (
            <SpesaRetribuzioneDashboard />
          ) : (
            <ComingSoon label={heroTabs.find((t) => t.key === activeTab)?.label ?? ''} />
          )}
        </main>
      </div>

      {/* Pannello assistente (digital human, Fase 1: voce + highlight) */}
      <NarrationPlayer />
    </NarrationProvider>
  );
}
