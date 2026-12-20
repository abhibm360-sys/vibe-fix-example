// The same tests run against before/ (they fail) and after/ (they pass):
//   npm test             -> after/
//   npm run test:before  -> before/
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { once } = require('events');

const APP_DIR = path.resolve(__dirname, '..', process.env.APP_DIR || 'after');
const KEY = 'test-admin-key-7f3a';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function withApp(fn) {
  for (const k of Object.keys(require.cache)) if (k.startsWith(APP_DIR)) delete require.cache[k];
  const db = path.join(os.tmpdir(), `slotly-${process.pid}-${Math.random().toString(36).slice(2)}.json`);
  process.env.DB_FILE = db;
  process.env.ADMIN_KEY = KEY;
  const app = require(path.join(APP_DIR, 'server.js'));
  const server = app.listen(0);
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = (p, opts = {}) => fetch(base + p, {
    ...opts,
    headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
    body: opts.body && JSON.stringify(opts.body),
  });
  try { await fn(call); } finally { server.close(); await sleep(50); fs.rmSync(db, { force: true }); }
}

const book = (call, date, time, name = 'Test User') =>
  call('/api/bookings', { method: 'POST', body: { name, date, time } });
const adminList = async (call) => (await call('/api/bookings', { headers: { 'x-admin-key': KEY } })).json();

test('keeps every booking when 20 people book at the same moment', () => withApp(async (call) => {
  const times = Array.from({ length: 20 }, (_, i) => `${String(8 + Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`);
  await Promise.all(times.map((t) => book(call, '2027-01-15', t)));
  await sleep(300);
  assert.equal((await adminList(call)).length, 20);
}));

test('gives every booking a unique id, even after a delete', () => withApp(async (call) => {
  for (const t of ['10:00', '10:30', '11:00']) { await book(call, '2027-01-15', t); await sleep(50); }
  const [first] = await adminList(call);
  const del = await call(`/api/bookings/${first.id}`, { method: 'DELETE', headers: { 'x-admin-key': KEY } });
  assert.equal(del.status, 200);
  await sleep(50);
  await book(call, '2027-01-15', '11:30');
  await sleep(50);
  const ids = (await adminList(call)).map((b) => b.id);
  assert.equal(new Set(ids).size, ids.length, `duplicate ids: ${ids}`);
}));

test('rejects a booking with no name, an impossible date or an off-grid time', () => withApp(async (call) => {
  assert.equal((await call('/api/bookings', { method: 'POST', body: {} })).status, 400);
  assert.equal((await book(call, '2027-13-45', '10:00')).status, 400);
  assert.equal((await book(call, '2027-01-15', '10:15')).status, 400);
}));

test('refuses a second booking for a slot that is already taken', () => withApp(async (call) => {
  assert.ok((await book(call, '2027-01-15', '09:00', 'Asha')).ok);
  await sleep(50);
  assert.equal((await book(call, '2027-01-15', '09:00', 'Ben')).status, 409);
}));

test('only the server-side admin key can delete; the old hard-coded one cannot', () => withApp(async (call) => {
  await book(call, '2027-01-15', '09:00');
  await sleep(50);
  const [row] = await adminList(call);
  const withOldKey = await call(`/api/bookings/${row.id}`, { method: 'DELETE', headers: { 'x-admin-key': 'letmein123' } });
  assert.equal(withOldKey.status, 401);
}));

test('never ships an admin key to the browser', () => {
  const dir = path.join(APP_DIR, 'public');
  for (const f of fs.readdirSync(dir)) {
    const src = fs.readFileSync(path.join(dir, f), 'utf8');
    assert.doesNotMatch(src, /admin[_-]?key\s*=\s*['"`]/i, `${f} contains an admin key`);
  }
});

test("does not show customers' names to the public", () => withApp(async (call) => {
  await book(call, '2027-01-15', '09:00', 'Priya Sharma');
  await sleep(50);
  const res = await call('/api/bookings');
  assert.doesNotMatch(await res.text(), /Priya/);
}));

test('shows the next booking on the right calendar day in any time zone', () => withApp(async (call) => {
  await book(call, '2026-12-20', '09:00');
  await sleep(100);
  const body = await (await call('/api/next')).json();
  const when = body.next?.when ?? body.when ?? '';
  assert.match(when, /\b20\b/, `got "${when}" (test runs with TZ=${process.env.TZ})`);
}));

test('does not crash when there are no bookings yet', () => withApp(async (call) => {
  assert.equal((await call('/api/next')).status, 200);
}));

test('renders names as text, so a booking cannot inject code into the page', () => {
  const src = fs.readFileSync(path.join(APP_DIR, 'public', 'app.js'), 'utf8');
  assert.doesNotMatch(src, /innerHTML\s*=/);
});
