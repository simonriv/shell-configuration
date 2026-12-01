// Live test progress: the output protocol, the progress record and its status line segment.
//
// Protocol: a test runner prints one line per finished unit (suite, file or script):
//   [<done>/<total>] ok <name>
//   [<done>/<total>] FAIL <name>
// The status token is optional so Playwright's `line` reporter ("[12/150] [chromium] › …") also counts.
import { paint, stripAnsi } from './ansi.mjs';

const PROGRESS_LINE = /^\s*\[(\d+)\/(\d+)\](?:\s+(ok|FAIL)\b)?/;
const FAILURE_TOKEN = 'FAIL';
const FINISHED_VISIBLE_MS = 2 * 60 * 1000;
const SEGMENT_LABEL = 'TEST';
const RECORD_JOINER = ' · ';
const PENDING_MARK = '…';

export function parseProgressLine(line) {
  const match = PROGRESS_LINE.exec(stripAnsi(line));
  if (!match) return null;
  return { done: Number(match[1]), total: Number(match[2]), isFailure: match[3] === FAILURE_TOKEN };
}

export function createProgressRecord({ label, pid, now }) {
  return { label, pid, startedAt: now.toISOString(), finishedAt: null, exitCode: null, done: 0, total: null, failed: 0 };
}

/** Returns the advanced record, or null when the line is not part of the protocol. */
export function applyOutputLine(record, line) {
  const progress = parseProgressLine(line);
  if (!progress) return null;
  return { ...record, done: progress.done, total: progress.total, failed: record.failed + (progress.isFailure ? 1 : 0) };
}

export function finishProgressRecord(record, { exitCode, now }) {
  return { ...record, exitCode, finishedAt: now.toISOString() };
}

function isVisible(record, { now, isProcessAlive }) {
  if (record.finishedAt === null) return isProcessAlive(record.pid);
  return now.getTime() - Date.parse(record.finishedAt) <= FINISHED_VISIBLE_MS;
}

export function visibleProgressRecords(records, context) {
  return records.filter((record) => isVisible(record, context)).sort((a, b) => a.startedAt.localeCompare(b.startedAt));
}

function statusMark(record, options) {
  if (record.failed > 0) return paint(`✗${record.failed}`, 'red', options);
  if (record.finishedAt === null) return '';
  return record.exitCode === 0 ? paint('✓', 'green', options) : paint('✗', 'red', options);
}

function renderRecord(record, options) {
  const count = record.total === null ? PENDING_MARK : `${record.done}/${record.total}`;
  return [record.label, count, statusMark(record, options)].filter(Boolean).join(' ');
}

export function renderTestProgressSegment(records, options) {
  if (records.length === 0) return '';
  return `${SEGMENT_LABEL} ${records.map((record) => renderRecord(record, options)).join(RECORD_JOINER)}`;
}
