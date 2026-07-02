// ───────────────────────────────────────────────────────────────────────────
// Discovery LiveAvatar: elenca gli avatar e le voci del tuo account LiveAvatar,
// così scegli LIVEAVATAR_AVATAR_ID per il .env.
//
// Uso:   npm run heygen:discover            (elenco sintetico)
//        npm run heygen:discover -- --raw   (mostra anche il JSON grezzo)
//
// La chiave è letta da .env (LIVEAVATAR_API_KEY), da https://app.liveavatar.com/developers
// ───────────────────────────────────────────────────────────────────────────

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const RAW = process.argv.includes('--raw');

function loadEnv() {
  const env = {};
  try {
    const raw = readFileSync(join(root, '.env'), 'utf-8');
    for (const line of raw.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  } catch { /* .env assente */ }
  return env;
}

const env = loadEnv();
const apiKey =
  env.LIVEAVATAR_API_KEY || env.HEYGEN_API_KEY ||
  process.env.LIVEAVATAR_API_KEY || process.env.HEYGEN_API_KEY;

if (!apiKey) {
  console.error('\n❌ LIVEAVATAR_API_KEY mancante nel .env.');
  console.error('   Prendi la chiave da https://app.liveavatar.com/developers\n');
  process.exit(1);
}

const BASE = 'https://api.liveavatar.com/v1';
const headers = { 'X-API-KEY': apiKey, accept: 'application/json' };

async function call(path) {
  const r = await fetch(`${BASE}${path}`, { headers });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* non-JSON */ }
  return { status: r.status, ok: r.ok, json, text };
}

// Cerca ricorsivamente il primo array di "oggetti con id" nella risposta.
function findItems(obj) {
  const seen = new Set();
  const walk = (v) => {
    if (!v || typeof v !== 'object' || seen.has(v)) return null;
    seen.add(v);
    if (Array.isArray(v)) {
      if (v.length && typeof v[0] === 'object' && v[0] && ('id' in v[0] || 'avatar_id' in v[0] || 'voice_id' in v[0])) return v;
      for (const el of v) { const f = walk(el); if (f) return f; }
      return null;
    }
    for (const k of Object.keys(v)) { const f = walk(v[k]); if (f) return f; }
    return null;
  };
  return walk(obj) ?? [];
}

async function section(title, path, kind) {
  console.log(`\n${title}`);
  const { status, ok, json, text } = await call(path);
  console.log(`   [HTTP ${status} · ${path}]`);
  if (!ok) {
    console.log(`   ⚠️  ${text.slice(0, 260)}`);
    return;
  }
  const items = findItems(json);
  if (!items.length) {
    console.log('   (nessun elemento)');
  } else {
    for (const it of items.slice(0, 40)) {
      const id = it.id ?? it.avatar_id ?? it.voice_id ?? '?';
      const name = it.name ?? it.avatar_name ?? it.display_name ?? '';
      const extra = it.language ?? it.locale ?? it.gender ?? '';
      console.log(`   • ${id}${name ? `  — ${name}` : ''}${extra ? `  (${extra})` : ''}`);
    }
    console.log(`   → ${items.length} elementi`);
  }
  if (RAW) console.log('   RAW:', JSON.stringify(json).slice(0, 800));
}

try {
  await section('🎭  AVATAR PUBBLICI', '/avatars/public', 'avatar');
  await section('🎭  AVATAR DEL TUO ACCOUNT', '/avatars', 'avatar');
  await section('🗣️   VOCI', '/voices', 'voice');
  console.log('\n✅  Copia un id avatar in .env → LIVEAVATAR_AVATAR_ID, poi: npm run dev');
  console.log('    (Se tutto è vuoto ma HTTP 200: crea/abilita un avatar su https://app.liveavatar.com)\n');
} catch (e) {
  console.error('\n❌ Errore chiamando LiveAvatar:', e.message, '\n');
  process.exit(1);
}
