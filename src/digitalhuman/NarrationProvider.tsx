import {
  createContext, useCallback, useContext, useEffect, useMemo, useRef, useState,
  type ReactNode,
} from 'react';

import type {
  BeatTarget, NarrationSpec, NarrateResponse, PlayableBeat,
} from './types';
import { HeygenAvatarController } from './heygenAvatar';

type Status = 'idle' | 'loading' | 'playing' | 'paused' | 'error';
type Engine = 'openai' | 'text' | 'fallback' | null;
type Medium = 'audio' | 'speech' | 'avatar' | 'timer' | null;
type AvatarStatus = 'off' | 'connecting' | 'ready' | 'error';

interface NarrationContextValue {
  status: Status;
  engine: Engine;
  error: string | null;
  title: string;
  playlist: PlayableBeat[];
  index: number;
  target: BeatTarget | null;
  autoNarrate: boolean;
  setAutoNarrate: (v: boolean) => void;
  prepare: (spec: NarrationSpec) => void;
  submit: (spec: NarrationSpec) => void;
  play: () => void;
  pause: () => void;
  resume: () => void;
  stop: () => void;
  seek: (i: number) => void;

  // ── Avatar realistico in streaming (HeyGen LiveAvatar) ──────────────────
  avatarStatus: AvatarStatus;
  avatarError: string | null;
  avatarTalking: boolean;
  /** Attiva l'avatar (serve l'elemento <video> a cui agganciare lo stream). */
  enableAvatar: (videoEl: HTMLVideoElement) => Promise<void>;
  disableAvatar: () => void;
}

const NarrationContext = createContext<NarrationContextValue | null>(null);

export function useNarration(): NarrationContextValue {
  const ctx = useContext(NarrationContext);
  if (!ctx) throw new Error('useNarration deve essere usato dentro <NarrationProvider>');
  return ctx;
}

interface CacheEntry {
  engine: Engine;
  title: string;
  playlist: PlayableBeat[];
}

