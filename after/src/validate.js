const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):(00|30)$/; // 30-minute slots

function validBooking(body) {
  const errors = [];
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  if (name.length < 1 || name.length > 60) errors.push('name must be 1-60 characters');
  if (!DATE.test(body?.date ?? '') || Number.isNaN(Date.parse(body.date + 'T00:00:00Z'))) errors.push('date must be YYYY-MM-DD');
  if (!TIME.test(body?.time ?? '')) errors.push('time must be HH:00 or HH:30');
  return { errors, booking: { name, date: body?.date, time: body?.time } };
}

module.exports = { validBooking };
