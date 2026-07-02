import { useRef, useState } from 'react';
import { HeygenAvatarController } from './heygenAvatar';

/**
 * Pagina di test isolata per lo streaming LiveAvatar (apri con #avatar-test).
 * Serve a capire se il WebRTC si connette: provala da una rete NON aziendale
 * (es. hotspot del telefono). Usa la sessione sandbox (gratis, niente crediti).
 */
export function LiveAvatarTest() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const ctrlRef = useRef<HeygenAvatarController | null>(null);
  const [state, setState] = useState<'idle' | 'connecting' | 'ready' | 'error'>('idle');
  const [reason, setReason] = useState<string>('');
  const [talking, setTalking] = useState(false);

  const connect = async () => {
    if (!videoRef.current) return;
    setState('connecting');
    setReason('');
    const ctrl = new HeygenAvatarController();
    ctrlRef.current = ctrl;
    const res = await ctrl.start(videoRef.current, {
      onTalking: setTalking,
      onDisconnect: () => setState('idle'),
    });
    if (res.ok) setState('ready');
    else { setState('error'); setReason(res.reason ?? 'errore sconosciuto'); }
  };

  const speak = () => ctrlRef.current?.speak('Ciao! Sono un avatar di prova per verificare la connessione.');
  const stop = () => { ctrlRef.current?.stop(); ctrlRef.current = null; setState('idle'); };

  return (
    <div style={{ maxWidth: 720, margin: '40px auto', fontFamily: 'system-ui, sans-serif', padding: 16 }}>
      <h1 style={{ fontSize: 22, fontWeight: 700 }}>Test connessione LiveAvatar (WebRTC)</h1>
      <p style={{ color: '#555', fontSize: 14 }}>
        Sessione <strong>sandbox</strong> (gratis). Se il video appare, il WebRTC funziona su questa rete.
        Prova da <strong>rete aziendale</strong> e da <strong>hotspot del telefono</strong> per confrontare.
        Dettagli in <strong>Console (F12)</strong>.
      </p>

      <div style={{ display: 'flex', gap: 8, margin: '12px 0' }}>
        <button onClick={connect} disabled={state === 'connecting' || state === 'ready'}
          style={{ padding: '8px 14px', borderRadius: 8, background: '#093697', color: '#fff', border: 0, cursor: 'pointer' }}>
          {state === 'connecting' ? 'Connessione…' : 'Connetti'}
        </button>
        <button onClick={speak} disabled={state !== 'ready'}
          style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid #ccc', cursor: 'pointer' }}>
          Fai parlare
        </button>
        <button onClick={stop} disabled={state === 'idle'}
          style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid #ccc', cursor: 'pointer' }}>
          Ferma
        </button>
      </div>

      <p style={{ fontSize: 14 }}>
        Stato: <strong>{state}</strong>
        {talking ? ' · sta parlando' : ''}
        {reason ? <span style={{ color: '#b45309' }}> — {reason}</span> : ''}
      </p>

      <video
        ref={videoRef}
        autoPlay
        playsInline
        style={{ width: '100%', aspectRatio: '16 / 9', background: '#000', borderRadius: 12, marginTop: 8 }}
      />

      <p style={{ color: '#777', fontSize: 12, marginTop: 12 }}>
        Se vedi ripetutamente "could not establish pc connection" nella console e il video resta nero,
        il WebRTC è bloccato su questa rete (tipico firewall aziendale).
      </p>
    </div>
  );
}
