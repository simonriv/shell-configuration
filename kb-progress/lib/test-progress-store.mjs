// File storage of live test progress: <claudeDir>/kb-progress/<sessionId>/<label>.json
import fs from 'node:fs';
import path from 'node:path';

const PLAIN_NAME = /^[A-Za-z0-9_-]{1,64}$/;
const STORE_DIR_NAME = 'kb-progress';
const STALE_SESSION_MS = 7 * 24 * 60 * 60 * 1000;

export function isPlainName(value) {
  return typeof value === 'string' && PLAIN_NAME.test(value);
}

function sessionDir(claudeDir, sessionId) {
  // Both names become path segments: anything but a plain name could escape the store.
  if (!isPlainName(sessionId)) throw new Error(`kb-progress: session id no válido: ${JSON.stringify(sessionId)}`);
  return path.join(claudeDir, STORE_DIR_NAME, sessionId);
}

export function writeProgressRecord({ claudeDir, sessionId, record }) {
  if (!isPlainName(record.label)) throw new Error(`kb-progress: etiqueta no válida: ${JSON.stringify(record.label)}`);
  const dir = sessionDir(claudeDir, sessionId);
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${record.label}.json`);
  const temporary = `${file}.${process.pid}.tmp`;
  // Rename is atomic, so the status line never reads a half-written record.
  fs.writeFileSync(temporary, JSON.stringify(record));
  fs.renameSync(temporary, file);
}

function readRecord(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    // A record removed or replaced between listing and reading is simply skipped.
    return null;
  }
}

export function readSessionProgressRecords({ claudeDir, sessionId }) {
  if (!isPlainName(sessionId)) return [];
  const dir = sessionDir(claudeDir, sessionId);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((name) => name.endsWith('.json'))
    .map((name) => readRecord(path.join(dir, name)))
    .filter(Boolean);
}

export function pruneStaleSessions({ claudeDir, now }) {
  const root = path.join(claudeDir, STORE_DIR_NAME);
  if (!fs.existsSync(root)) return;
  for (const name of fs.readdirSync(root)) {
    const dir = path.join(root, name);
    if (now.getTime() - fs.statSync(dir).mtimeMs > STALE_SESSION_MS) fs.rmSync(dir, { recursive: true, force: true });
  }
}

export function isProcessAlive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    // EPERM: the process exists but belongs to another user.
    return error.code === 'EPERM';
  }
}
