#!/usr/bin/env node
// Claude Code status line after the KB moved to Tarvik (V1a, 2026-12-01): Tarvik's line, the session segments
// (context, usage) and the live progress of long test suites launched with kb-progress.
import { execFileSync } from 'node:child_process';
import { renderSessionSegments } from './statusline-segments.mjs';
import { renderTestProgressSegment, visibleProgressRecords } from '../lib/test-progress.mjs';
import { isProcessAlive, readSessionProgressRecords } from '../lib/test-progress-store.mjs';
import { resolveClaudeDir } from '../lib/util.mjs';

const SECTION_SEPARATOR = ' | ';

function parseInput(raw) {
  try {
    return raw.trim() ? JSON.parse(raw) : {};
  } catch {
    return {}; // a malformed payload still renders the Tarvik line
  }
}

function tarvikLine() {
  try {
    return execFileSync('tarvik', ['statusline'], { encoding: 'utf8', timeout: 1500 }).trim();
  } catch {
    return 'tvk ✖';
  }
}

function renderLine(input) {
  const options = { color: !process.env.NO_COLOR, now: new Date() };
  const records = readSessionProgressRecords({ claudeDir: resolveClaudeDir(), sessionId: input.session_id });
  const progress = renderTestProgressSegment(visibleProgressRecords(records, { now: options.now, isProcessAlive }), options);
  return [tarvikLine(), ...renderSessionSegments(input, options), progress].filter(Boolean).join(SECTION_SEPARATOR);
}

let raw = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => { raw += chunk; });
process.stdin.on('end', () => {
  try {
    process.stdout.write(`${renderLine(parseInput(raw))}\n`);
  } catch {
    process.stdout.write('tvk ✖ error\n');
  }
});
