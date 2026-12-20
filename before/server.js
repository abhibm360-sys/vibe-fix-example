// Slotly: book a 30-minute appointment. Generated quickly with an AI app builder.
const express = require('express');
const fs = require('fs/promises');
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const DB = process.env.DB_FILE || path.join(__dirname, 'bookings.json');
const ADMIN_KEY = 'letmein123';

async function load() {
  try { return JSON.parse(await fs.readFile(DB, 'utf8')); } catch { return []; }
}
function save(list) {
  fs.writeFile(DB, JSON.stringify(list, null, 2));
}

app.get('/api/bookings', async (req, res) => {
  res.json(await load());
});

app.post('/api/bookings', async (req, res) => {
  const { name, date, time } = req.body;
  const list = await load();
  list.push({ id: list.length + 1, name, date, time });
  save(list);
  res.json({ ok: true });
});

app.delete('/api/bookings/:id', async (req, res) => {
  if (req.headers['x-admin-key'] !== ADMIN_KEY) return res.status(401).json({ error: 'no' });
  const list = await load();
  save(list.filter((b) => b.id != req.params.id));
  res.json({ ok: true });
});

app.get('/api/next', async (req, res) => {
  const list = await load();
  const next = list.sort((a, b) => new Date(a.date) - new Date(b.date))[0];
  res.json({ name: next.name, when: new Date(next.date).toDateString() + ' ' + next.time });
});

module.exports = app;
if (require.main === module) app.listen(process.env.PORT || 3000, () => console.log('Slotly on :3000'));
