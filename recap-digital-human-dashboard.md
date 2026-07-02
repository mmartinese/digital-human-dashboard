# Digital human per spiegare grafici dinamici — recap tecnico

> **Nota.** Questo documento è stato aggiornato per riflettere le scelte
> effettivamente implementate nell'app `digital-human-dashboard`. Dove l'analisi
> iniziale proponeva opzioni (Claude/ElevenLabs/Tavus…), qui trovi la decisione
> presa e il perché. Vedi anche il `README.md` per istruzioni di avvio.

## Architettura in una frase

Niente video preregistrato: a ogni cambio di filtro una catena costruisce al
volo lo script (numeri iniettati in modo **deterministico** lato client, prosa
rifinita da un LLM senza toccare le cifre), lo trasforma in voce e — in Fase 2 —
lo fa pronunciare a un **avatar in streaming**, sincronizzando gli highlight sul
grafico. La sincronizzazione è **per-beat** (una frase = un elemento del
grafico), esatta per costruzione.

Il vincolo di fondo resta: con filtri aperti gli stati possibili sono infiniti,
quindi pre-renderizzare un video per ogni stato è impossibile. La reattività si
ottiene assemblando componenti veloci, non recuperando file pronti.

---

## Stack tecnologico per layer — *scelte effettive*

### 1. Estrazione dati e calcolo insight — *il cuore del progetto*
La dashboard è una **replica della dashboard "Spesa per Retribuzione" (NoiPA)**
del progetto `portale-dati-fe`. I dati sono il **mock deterministico** del
progetto sorgente: i numeri si ricalcolano in modo esatto dai filtri.
- **Regola critica rispettata:** i numeri non vengono mai "letti" dall'LLM.
  `src/digitalhuman/buildNarration.ts` costruisce lato client lo **scheletro**
  delle frasi con i valori esatti già formattati (templating); l'LLM riceve solo
  quelle frasi per renderle più scorrevoli.
- Tecnologia: codice nostro (TypeScript) + il layer dati mock della dashboard.
- *Quando arriveranno le API reali:* basta passare i numeri veri a
  `buildNarration.ts`, il resto della catena non cambia.

### 2. Generazione/rifinitura dello script — LLM → **OpenAI**
- **Scelta:** OpenAI `gpt-4o-mini` (al posto di Claude/GPT generico), perché la
  API key OpenAI era già disponibile.
- L'LLM **non genera i numeri**: rifinisce solo la prosa dello scheletro.
- **Salvaguardia numeri:** lato server (`server/narrateApi.ts`) un controllo
  confronta i token numerici input vs output; se non combaciano, si scarta la
  versione LLM e si tiene il testo deterministico. I numeri non possono sbagliare.

### 3. Sintesi vocale — TTS → **OpenAI** (non ElevenLabs)
- **Scelta:** OpenAI `tts-1` (default; configurabile, es. `gpt-4o-mini-tts`).
- **Conseguenza architetturale importante:** a differenza di ElevenLabs, il TTS
  OpenAI **non restituisce i timestamp parola-per-parola**. Per questo la
  sincronizzazione non è word-level ma **per-beat**: la narrazione è divisa in
  beat (una frase ciascuno), ognuno legato a un elemento del grafico; l'audio di
  ogni beat è generato singolarmente e l'highlight resta acceso per tutta la sua
  durata → sincronia esatta senza timestamp.
- Resta compatibile con un futuro passaggio a **ElevenLabs** (voce + timestamp
  word-level) senza cambiare la UI.

### 4. Volto parlante — avatar in streaming → **HeyGen** *(Fase 2, implementata)*
- **Scelta:** HeyGen Streaming Avatar (`@heygen/streaming-avatar`), come da
  preferenza per "HeyGen LiveAvatar" dell'analisi.
- **Modalità text-driven:** mandiamo il **testo** del beat all'avatar
  (`speak({ text, taskType: REPEAT })`); l'avatar genera **voce + volto**
  sincronizzati. In questa modalità il TTS OpenAI viene saltato (il client
  chiede `audio:false`, così non sprechiamo chiamate TTS), ma la **rifinitura
  della prosa resta**.
- **Sync highlight:** ancorata al loop di playback (set target → `speak` → attesa
  fine battuta in `taskMode: SYNC`); gli eventi `AVATAR_START/STOP_TALKING`
  confermano lo stato "sta parlando".
- **Fallback pulito:** senza `HEYGEN_API_KEY` il toggle "Avatar" resta spento e
  l'app funziona in modalità voce + highlight (Fase 1).
- *Nota versioni:* usata la `@heygen/streaming-avatar@2.1.0` (matura, ben
  documentata; la 2.1.1 ha una pubblicazione npm rotta senza `lib/`). HeyGen l'ha
  deprecata a favore di `@heygen/liveavatar-web-sdk` (v0.x, ancora acerba): la
  migrazione è isolata nel solo `src/digitalhuman/heygenAvatar.ts`.

