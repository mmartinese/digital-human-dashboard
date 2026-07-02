import { useRef, useState } from 'react';
import {
  Sparkles, Play, Pause, Square, RotateCcw, Loader2, ChevronDown, Volume2, Cpu, User, Video, VideoOff,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useNarration } from './NarrationProvider';

export function NarrationPlayer() {
  const {
    status, engine, error, title, playlist, index,
    autoNarrate, setAutoNarrate, play, pause, resume, stop, seek,
    avatarStatus, avatarError, enableAvatar, disableAvatar,
  } = useNarration();

  const [open, setOpen] = useState(true);
  const videoRef = useRef<HTMLVideoElement>(null);

  const isPlaying = status === 'playing';
  const isPaused = status === 'paused';
  const isLoading = status === 'loading';
  const hasPlaylist = playlist.length > 0;

  const avatarOn = avatarStatus === 'ready';
  const avatarConnecting = avatarStatus === 'connecting';

  const statusLabel =
    avatarConnecting ? 'Connessione avatar…'
    : isLoading ? 'Preparo la spiegazione…'
    : isPlaying ? 'Sto parlando…'
    : isPaused ? 'In pausa'
    : hasPlaylist ? 'Pronto · premi riproduci'
    : 'In attesa di un filtro';

  const badge =
    avatarOn ? { icon: <User className="w-3 h-3" />, label: 'Avatar' }
    : engine === 'openai' ? { icon: <Volume2 className="w-3 h-3" />, label: 'OpenAI' }
    : engine === 'fallback' ? { icon: <Cpu className="w-3 h-3" />, label: 'browser' }
    : null;

  const toggleAvatar = () => {
    if (avatarOn || avatarConnecting) disableAvatar();
    else if (videoRef.current) enableAvatar(videoRef.current);
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 w-[340px] max-w-[calc(100vw-2rem)]">
      <div className="apple-card overflow-hidden">
        {/* Header */}
        <div className="flex items-center gap-3 px-4 py-3 bg-[hsl(var(--primary))] text-primary-foreground">
          <div className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center shrink-0">
            {isLoading || avatarConnecting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold leading-tight">Assistente dati</p>
            <p className="text-[11px] text-white/70 truncate">{statusLabel}</p>
          </div>
          <button
            onClick={() => setOpen((v) => !v)}
            className="p-1 rounded-md hover:bg-white/10 transition-colors"
            aria-label={open ? 'Comprimi' : 'Espandi'}
          >
            <ChevronDown className={cn('w-4 h-4 transition-transform', !open && 'rotate-180')} />
          </button>
        </div>

        {open && (
          <div className="p-4 space-y-3">
            {/* Video avatar in streaming (montato sempre, nascosto quando spento) */}
            <div className={cn('relative rounded-xl overflow-hidden bg-black', avatarStatus === 'off' && 'hidden')}>
              <video ref={videoRef} autoPlay playsInline className="w-full aspect-video object-cover bg-black" />
              {avatarConnecting && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-white/85 bg-black/60">
                  <Loader2 className="w-6 h-6 animate-spin" />
                  <span className="text-xs">Avvio avatar in streaming…</span>
                </div>
              )}
            </div>

            {avatarStatus === 'error' && avatarError && (
              <p className="text-[11px] text-amber-600">Avatar non disponibile: {avatarError}</p>
            )}

            {title && (
              <p className="text-xs text-muted-foreground">
                Stato corrente: <span className="font-medium text-foreground">{title}</span>
              </p>
            )}

            {/* Controlli */}
            <div className="flex items-center gap-2">
              {isPlaying && !avatarOn ? (
                <button
                  onClick={pause}
                  className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition"
                >
                  <Pause className="w-4 h-4" /> Pausa
                </button>
              ) : isPaused ? (
                <button
                  onClick={resume}
                  className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition"
                >
                  <Play className="w-4 h-4" /> Riprendi
                </button>
              ) : (
                <button
                  onClick={play}
                  disabled={isLoading}
                  className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition disabled:opacity-50"
                >
                  {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                  Spiega
                </button>
              )}

              <button
                onClick={play}
                disabled={isLoading || !hasPlaylist}
                className="inline-flex items-center justify-center h-9 w-9 rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition disabled:opacity-40"
                aria-label="Ripeti dall'inizio"
                title="Ripeti dall'inizio"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              <button
                onClick={stop}
                disabled={!isPlaying && !isPaused}
                className="inline-flex items-center justify-center h-9 w-9 rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition disabled:opacity-40"
                aria-label="Ferma"
                title="Ferma"
              >
                <Square className="w-4 h-4" />
              </button>

              {/* Toggle avatar streaming */}
              <button
                onClick={toggleAvatar}
                className={cn(
                  'ml-auto inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-sm font-medium transition',
                  avatarOn
                    ? 'bg-primary/10 text-primary border border-primary/20'
                    : 'border border-border text-muted-foreground hover:text-foreground hover:bg-muted',
                )}
                title={avatarOn || avatarConnecting ? 'Disattiva avatar' : 'Attiva avatar in streaming'}
              >
                {avatarConnecting ? <Loader2 className="w-4 h-4 animate-spin" /> : avatarOn ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
                {avatarConnecting ? 'Annulla' : 'Avatar'}
              </button>
            </div>

            {/* Toggle auto-narrazione + motore voce */}
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={autoNarrate}
                  onChange={(e) => setAutoNarrate(e.target.checked)}
                  className="accent-[hsl(var(--primary))] w-3.5 h-3.5"
                />
                Spiega automaticamente ad ogni filtro
              </label>
              {badge && (
                <span className="inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-muted text-muted-foreground">
                  {badge.icon}
                  {badge.label}
                </span>
              )}
            </div>

            {error && <p className="text-[11px] text-amber-600">{error}</p>}

            {/* Transcript */}
            {hasPlaylist && (
              <div className="max-h-40 overflow-y-auto rounded-lg border border-border/60 divide-y divide-border/40">
                {playlist.map((b, i) => (
                  <button
                    key={b.id}
                    onClick={() => seek(i)}
                    className={cn(
                      'w-full text-left px-3 py-2 text-xs leading-snug transition-colors',
                      i === index
                        ? 'bg-primary/10 text-foreground font-medium'
                        : 'text-muted-foreground hover:bg-muted',
                    )}
                  >
                    {b.text}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
