import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const TIME_ZONE = 'America/Bogota';
const IS_CASE_INSENSITIVE_FS = process.platform === 'darwin' || process.platform === 'win32';

export function homeDir() {
  return process.env.HOME || os.homedir();
}

export function expandHome(p) {
  if (p === '~') return homeDir();
  if (p.startsWith('~/')) return path.join(homeDir(), p.slice(2));
  return p;
}

export function resolveRoot(env = process.env) {
  return path.resolve(expandHome(env.KB_ROOT || '~/kb'));
}

export function resolveClaudeDir(env = process.env) {
  return path.resolve(expandHome(env.KB_CLAUDE_DIR || env.CLAUDE_CONFIG_DIR || '~/.claude'));
}

export function today(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE }).format(now);
}

export function daysBetween(fromIsoDate, now = new Date()) {
  const from = new Date(`${fromIsoDate.slice(0, 10)}T00:00:00Z`);
  const to = new Date(`${today(now)}T00:00:00Z`);
  return Math.round((to - from) / 86_400_000);
}

export function isIsoDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
}

export function readTextOrNull(file) {
  try {
    return fs.readFileSync(file, 'utf8');
  } catch {
    return null;
  }
}

export function countLines(text) {
  if (!text) return 0;
  const trimmed = text.endsWith('\n') ? text.slice(0, -1) : text;
  return trimmed.split('\n').length;
}

export function realpathOrNull(p) {
  try {
    return fs.realpathSync(p);
  } catch {
    return null;
  }
}

// macOS may report the same path in NFC or NFD (e.g. "Autónoma"), and its file system is case-insensitive.
function comparablePath(p) {
  const nfc = p.normalize('NFC');
  return IS_CASE_INSENSITIVE_FS ? nfc.toLowerCase() : nfc;
}

export function samePath(a, b) {
  if (a === null || b === null) return false;
  return comparablePath(a) === comparablePath(b);
}

export function isPathInside(child, parent) {
  const c = comparablePath(child);
  const p = comparablePath(parent);
  return c === p || c.startsWith(p.endsWith(path.sep) ? p : p + path.sep);
}

export function walkFiles(dir, { skipDirs = new Set(), filter = () => true } = {}) {
  const out = [];
  const stack = [dir];
  while (stack.length) {
    const current = stack.pop();
    let entries;
    try {
      entries = fs.readdirSync(current, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of entries) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) {
        if (!skipDirs.has(entry.name)) stack.push(full);
      } else if (entry.isFile() && filter(full)) {
        out.push(full);
      }
    }
  }
  return out.sort();
}

export function normalizeText(text) {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

export function toKebabCase(text) {
  return normalizeText(text)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

const STOPWORDS = new Set(
  'a al and con de del el en es for in la las los of on or para por que the to un una y'.split(' '),
);

export function titleTokens(text) {
  return new Set(
    normalizeText(text)
      .split(/[^a-z0-9]+/)
      .filter((t) => t.length > 1 && !STOPWORDS.has(t)),
  );
}

export function jaccard(a, b) {
  if (a.size === 0 || b.size === 0) return 0;
  let shared = 0;
  for (const t of a) if (b.has(t)) shared += 1;
  return shared / (a.size + b.size - shared);
}

export function appendCapped(file, text, maxBytes = 256 * 1024) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  let size = 0;
  try {
    size = fs.statSync(file).size;
  } catch {
    size = 0;
  }
  if (size > maxBytes) {
    const kept = fs.readFileSync(file, 'utf8').slice(-Math.floor(maxBytes / 2));
    fs.writeFileSync(file, kept);
  }
  fs.appendFileSync(file, text);
}
