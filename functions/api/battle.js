// /api/battle — AI Tool Battle votes (real counts only).
import { json } from './_lib.js';
const BATTLES = {
  'chatgpt-vs-claude': ['chatgpt','claude'],
  'midjourney-vs-leonardo': ['midjourney','leonardo'],
  'runway-vs-capcut': ['runway','capcut'],
  'elevenlabs-vs-canva': ['elevenlabs','canva'],
  'suno-vs-udio': ['suno','udio'],
};
async function ensure(db){
  await db.prepare(`CREATE TABLE IF NOT EXISTS battle_votes (
    id TEXT PRIMARY KEY, battle_id TEXT NOT NULL, choice TEXT NOT NULL,
    voter_id TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
    UNIQUE(battle_id, voter_id))`).run();
  // Launch cleanup: drop preview/test votes cast before go-live (2026-12-24).
  await db.prepare(`DELETE FROM battle_votes WHERE created_at < '2026-12-24T18:52:16Z'`).run();
}
async function counts(db){
  const { results } = await db.prepare('SELECT battle_id, choice, COUNT(*) AS n FROM battle_votes GROUP BY battle_id, choice').all();
  const out = {};
  for (const id of Object.keys(BATTLES)) out[id] = { [BATTLES[id][0]]:0, [BATTLES[id][1]]:0, total:0 };
  for (const r of results||[]) if (out[r.battle_id] && r.choice in out[r.battle_id]) { out[r.battle_id][r.choice]=r.n; out[r.battle_id].total+=r.n; }
  return out;
}
export async function onRequestGet({ env }) {
  if (!env.DB) return json({ error:'Vote storage not set up yet.', counts:null }, 503);
  await ensure(env.DB);
  return json({ counts: await counts(env.DB) });
}
export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ error:'Vote storage not set up yet.', counts:null }, 503);
  let body={}; try { body = await request.json(); } catch(e) {}
  const battle = String(body.battle||''), choice = String(body.choice||''), voter = String(body.voter||'').slice(0,64);
  if (!BATTLES[battle] || !BATTLES[battle].includes(choice) || !/^[a-zA-Z0-9-]{8,64}$/.test(voter))
    return json({ error:'Invalid vote.' }, 400);
  await ensure(env.DB);
  await env.DB.prepare('INSERT OR IGNORE INTO battle_votes (id,battle_id,choice,voter_id) VALUES (?,?,?,?)')
    .bind(crypto.randomUUID(), battle, choice, voter).run();
  return json({ ok:true, counts: await counts(env.DB) });
}
