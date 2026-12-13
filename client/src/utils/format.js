// Date and duration helpers shared by several pages.
const pad = (n) => String(n).padStart(2, '0');

// Date -> value for <input type="datetime-local"> (local time, no seconds)
export const toLocalInput = (date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;

// datetime-local value -> ISO 8601 (UTC) for the API
export const toIso = (local) => (local ? new Date(local).toISOString() : '');

export const formatDateTime = (value) =>
  value ? new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '—';

// Milliseconds -> "45 min", "3h 20m", "2d 5h"
export const formatDuration = (ms) => {
  if (ms == null || Number.isNaN(ms)) return '—';
  const minutes = Math.round(ms / 60000);
  if (minutes < 1) return '< 1 min';
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ${minutes % 60}m`;
  return `${Math.floor(hours / 24)}d ${hours % 24}h`;
};
export const formatFrequency = (perDay) => {
  if (perDay == null) return 'N/A';
  if (perDay === 0) return '0 / week';
  return perDay >= 1 ? `${perDay.toFixed(1)} / day` : `${(perDay * 7).toFixed(1)} / week`;
};

export const formatPercent = (value) => (value == null ? 'N/A' : `${value.toFixed(1)}%`);

export const formatDurationOrNA = (ms) => (ms == null ? 'N/A' : formatDuration(ms));