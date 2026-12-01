#!/usr/bin/env node
// kb-progress run <label> -- <command> [args...]
// Runs a test command unchanged (same output, same exit code) and records its live progress
// for the status line of the Claude Code session that launched it.
import { spawn } from 'node:child_process';
import os from 'node:os';
import { applyOutputLine, createProgressRecord, finishProgressRecord } from '../lib/test-progress.mjs';
import { isPlainName, pruneStaleSessions, writeProgressRecord } from '../lib/test-progress-store.mjs';
import { resolveClaudeDir } from '../lib/util.mjs';

const USAGE = 'uso: kb-progress run <etiqueta> -- <comando> [args...]  (etiqueta: letras, números, - o _)';
const EXIT_USAGE = 64;
const EXIT_NOT_STARTED = 127;
const SIGNAL_EXIT_BASE = 128;
const FORWARDED_SIGNALS = ['SIGINT', 'SIGTERM', 'SIGHUP'];

function parseArgs(argv) {
  const separator = argv.indexOf('--');
  const [subcommand, label] = argv.slice(0, separator);
  const command = argv.slice(separator + 1);
  const isValid = separator === 2 && subcommand === 'run' && isPlainName(label) && command.length > 0;
  return isValid ? { label, command } : null;
}

function createRecorder({ label, sessionId }) {
  const claudeDir = resolveClaudeDir();
  let record = createProgressRecord({ label, pid: process.pid, now: new Date() });
  const save = () => {
    try {
      writeProgressRecord({ claudeDir, sessionId, record });
    } catch (error) {
      // Progress is a convenience: a storage failure must never break the test run.
      process.stderr.write(`kb-progress: no se pudo guardar el avance (${error.message})\n`);
    }
  };
  pruneStaleSessions({ claudeDir, now: new Date() });
  save();
  return {
    line(text) {
      const advanced = applyOutputLine(record, text);
      if (!advanced) return;
      record = advanced;
      save();
    },
    finish(exitCode) {
      record = finishProgressRecord(record, { exitCode, now: new Date() });
      save();
    },
  };
}

const NO_RECORDER = { line() {}, finish() {} };

function pipeLines(source, target, onLine) {
  let pending = '';
  source.setEncoding('utf8');
  source.on('data', (chunk) => {
    target.write(chunk);
    const lines = (pending + chunk).split('\n');
    pending = lines.pop();
    lines.forEach(onLine);
  });
  source.on('end', () => pending && onLine(pending));
}

function exitCodeOf(code, signal) {
  return code ?? SIGNAL_EXIT_BASE + (os.constants.signals[signal] ?? 0);
}

function run({ label, command }) {
  const sessionId = process.env.CLAUDE_CODE_SESSION_ID;
  const recorder = sessionId ? createRecorder({ label, sessionId }) : NO_RECORDER;
  const child = spawn(command[0], command.slice(1), { stdio: ['inherit', 'pipe', 'pipe'] });
  FORWARDED_SIGNALS.forEach((signal) => process.on(signal, () => child.kill(signal)));
  pipeLines(child.stdout, process.stdout, (line) => recorder.line(line));
  pipeLines(child.stderr, process.stderr, (line) => recorder.line(line));
  let hasFailedToStart = false;
  child.on('error', (error) => {
    hasFailedToStart = true;
    process.stderr.write(`kb-progress: no se pudo ejecutar ${command[0]} (${error.code ?? error.message})\n`);
    recorder.finish(EXIT_NOT_STARTED);
    process.exitCode = EXIT_NOT_STARTED;
  });
  child.on('close', (code, signal) => {
    if (hasFailedToStart) return;
    const exitCode = exitCodeOf(code, signal);
    recorder.finish(exitCode);
    process.exitCode = exitCode;
  });
}

const parsed = parseArgs(process.argv.slice(2));
if (parsed) {
  run(parsed);
} else {
  process.stderr.write(`${USAGE}\n`);
  process.exitCode = EXIT_USAGE;
}
