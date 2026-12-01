// ANSI coloring for the status line; callers decide whether color is enabled.
const CODES = { green: '\x1b[32m', yellow: '\x1b[33m', red: '\x1b[31m' };
const RESET = '\x1b[0m';
const ANSI_SEQUENCE = /\x1b\[[0-9;]*m/g;

export function paint(text, colorName, { color }) {
  return color ? `${CODES[colorName]}${text}${RESET}` : text;
}

export function stripAnsi(text) {
  return text.replace(ANSI_SEQUENCE, '');
}
