// ───────────────────────────────────────────────────────────────────────────
// Dev API per la narrazione (montata come middleware in vite.config.ts).
//
// POST /api/narrate
//   body: { beats: [{ id, text }], voice? }
//   resp: { engine, model?, beats: [{ id, text, audioBase64, mime }] }
//
// Pipeline:
//   1. LLM (OpenAI chat) rende la prosa più naturale — SENZA toccare i numeri.
//      Un controllo di sicurezza confronta le cifre: se non combaciano, si tiene
//      il testo deterministico originale (i numeri non possono mai sbagliare).
//   2. TTS (OpenAI audio/speech) sintetizza l'audio di ogni beat, in parallelo.
//
// Senza OPENAI_API_KEY l'endpoint risponde in modalità "fallback": nessun audio,
// il client userà la voce del browser sul testo deterministico.
// ───────────────────────────────────────────────────────────────────────────

import type { IncomingMessage, ServerResponse } from 'http';

export interface NarrateConfig {
  apiKey: string;
  llmModel: string;
  ttsModel: string;
  ttsVoice: string;
}

interface InBeat { id: string; text: string }

const OPENAI_BASE = 'https://api.openai.com/v1';
const MAX_BEATS = 12;
const MAX_TEXT = 600;

// ── utilità HTTP ─────────────────────────────────────────────────────────────

function readJsonBody(req: IncomingMessage): Promise<any> {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1_000_000) reject(new Error('payload troppo grande'));
    });
    req.on('end', () => {
      try { resolve(raw ? JSON.parse(raw) : {}); }
      catch (e) { reject(e); }
    });
    req.on('error', reject);
  });
}

function sendJson(res: ServerResponse, status: number, obj: unknown) {
  const body = JSON.stringify(obj);
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(body);
}

// ── controllo di sicurezza sui numeri ────────────────────────────────────────

/** Estrae la sequenza di token numerici (cifre, separatori, %, simboli). */
function numberTokens(s: string): string[] {
  return (s.match(/\d[\d.,]*/g) ?? []).map((t) => t.replace(/[.,]+$/, ''));
}

/** true se l'output dell'LLM contiene esattamente gli stessi numeri dell'input. */
function numbersPreserved(original: string, candidate: string): boolean {
  const a = numberTokens(original);
  const b = numberTokens(candidate);
  if (a.length !== b.length) return false;
  return a.every((tok, i) => tok === b[i]);
}

// ── step 1: rifinitura prosa (best effort) ───────────────────────────────────

async function refineBeats(beats: InBeat[], cfg: NarrateConfig): Promise<InBeat[]> {
  const system =
    'Sei un assistente che rende più naturale e scorrevole, in italiano, un testo che spiega dei dati. ' +
    'REGOLA ASSOLUTA: non devi MAI modificare, aggiungere o rimuovere numeri, percentuali, importi o valori: ' +
    'devono restare identici, con le stesse cifre e la stessa punteggiatura. ' +
    'Mantieni lo stesso significato e la stessa lunghezza approssimativa. ' +
    'Rispondi SOLO con un oggetto JSON nella forma {"beats":[{"id":"...","text":"..."}]}, ' +
    'con gli stessi id e lo stesso ordine ricevuti.';

  const res = await fetch(`${OPENAI_BASE}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${cfg.apiKey}`,
    },
    body: JSON.stringify({
      model: cfg.llmModel,
      temperature: 0.4,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: JSON.stringify({ beats }) },
      ],
    }),
  });

  if (!res.ok) throw new Error(`LLM ${res.status}`);
  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content;
  const parsed = JSON.parse(content);
  const out: InBeat[] = Array.isArray(parsed?.beats) ? parsed.beats : [];

  // Riallinea per id e applica il controllo numeri.
  return beats.map((b) => {
    const cand = out.find((x) => x.id === b.id);
    if (cand && typeof cand.text === 'string' && numbersPreserved(b.text, cand.text)) {
      return { id: b.id, text: cand.text.slice(0, MAX_TEXT) };
    }
    return b; // fallback al testo deterministico
  });
}

// ── step 2: sintesi vocale ───────────────────────────────────────────────────

// format 'mp3' → riproduzione via <audio> (modalità voce)
// format 'pcm' → PCM 24kHz 16-bit mono per l'avatar LiveAvatar (repeatAudio)
async function tts(text: string, voice: string, cfg: NarrateConfig, format: 'mp3' | 'pcm'): Promise<string> {
  const res = await fetch(`${OPENAI_BASE}/audio/speech`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${cfg.apiKey}`,
    },
    body: JSON.stringify({
      model: cfg.ttsModel,
      voice,
      input: text,
      response_format: format,
    }),
  });
  if (!res.ok) throw new Error(`TTS ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  return buf.toString('base64');
}

// ── middleware ───────────────────────────────────────────────────────────────

export function createNarrateHandler(cfg: NarrateConfig) {
  return async (req: IncomingMessage, res: ServerResponse, next: (err?: unknown) => void) => {
    if (req.method !== 'POST') return next();

    let beats: InBeat[] = [];
    let wantAudio = true;
    let fmt: 'mp3' | 'pcm' = 'mp3';
    try {
      const body = await readJsonBody(req);
      beats = (Array.isArray(body?.beats) ? body.beats : [])
        .slice(0, MAX_BEATS)
        .map((b: any) => ({ id: String(b.id), text: String(b.text).slice(0, MAX_TEXT) }));
      wantAudio = body?.audio !== false;
      // 'pcm' per l'avatar LiveAvatar (lip-sync sull'audio), 'mp3' per la voce.
      fmt = body?.format === 'pcm' ? 'pcm' : 'mp3';
    } catch {
      return sendJson(res, 400, { engine: 'fallback', error: 'body non valido', beats: [] });
    }

    const voice = cfg.ttsVoice;

    // Nessuna chiave → fallback (voce browser lato client).
    if (!cfg.apiKey) {
      return sendJson(res, 200, {
        engine: 'fallback',
        beats: beats.map((b) => ({ id: b.id, text: b.text, audioBase64: null, mime: 'audio/mpeg' })),
      });
    }

    // 1) prosa (best effort: se fallisce, testo deterministico)
    let refined = beats;
    try {
      refined = await refineBeats(beats, cfg);
    } catch {
      refined = beats;
    }

    // Modalità avatar: niente TTS, solo testo rifinito (la voce la fa l'avatar).
    if (!wantAudio) {
      return sendJson(res, 200, {
        engine: 'text',
        beats: refined.map((b) => ({ id: b.id, text: b.text, audioBase64: null, mime: 'audio/mpeg' })),
      });
    }

    // 2) TTS in parallelo (se un beat fallisce → audioBase64 null → voce browser)
    const mime = fmt === 'pcm' ? 'audio/pcm;rate=24000' : 'audio/mpeg';
    const out = await Promise.all(
      refined.map(async (b) => {
        try {
          const audioBase64 = await tts(b.text, voice, cfg, fmt);
          return { id: b.id, text: b.text, audioBase64, mime };
        } catch {
          return { id: b.id, text: b.text, audioBase64: null, mime };
        }
      }),
    );

    const anyAudio = out.some((b) => b.audioBase64);
    return sendJson(res, 200, {
      engine: anyAudio ? 'openai' : 'fallback',
      model: cfg.ttsModel,
      beats: out,
    });
  };
}
