export function splitName(fullName) {
  const s = String(fullName || '').trim().replace(/\s+/g, ' ');
  if (!s) return { firstName: '', lastName: '' };
  const parts = s.split(' ');
  return parts.length === 1
    ? { firstName: parts[0], lastName: '' }
    : { firstName: parts[0], lastName: parts.slice(1).join(' ') };
}

export function normaliseUkPostcode(input) {
  if (!input) return '';
  let s = String(input).toUpperCase().trim().replace(/\s+/g, '');
  if (s.length > 3) s = s.slice(0, -3) + ' ' + s.slice(-3);
  return s.trim();
}

export function normaliseUkPhone(input) {
  if (!input) return '';
  let s = String(input).trim().replace(/[^\d+]/g, '');

  if (s.startsWith('+44')) s = '0' + s.slice(3);
  if (s.startsWith('0044')) s = '0' + s.slice(4);
  if (s.startsWith('44') && !s.startsWith('440')) s = '0' + s.slice(2);

  return s.replace(/\D/g, '');
}

export function isPlausibleEmail(email) {
  const e = String(email || '').trim().toLowerCase();
  return e.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
}

export function parseDobToISO(dobStr) {
  const m = String(dobStr || '').trim().match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/);
  if (!m) return '';
  const dd = m[1].padStart(2, '0');
  const mm = m[2].padStart(2, '0');
  return `${m[3]}-${mm}-${dd}`;
}

export function parseEnquiryDateToUTC(dateStr) {
  // "10-2-2026 16:50"
  const m = String(dateStr || '').trim().match(/^(\d{1,2})-(\d{1,2})-(\d{4})\s+(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const dd = Number(m[1]), mm = Number(m[2]), yyyy = Number(m[3]);
  const hh = Number(m[4]), min = Number(m[5]);
  return new Date(Date.UTC(yyyy, mm - 1, dd, hh, min, 0));
}