| Piattaforma | Punto di forza | Esito |
|---|---|---|
| **HeyGen Streaming Avatar** | SDK browser maturo, `speak(text)` + eventi talking | **Scelta e implementata** |
| Tavus | Latenza più bassa, API più profonda | Valutata, non scelta |
| D-ID | Streaming con RAG integrato | — |
| UneeQ | Digital human premium / brand-grade | — |

### 5. Sincronizzazione e frontend — *codice nostro*
- L'highlight è guidato da un **contesto React** (`NarrationProvider`): ogni beat
  porta il suo bersaglio (`card` + opzionale `amministrazione`/`voce`).
- `Highlightable` accende l'anello luminoso sulla card di cui si parla; la torta
  (`RipartizioneSpesaPieChart`) attenua le fette non pertinenti (highlight a
  livello di elemento).
- Nessuna piattaforma offre questa orchestrazione pronta: è codice custom, come
  previsto dall'analisi.

---

## Flusso end-to-end — *come implementato*

1. **Utente cambia filtro** → la dashboard ricalcola i dati esatti (mock determ.)
2. **Build narrazione (client)** → `buildNarration.ts` produce i beat con i
   numeri già iniettati
3. **`POST /api/narrate`** → l'LLM OpenAI rifinisce la prosa (numeri verificati);
   se `audio:true` genera anche il **TTS OpenAI** per beat (in parallelo)
4. **Riproduzione**:
   - *Modalità voce:* audio OpenAI per beat (o voce browser in fallback)
   - *Modalità avatar (Fase 2):* `HeyGen.speak(testo)` per beat → volto + voce
5. **Highlight** → per ogni beat si accende la card/elemento corrispondente,
   ancorato alla durata della battuta

---

## Costi indicativi (giugno 2026)

I prezzi cambiano e dipendono dai volumi; verifica sempre sui siti ufficiali.

### LLM + Voce — **OpenAI** (scelta del progetto)
- `gpt-4o-mini`: centesimi per richiesta (solo rifinitura prosa, payload piccolo).
- `tts-1`: a consumo per carattere; usato solo in modalità voce (in modalità
  avatar il TTS è saltato).

### Avatar streaming — **HeyGen**
- Free, poi a crediti (~$0,10 ciascuno). È la voce di spesa dominante e cresce
  con i minuti generati.

**Dove i costi esplodono:** l'avatar in streaming. Mitigazioni già presenti:
**cache** delle narrazioni per stato dei filtri (niente rigenerazione su viste
ripetute) e clip brevi (beat singoli). In modalità avatar non si paga il TTS.

---

## Stato dell'implementazione

| Fase | Stato | Note |
|---|---|---|
| **Fase 1 — MVP senza volto** | ✅ **Fatta** | Voce OpenAI (o browser in fallback) + highlight sincronizzati, narrazione al volo, numeri deterministici verificati |
| **Fase 2 — avatar in streaming** | ✅ **Fatta** | HeyGen text-driven dietro toggle, con fallback alla Fase 1 senza chiave |
| Branding MEF | ✅ | Hero "Dati Stipendiali NoiPA" + header MEF + loghi reali + font Titillium Web |

### Mappa file (dove vive cosa)
```
server/narrateApi.ts            LLM + TTS OpenAI (+ controllo numeri, audio on/off)
server/heygenApi.ts             token HeyGen (streaming.create_token)
src/digitalhuman/
  buildNarration.ts             scheletro deterministico dei beat (numeri esatti)
  NarrationProvider.tsx         controller: fetch, playback, avatar, highlight
  heygenAvatar.ts               wrapper SDK HeyGen (isolato per future migrazioni)
  NarrationPlayer.tsx           pannello: video avatar, controlli, transcript
  Highlightable.tsx             anello luminoso sulla card "parlata"
src/pages/SpesaRetribuzioneDashboard.tsx   replica dashboard + integrazione
```

---

## Punti di attenzione — *come affrontati*

- **Accuratezza dei numeri** *(rischio #1)*: iniezione deterministica lato client
  + controllo server che i numeri dell'LLM coincidano, altrimenti si usa il testo
  originale. Mai lettura libera.
- **Latenza percepita**: in Fase 1 la voce parte in pochi secondi; in Fase 2
  l'avatar introduce attesa di connessione, gestita con stato di caricamento nel
  pannello. La cache rende istantanee le viste ripetute.
- **Caching**: implementata per firma dei filtri (`signature`), distinta per
  modalità voce/avatar.
- **Sincronizzazione**: codice custom (per-beat). Voce di sviluppo a sé, non
  feature pronta delle piattaforme.
- **API in dev**: `/api/narrate` e `/api/heygen-token` sono middleware del dev
  server Vite (le chiavi restano lato server). In produzione vanno sostituiti da
  un backend reale con la stessa interfaccia.

---

## Prossimi passi possibili

- Dati reali al posto del mock (interfaccia di `buildNarration.ts` invariata).
- Highlight a livello di elemento anche su barre/waterfall (oggi: torta).
- Upgrade voce a **ElevenLabs** con sync word-level (in alternativa al per-beat).
- Migrazione al nuovo SDK **`@heygen/liveavatar-web-sdk`** quando sarà stabile.
