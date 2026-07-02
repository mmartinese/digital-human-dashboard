// ───────────────────────────────────────────────────────────────────────────
// Dev API per l'avatar in streaming — **LiveAvatar** (HeyGen).
//
// NB: la vecchia API "Interactive Avatar" (streaming.create_token) è stata
// DISMESSA (HTTP 410). Qui si usa la nuova API LiveAvatar.
//
// POST /api/heygen-token
//   resp: { available, sessionToken?, sessionId?, reason? }
//
// Genera un session token da LIVEAVATAR_API_KEY (che resta SOLO lato server) e
// dall'avatar scelto. Il client lo passa a LiveAvatarSession dell'SDK.
// Senza chiave/avatar risponde { available:false } → il client resta in
// modalità voce + highlight.
// ───────────────────────────────────────────────────────────────────────────

import type { IncomingMessage, ServerResponse } from 'http';

export interface HeygenConfig {
  /** API key LiveAvatar (da app.liveavatar.com/developers). */
  apiKey: string;
  /** avatar_id (UUID) — vedi `npm run heygen:discover`. */
  avatarId: string;
  /** voice_id (UUID) per la persona in FULL mode — vedi `npm run heygen:discover`. */
  voiceId: string;
  /** Qualità video: very_high | high | medium | low. */
  quality: string;
  language: string;
  /** Sessione di test (potenzialmente senza consumo crediti). */
  isSandbox: boolean;
}

const LIVEAVATAR_TOKEN_URL = 'https://api.liveavatar.com/v1/sessions/token';

function sendJson(res: ServerResponse, status: number, obj: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(obj));
}

export function createHeygenTokenHandler(cfg: HeygenConfig) {
  return async (req: IncomingMessage, res: ServerResponse, next: (err?: unknown) => void) => {
    if (req.method !== 'POST') return next();

    if (!cfg.apiKey) {
      return sendJson(res, 200, { available: false, reason: 'LIVEAVATAR_API_KEY non configurata' });
    }
    if (!cfg.avatarId) {
      return sendJson(res, 200, {
        available: false,
        reason: 'LIVEAVATAR_AVATAR_ID non configurato (esegui: npm run heygen:discover)',
      });
    }

    try {
      const r = await fetch(LIVEAVATAR_TOKEN_URL, {
        method: 'POST',
        headers: {
          'X-API-KEY': cfg.apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          // Modalità FULL: HeyGen fornisce agente/voce; noi iniettiamo il testo
          // verbatim con session.repeat() (comando avatar.speak_text). La persona
          // inline definisce la voce e la lingua.
          mode: 'FULL',
          avatar_id: cfg.avatarId,
          is_sandbox: cfg.isSandbox,
          avatar_persona: {
            language: cfg.language || 'it',
            ...(cfg.voiceId ? { voice_id: cfg.voiceId } : {}),
          },
          video_settings: { quality: cfg.quality || 'high', encoding: 'H264' },
        }),
      });

      if (!r.ok) {
        const body = await r.text().catch(() => '');
        return sendJson(res, 200, { available: false, reason: `LiveAvatar ${r.status}: ${body.slice(0, 300)}` });
      }

      const data = await r.json();
      const token = data?.data?.session_token;
      if (!token) {
        return sendJson(res, 200, { available: false, reason: 'session_token assente nella risposta LiveAvatar' });
      }
      return sendJson(res, 200, {
        available: true,
        sessionToken: token,
        sessionId: data?.data?.session_id,
      });
    } catch (e) {
      return sendJson(res, 200, { available: false, reason: String(e) });
    }
  };
}
