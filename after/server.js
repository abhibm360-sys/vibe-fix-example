// Slotly, fixed. See FIX-REPORT.md for what changed and why.
const crypto = require('crypto');
const express = require('express');
const path = require('path');
const { createStore } = require('./src/store');
const { validBooking } = require('./src/validate');
const { formatDay } = require('./src/dates');

const store = createStore(process.env.DB_FILE || path.join(__dirname, 'bookings.json'));
const app = express();
app.use(express.json({ limit: '10kb' }));
app.use(express.static(path.join(__dirname, 'public')));

function isAdmin(req) {
  const expected = process.env.ADMIN_KEY;
  const given = req.get('x-admin-key') || '';
  if (!expected || given.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(given), Buffer.from(expected));
}

const byWhen = (a, b) => (a.date + a.time).localeCompare(b.date + b.time);

// Public: which slots are taken. No customer names.
app.get('/api/slots', async (req, res, next) => {
  try {
    const list = await store.read();
    res.json(list.map(({ date, time }) => ({ date, time })).sort(byWhen));
  } catch (err) { next(err); }
});

// Admin only: full bookings.
app.get('/api/bookings', async (req, res, next) => {
  if (!isAdmin(req)) return res.status(401).json({ error: 'admin key required' });
  try { res.json((await store.read()).sort(byWhen)); } catch (err) { next(err); }
});

app.post('/api/bookings', async (req, res, next) => {
  const { errors, booking } = validBooking(req.body);
  if (errors.length) return res.status(400).json({ errors });
  try {
    const created = await store.update((list) => {
      if (list.some((b) => b.date === booking.date && b.time === booking.time)) {
        return { list, value: null };
      }
      const row = { id: crypto.randomUUID(), ...booking };
      return { list: [...list, row], value: row };
    });
    if (!created) return res.status(409).json({ error: 'that slot is already booked' });
    res.status(201).json({ id: created.id, date: created.date, time: created.time });
  } catch (err) { next(err); }
});

app.delete('/api/bookings/:id', async (req, res, next) => {
  if (!isAdmin(req)) return res.status(401).json({ error: 'admin key required' });
  try {
    const removed = await store.update((list) => {
      const keep = list.filter((b) => b.id !== req.params.id);
      return { list: keep, value: keep.length !== list.length };
    });
    if (!removed) return res.status(404).json({ error: 'not found' });
    res.json({ ok: true });
  } catch (err) { next(err); }
});

app.get('/api/next', async (req, res, next) => {
  try {
    const [first] = (await store.read()).sort(byWhen);
    if (!first) return res.json({ next: null });
    res.json({ next: { when: `${formatDay(first.date)} ${first.time}` } });
  } catch (err) { next(err); }
});

app.use((err, req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'something went wrong, please try again' });
});

module.exports = app;
if (require.main === module) {
  if (!process.env.ADMIN_KEY) console.warn('ADMIN_KEY is not set: admin actions are disabled');
  app.listen(process.env.PORT || 3000, () => console.log('Slotly on :' + (process.env.PORT || 3000)));
}