export function NarrationProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>('idle');
  const [engine, setEngine] = useState<Engine>(null);
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState<string>('');
  const [playlist, setPlaylist] = useState<PlayableBeat[]>([]);
  const [index, setIndex] = useState<number>(-1);
  const [target, setTarget] = useState<BeatTarget | null>(null);
  const [autoNarrate, setAutoNarrateState] = useState<boolean>(true);

  // ── stato avatar streaming ──────────────────────────────────────────────────
  const [avatarStatus, setAvatarStatus] = useState<AvatarStatus>('off');
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [avatarTalking, setAvatarTalking] = useState<boolean>(false);
  const avatarRef = useRef<HeygenAvatarController | null>(null);
  const avatarReadyRef = useRef<boolean>(false);

  // ── refs imperativi (playback) ─────────────────────────────────────────────
  const specRef = useRef<NarrationSpec | null>(null);
  const playlistRef = useRef<PlayableBeat[]>([]);
  const tokenRef = useRef<{ cancelled: boolean } | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const utterRef = useRef<SpeechSynthesisUtterance | null>(null);
  const mediumRef = useRef<Medium>(null);
  const cancelTimerRef = useRef<(() => void) | null>(null);
  const cacheRef = useRef<Map<string, CacheEntry>>(new Map());
  const voiceRef = useRef<SpeechSynthesisVoice | null>(null);
  const autoRef = useRef<boolean>(true);

  const setAutoNarrate = useCallback((v: boolean) => {
    autoRef.current = v;
    setAutoNarrateState(v);
  }, []);

  // ── voce italiana per il fallback browser ──────────────────────────────────
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const pick = () => {
      const voices = window.speechSynthesis.getVoices();
      voiceRef.current =
        voices.find((v) => /^it(-|_)/i.test(v.lang)) ??
        voices.find((v) => /it/i.test(v.lang)) ??
        null;
    };
    pick();
    window.speechSynthesis.onvoiceschanged = pick;
    return () => { window.speechSynthesis.onvoiceschanged = null; };
  }, []);

  const stopActiveMedia = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (mediumRef.current === 'avatar' && avatarRef.current) {
      avatarRef.current.interrupt();
    }
    utterRef.current = null;
    if (cancelTimerRef.current) {
      cancelTimerRef.current();
      cancelTimerRef.current = null;
    }
    mediumRef.current = null;
  }, []);

  // ── riproduce un singolo beat, risolve quando finisce ──────────────────────
  const playBeat = useCallback((beat: PlayableBeat, token: { cancelled: boolean }) => {
    return new Promise<void>((resolve) => {
      if (token.cancelled) return resolve();

      // 0) Avatar streaming (FULL): l'agente HeyGen pronuncia il testo (repeat).
      if (avatarReadyRef.current && avatarRef.current) {
        mediumRef.current = 'avatar';
        avatarRef.current.speak(beat.text).then(() => resolve()).catch(() => resolve());
        return;
      }

      // 1) Voce sintetica OpenAI (quando l'avatar è spento)
      if (beat.audioBase64) {
        mediumRef.current = 'audio';
        const audio = new Audio(`data:${beat.mime};base64,${beat.audioBase64}`);
        audioRef.current = audio;
        const done = () => { audio.onended = null; audio.onerror = null; resolve(); };
        audio.onended = done;
        audio.onerror = done;
        audio.play().catch(done);
        return;
      }

      // 2) Fallback: voce del browser
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        mediumRef.current = 'speech';
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(beat.text);
        u.lang = 'it-IT';
        u.rate = 1;
        if (voiceRef.current) u.voice = voiceRef.current;
        utterRef.current = u;
        const done = () => resolve();
        u.onend = done;
        u.onerror = done;
        window.speechSynthesis.speak(u);
        return;
      }

      // 3) Nessuna voce disponibile: tempo di lettura stimato
      mediumRef.current = 'timer';
      const ms = Math.min(9000, Math.max(2500, beat.text.length * 55));
      const t = setTimeout(() => { cancelTimerRef.current = null; resolve(); }, ms);
      cancelTimerRef.current = () => { clearTimeout(t); resolve(); };
    });
  }, []);

  const runFrom = useCallback((start: number) => {
    stopActiveMedia();
    if (tokenRef.current) tokenRef.current.cancelled = true;
    const token = { cancelled: false };
    tokenRef.current = token;
    setStatus('playing');

    (async () => {
      const list = playlistRef.current;
      for (let i = start; i < list.length; i++) {
        if (token.cancelled) return;
        setIndex(i);
        setTarget(list[i].target);
        await playBeat(list[i], token);
        if (token.cancelled) return;
      }
      if (!token.cancelled) {
        setStatus('idle');
        setIndex(-1);
        setTarget(null);
        mediumRef.current = null;
      }
    })();
  }, [playBeat, stopActiveMedia]);

  const startPlaylist = useCallback((list: PlayableBeat[], eng: Engine) => {
    playlistRef.current = list;
    setPlaylist(list);
    setEngine(eng);
    runFrom(0);
  }, [runFrom]);

  const narrate = useCallback(async (spec: NarrationSpec) => {
    setError(null);
    setTitle(spec.title);

    // Avatar attivo → l'audio lo fornisce HeyGen (niente TTS OpenAI).
    const avatarMode = avatarReadyRef.current;
    const cacheKey = `${spec.signature}|${avatarMode ? 'avatar' : 'voice'}`;

    const cached = cacheRef.current.get(cacheKey);
    if (cached) {
      startPlaylist(cached.playlist, cached.engine);
      return;
    }

    setStatus('loading');
    stopActiveMedia();
    if (tokenRef.current) tokenRef.current.cancelled = true;

    try {
      const res = await fetch('/api/narrate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          beats: spec.beats.map((b) => ({ id: b.id, text: b.text })),
          audio: !avatarMode,
        }),
      });
      const data = (await res.json()) as NarrateResponse;

      const list: PlayableBeat[] = spec.beats.map((b) => {
        const a = data.beats?.find((x) => x.id === b.id);
        return {
          ...b,
          text: a?.text ?? b.text,
          audioBase64: a?.audioBase64 ?? null,
          mime: a?.mime ?? 'audio/mpeg',
        };
      });

      cacheRef.current.set(cacheKey, { engine: data.engine, title: spec.title, playlist: list });
      if (data.engine === 'fallback' && !avatarMode) {
        setError('Nessuna chiave OpenAI configurata: uso la voce del browser.');
      }
      startPlaylist(list, data.engine);
    } catch {
      const list: PlayableBeat[] = spec.beats.map((b) => ({ ...b, audioBase64: null, mime: 'audio/mpeg' }));
      setError('Backend non raggiungibile: uso la voce del browser.');
      startPlaylist(list, 'fallback');
    }
  }, [startPlaylist, stopActiveMedia]);

  // ── API pubblica ───────────────────────────────────────────────────────────
  const prepare = useCallback((spec: NarrationSpec) => {
    specRef.current = spec;
    setTitle(spec.title);
  }, []);

  const submit = useCallback((spec: NarrationSpec) => {
    specRef.current = spec;
    setTitle(spec.title);
    if (autoRef.current) narrate(spec);
  }, [narrate]);

  const play = useCallback(() => {
    if (specRef.current) narrate(specRef.current);
  }, [narrate]);

  const pause = useCallback(() => {
    if (mediumRef.current === 'avatar') return; // lo streaming non si mette in pausa
    if (mediumRef.current === 'audio' && audioRef.current && !audioRef.current.paused) {
      audioRef.current.pause();
    } else if (mediumRef.current === 'speech' && 'speechSynthesis' in window) {
      window.speechSynthesis.pause();
    }
    setStatus('paused');
  }, []);

  const resume = useCallback(() => {
    if (mediumRef.current === 'audio' && audioRef.current) {
      audioRef.current.play().catch(() => {});
    } else if (mediumRef.current === 'speech' && 'speechSynthesis' in window) {
      window.speechSynthesis.resume();
    }
    setStatus('playing');
  }, []);

  const stop = useCallback(() => {
    if (tokenRef.current) tokenRef.current.cancelled = true;
    stopActiveMedia();
    setStatus('idle');
    setIndex(-1);
    setTarget(null);
  }, [stopActiveMedia]);

  const seek = useCallback((i: number) => {
    if (i < 0 || i >= playlistRef.current.length) return;
    runFrom(i);
  }, [runFrom]);

  // ── avatar streaming: attivazione / disattivazione ──────────────────────────
  const enableAvatar = useCallback(async (videoEl: HTMLVideoElement) => {
    if (!videoEl || avatarStatus === 'connecting') return;
    setAvatarError(null);
    setAvatarStatus('connecting');

    const controller = new HeygenAvatarController();
    const startPromise = controller.start(videoEl, {
      onTalking: (t) => setAvatarTalking(t),
      onDisconnect: () => {
        avatarReadyRef.current = false;
        avatarRef.current = null;
        setAvatarTalking(false);
        setAvatarStatus('off');
      },
    });

    // In FULL l'agente HeyGen può metterci ~30s a entrare; oltre → errore.
    const timeout = new Promise<{ ok: false; reason: string }>((resolve) =>
      setTimeout(() => resolve({ ok: false, reason: 'Timeout di connessione (agente/WebRTC).' }), 40000),
    );

    const res = await Promise.race([startPromise, timeout]);

    if (res.ok) {
      avatarRef.current = controller;
      avatarReadyRef.current = true;
      setAvatarStatus('ready');
      cacheRef.current.clear(); // rigenera la narrazione in modalità avatar
    } else {
      avatarReadyRef.current = false;
      avatarRef.current = null;
      setAvatarStatus('error');
      setAvatarError(res.reason ?? 'Avatar non disponibile');
      controller.stop();
    }
  }, [avatarStatus]);

  const disableAvatar = useCallback(() => {
    if (tokenRef.current) tokenRef.current.cancelled = true;
    stopActiveMedia();
    setStatus('idle');
    setIndex(-1);
    setTarget(null);
    avatarReadyRef.current = false;
    const c = avatarRef.current;
    avatarRef.current = null;
    setAvatarTalking(false);
    setAvatarStatus('off');
    setAvatarError(null);
    cacheRef.current.clear();
    if (c) c.stop();
  }, [stopActiveMedia]);

  useEffect(() => {
    return () => {
      if (tokenRef.current) tokenRef.current.cancelled = true;
      stopActiveMedia();
      if (avatarRef.current) avatarRef.current.stop();
    };
  }, [stopActiveMedia]);

  const value = useMemo<NarrationContextValue>(() => ({
    status, engine, error, title, playlist, index, target, autoNarrate,
    setAutoNarrate, prepare, submit, play, pause, resume, stop, seek,
    avatarStatus, avatarError, avatarTalking, enableAvatar, disableAvatar,
  }), [
    status, engine, error, title, playlist, index, target, autoNarrate,
    setAutoNarrate, prepare, submit, play, pause, resume, stop, seek,
    avatarStatus, avatarError, avatarTalking, enableAvatar, disableAvatar,
  ]);

  return <NarrationContext.Provider value={value}>{children}</NarrationContext.Provider>;
}
