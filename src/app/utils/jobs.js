// Today's date as 'YYYY-MM-DD' in the user's own time zone.
export function todayString() {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

// A job is open if its status is open and the closing date has not passed.
export function isJobOpen(job) {
  if (!job) return false;
  if (job.status === 'closed') return false;
  if (job.closing_date && String(job.closing_date).slice(0, 10) < todayString()) return false;
  return true;
}

export function formatClosingDate(value) {
  if (!value) return null;
  const [y, m, d] = String(value).slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}
