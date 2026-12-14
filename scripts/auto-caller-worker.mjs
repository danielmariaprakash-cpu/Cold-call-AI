/**
 * Standalone 24/7 Cloud Auto-Caller Worker for TF ENERGY SRL
 * Runs continuously on any server/VPS/Railway/Render/Docker even when the mobile app is closed.
 * Triggers /api/cron/auto-call every 5 minutes (or executes directly if deployed standalone).
 *
 * Usage:
 *   PUBLIC_APP_URL=https://your-app.vercel.app node scripts/auto-caller-worker.mjs
 */

const BASE_URL = (process.env.PUBLIC_APP_URL || 'http://localhost:8081').replace(/\/$/, '');
const INTERVAL_MS = Number(process.env.AUTO_CALL_INTERVAL_MS || 5 * 60 * 1000);

async function tick() {
  const ts = new Date().toISOString();
  try {
    const res = await fetch(`${BASE_URL}/api/cron/auto-call`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    const data = await res.json();
    console.log(`[${ts}] Auto-Caller Tick:`, JSON.stringify(data));
  } catch (err) {
    console.error(`[${ts}] Auto-Caller Error:`, err.message);
  }
}

console.log(`TF ENERGY SRL 24/7 Auto-Caller Worker started -> ${BASE_URL} (every ${INTERVAL_MS / 1000}s)`);
void tick();
setInterval(tick, INTERVAL_MS);
