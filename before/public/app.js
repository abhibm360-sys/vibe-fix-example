const ADMIN_KEY = 'letmein123'; // used by the delete buttons

async function refresh() {
  const list = await (await fetch('/api/bookings')).json();
  document.getElementById('list').innerHTML = list
    .map((b) => `<li>${b.name} - ${b.date} ${b.time} <button onclick="del(${b.id})">x</button></li>`)
    .join('');
  const next = await (await fetch('/api/next')).json();
  document.getElementById('next').textContent = 'Next: ' + next.name + ' on ' + next.when;
}
async function del(id) {
  await fetch('/api/bookings/' + id, { method: 'DELETE', headers: { 'x-admin-key': ADMIN_KEY } });
  refresh();
}
document.getElementById('f').onsubmit = async (e) => {
  e.preventDefault();
  const body = Object.fromEntries(new FormData(e.target));
  await fetch('/api/bookings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  refresh();
};
refresh();
