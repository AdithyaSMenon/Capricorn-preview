export const statuses = { new: 'New', in_progress: 'In progress', resolved: 'Resolved' };

const dateFormat = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit',
  timeZone: 'Asia/Kolkata',
});

export function receivedAt(value) {
  return value && Number.isFinite(Date.parse(value)) ? dateFormat.format(new Date(value)) : 'Date unavailable';
}

export function dialNumber(input) {
  const number = (input || '').trim().replace(/[ ().-]/g, '');
  return /^\+?\d{7,15}$/.test(number) && !/^\+?0+$/.test(number) ? number : '';
}

export function whatsappNumber(number) {
  if (/^0?[6-9]\d{9}$/.test(number)) return '91' + number.slice(-10);
  if (/^91[6-9]\d{9}$/.test(number)) return number;
  return /^\+[1-9]\d{7,14}$/.test(number) ? number.slice(1) : '';
}
