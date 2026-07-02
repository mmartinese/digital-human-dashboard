// ───────────────────────────────────────────────────────────────────────────
// Controller client per l'avatar in streaming — **LiveAvatar** (HeyGen).
//
// NB: la vecchia API "Interactive Avatar" (@heygen/streaming-avatar) è stata
// DISMESSA (HTTP 410). Questo controller usa il nuovo SDK LiveAvatar.
// L'SDK è importato in modo DINAMICO (solo all'attivazione), così non pesa sul
// bundle e l'app funziona anche senza chiave.
//
// Flusso: /api/heygen-token (token LiveAvatar lato server) →
//   new LiveAvatarSession(token, { voiceChat:false }) →
//   evento SESSION_STREAM_READY → session.attach(<video>) →
//   session.repeat(testo) (parlato scriptato) →
//   eventi AVATAR_SPEAK_STARTED/ENDED per la sincronia dei beat.
// ───────────────────────────────────────────────────────────────────────────

export interface HeygenStartResult {
  ok: boolean;
  reason?: string;
}

interface StartOptions {
  onTalking?: (talking: boolean) => void;
  onDisconnect?: () => void;
}

export class HeygenAvatarController {
  private session: any = null;
  private ready = false;
  private pendingResolve: (() => void) | null = null;
  private pendingId: string | null = null;
  private onTalking?: (talking: boolean) => void;

  async start(videoEl: HTMLVideoElement, opts: StartOptions = {}): Promise<HeygenStartResult> {
    this.onTalking = opts.onTalking;
    // 1) token LiveAvatar (la chiave resta lato server)
    let cfg: any;
    try {
      const res = await fetch('/api/heygen-token', { method: 'POST' });
      cfg = await res.json();
    } catch (e) {
      return { ok: false, reason: `Token non raggiungibile: ${String(e)}` };
    }
    if (!cfg?.available) {
      return { ok: false, reason: cfg?.reason || 'Avatar non disponibile' };
    }

    // 2) SDK LiveAvatar (dynamic import)
    let mod: any;
    try {
      mod = await import('@heygen/liveavatar-web-sdk');
    } catch (e) {
      return { ok: false, reason: `SDK non caricato: ${String(e)}` };
    }
    const { LiveAvatarSession, SessionEvent, AgentEventsEnum } = mod;

    try {
      const session = new LiveAvatarSession(cfg.sessionToken, { voiceChat: false });
      this.session = session;

      // Stream pronto → aggancia audio/video all'elemento <video>
      session.on(SessionEvent.SESSION_STREAM_READY, () => {
        try {
          session.attach(videoEl);
          videoEl.play?.().catch(() => {});
        } catch { /* ignore */ }
      });

      // Stato "sta parlando" + risoluzione del beat corrente
      session.on(AgentEventsEnum.AVATAR_SPEAK_STARTED, () => {
        console.log('[LiveAvatar] AVATAR_SPEAK_STARTED');
        opts.onTalking?.(true);
      });
      session.on(AgentEventsEnum.AVATAR_SPEAK_ENDED, (ev: any) => {
        console.log('[LiveAvatar] AVATAR_SPEAK_ENDED', ev);
        opts.onTalking?.(false);
        if (this.pendingResolve && (!this.pendingId || !ev?.source_event_id || ev.source_event_id === this.pendingId)) {
          this.resolvePending();
        }
      });

      session.on(SessionEvent.SESSION_DISCONNECTED, () => {
        this.ready = false;
        this.resolvePending();
        opts.onDisconnect?.();
      });

      await session.start();
      this.ready = true;
      console.log('[LiveAvatar] sessione avviata · state =', session.state);
      return { ok: true };
    } catch (e: any) {
      this.ready = false;
      try { await this.session?.stop?.(); } catch { /* ignore */ }
      this.session = null;
      return { ok: false, reason: e?.message ? String(e.message) : String(e) };
    }
  }

  isReady(): boolean {
    return this.ready && !!this.session;
  }

