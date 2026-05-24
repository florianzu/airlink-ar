// =============================================================================
// AirLink — Formatters
//
// Toda la UI usa es-AR. Cualquier número, fecha o moneda que va al DOM pasa
// por estos helpers para mantener consistencia.
// =============================================================================

const LOCALE = 'es-AR';
const TIME_ZONE = 'America/Argentina/Buenos_Aires';

const arsFormatter = new Intl.NumberFormat(LOCALE, {
  style: 'currency',
  currency: 'ARS',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0
});

const numberFormatter = new Intl.NumberFormat(LOCALE, {
  maximumFractionDigits: 2
});

const dateFormatter = new Intl.DateTimeFormat(LOCALE, {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: TIME_ZONE
});

const dateLongFormatter = new Intl.DateTimeFormat(LOCALE, {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: TIME_ZONE
});

const dateTimeFormatter = new Intl.DateTimeFormat(LOCALE, {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
  timeZone: TIME_ZONE
});

const timeFormatter = new Intl.DateTimeFormat(LOCALE, {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
  timeZone: TIME_ZONE
});

const relativeFormatter = new Intl.RelativeTimeFormat(LOCALE, { numeric: 'auto' });

export function formatARS(amount: number | string | null | undefined): string {
  if (amount === null || amount === undefined || amount === '') return '—';
  const value = typeof amount === 'string' ? Number(amount) : amount;
  if (Number.isNaN(value)) return '—';
  return arsFormatter.format(value);
}

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—';
  return numberFormatter.format(value);
}

export function formatDate(value: Date | string | null | undefined): string {
  if (!value) return '—';
  const d = typeof value === 'string' ? new Date(value) : value;
  return dateFormatter.format(d);
}

export function formatDateLong(value: Date | string | null | undefined): string {
  if (!value) return '—';
  const d = typeof value === 'string' ? new Date(value) : value;
  return dateLongFormatter.format(d);
}

export function formatDateTime(value: Date | string | null | undefined): string {
  if (!value) return '—';
  const d = typeof value === 'string' ? new Date(value) : value;
  return dateTimeFormatter.format(d);
}

export function formatTime(value: Date | string | null | undefined): string {
  if (!value) return '—';
  const d = typeof value === 'string' ? new Date(value) : value;
  return timeFormatter.format(d);
}

// Devuelve "en 3 días", "hace 2 horas", etc.
export function formatRelative(value: Date | string | null | undefined, from: Date = new Date()): string {
  if (!value) return '—';
  const d = typeof value === 'string' ? new Date(value) : value;
  const diffMs = d.getTime() - from.getTime();
  const diffSec = Math.round(diffMs / 1000);
  const absSec = Math.abs(diffSec);

  if (absSec < 60) return relativeFormatter.format(diffSec, 'second');
  if (absSec < 3600) return relativeFormatter.format(Math.round(diffSec / 60), 'minute');
  if (absSec < 86400) return relativeFormatter.format(Math.round(diffSec / 3600), 'hour');
  if (absSec < 86400 * 30) return relativeFormatter.format(Math.round(diffSec / 86400), 'day');
  if (absSec < 86400 * 365) return relativeFormatter.format(Math.round(diffSec / (86400 * 30)), 'month');
  return relativeFormatter.format(Math.round(diffSec / (86400 * 365)), 'year');
}

// "Carlos Alpha" → "CA" para fallbacks de Avatar.
export function initials(name: string | null | undefined): string {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase() ?? '').join('') || '?';
}
