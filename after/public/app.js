// No secrets here: everything in this folder is sent to every visitor.
// Text is rendered with textContent, so a name can never run as code.
const $ = (id) => document.getElementById(id);

async function refresh() {
  const slots = await (await fetch('/api/slots')).json();
  const list = $('list');
  list.replaceChildren(...slots.map((s) => {
    const li = document.createElement('li');
    li.textContent = `${s.date} ${s.time}`;
    return li;
  }));
  const { next } = await (await fetch('/api/next')).json();
  $('next').textContent = next ? `Next booking: ${next.when}` : 'No bookings yet.';
}

$('f').onsubmit = async (e) => {
  e.preventDefault();
  const body = Object.fromEntries(new FormData(e.target));
  const res = await fetch('/api/bookings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  $('msg').textContent = res.ok ? 'Booked!' : (data.errors || [data.error]).join(', ');
  if (res.ok) e.target.reset();
  refresh();
};

refresh();