  private resolvePending() {
    const r = this.pendingResolve;
    this.pendingResolve = null;
    this.pendingId = null;
    if (r) r();
  }

  /**
   * FULL mode: fa pronunciare il testo verbatim all'avatar (comando
   * avatar.speak_text). Risolve sull'evento AVATAR_SPEAK_ENDED (o a timeout).
   */
  speak(text: string): Promise<void> {
    return new Promise<void>((resolve) => {
      if (!this.session || !this.ready) return resolve();

      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        this.onTalking?.(false);
        resolve();
      };

      const arm = (id: string | null) => {
        this.pendingId = typeof id === 'string' ? id : null;
        this.pendingResolve = finish;
        this.onTalking?.(true);
        // Rete di sicurezza se l'evento ENDED non arriva.
        const ms = Math.min(45000, Math.max(4000, text.length * 90));
        setTimeout(() => {
          if (this.pendingResolve === finish) this.resolvePending();
          finish();
        }, ms);
      };

      try {
        console.log('[LiveAvatar] repeat →', JSON.stringify(text.slice(0, 80)), '| state =', this.session.state);
        const id = this.session.repeat(text);
        console.log('[LiveAvatar] repeat inviato, event_id =', id);
        arm(typeof id === 'string' ? id : null);
      } catch (e: any) {
        // Se repeat() finisce sul WebSocket (che vieta speak_text), forziamo il
        // data channel (topic agent-control), come previsto in FULL mode.
        console.warn('[LiveAvatar] repeat via SDK non riuscito, uso publishAgentControl:', e?.message ?? e);
        try {
          const event_id =
            typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : String(Date.now());
          this.session.publishAgentControl({ event_id, event_type: 'avatar.speak_text', text });
          console.log('[LiveAvatar] speak_text pubblicato su agent-control, event_id =', event_id);
          arm(event_id);
        } catch (e2) {
          console.warn('[LiveAvatar] publishAgentControl fallito:', e2);
          finish();
        }
      }
    });
  }

  /**
   * Modalità LITE (audio-driven): manda audio PCM 24kHz all'avatar, che fa
   * lip-sync. `base64Pcm` = PCM 16-bit mono 24kHz in base64 (dal TTS OpenAI).
   * Risolve alla durata dell'audio (ricavata dai byte PCM) o su evento ENDED.
   */
  speakAudio(base64Pcm: string): Promise<void> {
    return new Promise<void>((resolve) => {
      if (!this.session || !this.ready || !base64Pcm) return resolve();

      let done = false;
      const finish = () => {
        if (!done) {
          done = true;
          this.onTalking?.(false);
          resolve();
        }
      };

      try {
        // atob → stringa binaria (1 char = 1 byte PCM), esattamente il formato
        // che l'SDK si aspetta per lo splitting in chunk PCM 24kHz.
        const bin = atob(base64Pcm);
        const durationMs = (bin.length / (24000 * 2)) * 1000; // 24000 campioni/s · 2 byte
        console.log('[LiveAvatar] repeatAudio · bytes =', bin.length, '· durata ≈', Math.round(durationMs), 'ms');

        this.onTalking?.(true);
        const id = this.session.repeatAudio(bin);
        this.pendingId = typeof id === 'string' ? id : null;
        this.pendingResolve = finish;

        const ms = Math.max(1500, durationMs + 700);
        setTimeout(() => {
          if (this.pendingResolve === finish) this.resolvePending();
          finish();
        }, ms);
      } catch (e) {
        console.warn('[LiveAvatar] repeatAudio FALLITO:', e);
        finish();
      }
    });
  }

  /** Interrompe la battuta corrente (per stop/seek) e sblocca il beat in attesa. */
  interrupt(): void {
    try { this.session?.interrupt?.(); } catch { /* ignore */ }
    this.resolvePending();
  }

  async stop(): Promise<void> {
    this.ready = false;
    this.resolvePending();
    try { await this.session?.stop?.(); } catch { /* ignore */ }
    this.session = null;
  }
}
