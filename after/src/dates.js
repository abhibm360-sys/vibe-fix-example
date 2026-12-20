// "2026-12-20" is a calendar date, not a moment in time. new Date("2026-12-20")
// reads it as UTC midnight, which is still 19 Dec in the Americas. Format it as-is.
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function formatDay(isoDate) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const weekday = DAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${weekday} ${d} ${MONTHS[m - 1]} ${y}`;
}

module.exports = { formatDay };
