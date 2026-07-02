# Digital Human · Spesa per Retribuzione (Fase 1)

Replica della dashboard **Spesa per Retribuzione (NoiPA)** con sopra un
**assistente vocale** che, ad ogni cambio di filtro, genera al volo una
spiegazione dei numeri, la pronuncia e **evidenzia sul grafico** la card di cui
sta parlando.

È l'implementazione della **Fase 1** descritta in
`recap-digital-human-dashboard.md` (*MVP senza volto*: voce + highlight). Il
volto/avatar in streaming (Fase 2) si innesta in seguito sopra questa base.

---

## Come funziona (pipeline)

```
cambio filtro
   ↓
[1] la dashboard ricalcola i dati esatti (mock deterministico)
   ↓
[2] buildNarration.ts costruisce lo SCHELETRO della narrazione:
    frasi con i NUMERI GIÀ INIETTATI (l'LLM non li tocca mai)  → "beat"
   ↓
[3] POST /api/narrate  (dev API in vite.config)
      • LLM OpenAI rende la prosa più naturale, SENZA cambiare i numeri
        (un controllo confronta le cifre: se non combaciano → testo originale)
      • TTS OpenAI sintetizza l'audio di ogni beat (in parallelo)
   ↓
[4] il client riproduce i beat in sequenza e, per ciascuno, accende
    l'anello luminoso sulla card corrispondente (highlight sincronizzato)
```

Punti chiave dell'analisi rispettati:

- **Accuratezza dei numeri** → iniezione deterministica lato client; l'LLM fa
  solo prosa, con verifica che le cifre restino identiche.
- **Sincronizzazione highlight** → codice custom: ogni beat porta con sé il
  bersaglio (`card` + opzionale `amministrazione`/`voce`), la fetta della torta
  pertinente resta accesa mentre le altre si attenuano.
- **Reattività** → componenti veloci assemblati, niente video pre-renderizzato.

Senza timestamp parola-per-parola (OpenAI TTS non li fornisce come ElevenLabs),
la sincronizzazione è **per-beat**: esatta per costruzione. La struttura è
pronta per passare a ElevenLabs + sync word-level senza cambiare la UI.

---

## Avvio

Requisiti: **Node 18+**.

```bash
npm install
cp .env.example .env      # poi inserisci OPENAI_API_KEY in .env
npm run dev               # apre su http://localhost:3000
```

Cambia un filtro (Anno, Mese, Voce, Amministrazione) e l'assistente in basso a
destra spiega i nuovi numeri evidenziando i grafici. Usa **Spiega** per
riascoltare, il transcript per saltare a un punto, e il toggle per
attivare/disattivare la spiegazione automatica.

### Senza chiave OpenAI

Funziona comunque: l'app va in **fallback** e usa la **voce del browser**
(Web Speech API) sullo stesso testo deterministico. L'highlight resta identico.

### Variabili d'ambiente (`.env`)

| Variabile           | Default        | Note                                            |
|---------------------|----------------|-------------------------------------------------|
| `OPENAI_API_KEY`    | —              | obbligatoria per voce/prosa OpenAI              |
| `OPENAI_LLM_MODEL`  | `gpt-4o-mini`  | rifinitura prosa (non tocca i numeri)           |
| `OPENAI_TTS_MODEL`  | `tts-1`        | oppure `gpt-4o-mini-tts`                         |
| `OPENAI_TTS_VOICE`  | `alloy`        | `echo`, `fable`, `onyx`, `nova`, `shimmer`, ... |

La chiave resta **solo lato server** (middleware Vite) e non finisce mai nel
bundle del browser.

---

## Struttura

```
server/narrateApi.ts            dev API: LLM + TTS OpenAI (+ controllo numeri)
src/digitalhuman/
  types.ts                      contratti (beat, target, risposta API)
  format.ts                     formattazione numeri/euro/percentuali in IT
  buildNarration.ts             scheletro deterministico della narrazione
  NarrationProvider.tsx         controller: fetch, playback, pausa/seek, highlight
  Highlightable.tsx             anello luminoso sulla card "parlata"
  NarrationPlayer.tsx           pannello assistente (avatar + controlli + transcript)
src/pages/SpesaRetribuzioneDashboard.tsx   replica dashboard + integrazione
src/components, src/data, src/constants    copiati dal progetto sorgente
```

---

## Note / limiti (POC)

- L'API `/api/narrate` è un **middleware dev di Vite**: vale per `npm run dev`.
  In produzione va sostituita da un backend reale (stessa interfaccia).
- I dati sono il **mock deterministico** del progetto sorgente. Quando arriveranno
  le API reali, basta che `buildNarration.ts` riceva i numeri veri: il resto non
  cambia.
- `apple-card` non era definito nel progetto sorgente: qui è definito in
  `src/index.css`.

## Prossimo passo (Fase 2)

Sostituire/affiancare il player con un **avatar in streaming** (Tavus / HeyGen
LiveAvatar): riceve lo stesso audio/script e fa lo streaming del volto. La
sincronizzazione highlight resta quella attuale, ancorata ai beat.
