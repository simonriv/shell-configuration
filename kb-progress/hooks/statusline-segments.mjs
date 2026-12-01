// Pure rendering of the session segments of the status line (context and plan usage).
// Input shape: the JSON that Claude Code sends to statusLine commands on stdin.
import { paint } from '../lib/ansi.mjs';

const WARN_FROM_PERCENT = 50;
const DANGER_FROM_PERCENT = 80;
const RESET_SYMBOL = '↻';
const SEGMENT_JOINER = ' · ';
const USAGE_WINDOWS = [
  { key: 'five_hour', label: '5h' },
  { key: 'seven_day', label: '7d' },
];

function percentColor(percent) {
  if (percent >= DANGER_FROM_PERCENT) return 'red';
  if (percent >= WARN_FROM_PERCENT) return 'yellow';
  return 'green';
}

function formatPercent(value, options) {
  const percent = Math.round(value);
  return paint(`${percent}%`, percentColor(percent), options);
}

function dayKey(date, timeZone) {
  return date.toLocaleDateString('en-CA', { timeZone });
}

function formatResetTime(epochSeconds, { now, timeZone }) {
  const resetAt = new Date(epochSeconds * 1000);
  const time = resetAt.toLocaleTimeString('es-CO', { timeZone, hour: '2-digit', minute: '2-digit', hour12: false });
  if (dayKey(resetAt, timeZone) === dayKey(now, timeZone)) return time;
  const weekday = resetAt.toLocaleDateString('es-CO', { timeZone, weekday: 'short' }).replace('.', '');
  return `${weekday} ${time}`;
}

export function renderContextSegment(contextWindow, options) {
  const used = contextWindow?.used_percentage;
  return Number.isFinite(used) ? `CTX ${formatPercent(used, options)}` : '';
}

function renderUsageWindow({ label, limit }, options) {
  const text = `${label} ${formatPercent(limit.used_percentage, options)}`;
  return Number.isFinite(limit.resets_at) ? `${text} (${RESET_SYMBOL} ${formatResetTime(limit.resets_at, options)})` : text;
}

export function renderUsageSegment(rateLimits, options) {
  return USAGE_WINDOWS.map(({ key, label }) => ({ label, limit: rateLimits?.[key] }))
    .filter(({ limit }) => Number.isFinite(limit?.used_percentage))
    .map((usageWindow) => renderUsageWindow(usageWindow, options))
    .join(SEGMENT_JOINER);
}

export function renderSessionSegments(input, options) {
  return [renderContextSegment(input.context_window, options), renderUsageSegment(input.rate_limits, options)].filter(Boolean);
}
