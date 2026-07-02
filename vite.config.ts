import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react-swc';
import path from 'path';

import { createNarrateHandler } from './server/narrateApi';
import { createHeygenTokenHandler } from './server/heygenApi';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // Carica le variabili da .env senza prefisso VITE_ (la chiave OpenAI resta
  // lato server: NON viene mai esposta al browser).
  const env = loadEnv(mode, process.cwd(), '');

  const narrateConfig = {
    apiKey:   env.OPENAI_API_KEY   || process.env.OPENAI_API_KEY   || '',
    llmModel: env.OPENAI_LLM_MODEL || 'gpt-4o-mini',
    ttsModel: env.OPENAI_TTS_MODEL || 'tts-1',
    ttsVoice: env.OPENAI_TTS_VOICE || 'alloy',
  };

  // Avatar in streaming = LiveAvatar (HeyGen). Serve una chiave LIVEAVATAR
  // (da app.liveavatar.com/developers), diversa dalla vecchia chiave HeyGen.
  const heygenConfig = {
    apiKey:   env.LIVEAVATAR_API_KEY   || env.HEYGEN_API_KEY   || process.env.LIVEAVATAR_API_KEY || '',
    avatarId: env.LIVEAVATAR_AVATAR_ID || env.HEYGEN_AVATAR_ID || '',
    voiceId:  env.LIVEAVATAR_VOICE_ID  || '',
    quality:  env.LIVEAVATAR_QUALITY   || 'high',
    language: env.LIVEAVATAR_LANGUAGE  || env.HEYGEN_LANGUAGE  || 'it',
    isSandbox: /^(1|true|yes)$/i.test(env.LIVEAVATAR_SANDBOX || ''),
  };

  return {
    server: {
      host: true,
      port: 3000,
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    plugins: [
      react(),
      {
        // Dev-only API: espone POST /api/narrate (LLM + TTS via OpenAI).
        // In produzione va sostituito da un backend reale (vedi README).
        name: 'digital-human-narrate-api',
        configureServer(server) {
          server.middlewares.use('/api/narrate', createNarrateHandler(narrateConfig));
          server.middlewares.use('/api/heygen-token', createHeygenTokenHandler(heygenConfig));
        },
      },
    ],
  };
});
