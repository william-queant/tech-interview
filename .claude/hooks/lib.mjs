// Shared helpers for Claude Code hook scripts (Node, cross-platform, no dependencies).
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stripVTControlCharacters } from 'node:util';

export const projectDir =
  process.env.CLAUDE_PROJECT_DIR ?? join(dirname(fileURLToPath(import.meta.url)), '..', '..');

export const cacheDir = join(projectDir, '.claude', '.cache');

/** Reads the JSON payload Claude Code sends on stdin. */
export async function readHookInput() {
  let raw = '';
  for await (const chunk of process.stdin) raw += chunk;
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

/** Runs a local package bin (e.g. prettier) with the current Node, without a shell. */
export function runBin(pkgBinPath, args) {
  const bin = join(projectDir, 'node_modules', pkgBinPath);
  if (!existsSync(bin)) return { status: 0, output: '' };
  const res = spawnSync(process.execPath, [bin, ...args], { cwd: projectDir, encoding: 'utf8' });
  return { status: res.status ?? 1, output: `${res.stdout ?? ''}${res.stderr ?? ''}`.trim() };
}

/** Runs a shell command asynchronously and captures its combined output. */
export function runCommand(command) {
  return new Promise((resolve) => {
    const child = spawn(command, {
      cwd: projectDir,
      shell: true,
      env: { ...process.env, CI: '1' },
    });
    let output = '';
    child.stdout.on('data', (d) => (output += d));
    child.stderr.on('data', (d) => (output += d));
    child.on('close', (code) => resolve({ command, ok: code === 0, output }));
  });
}

export function git(args) {
  const res = spawnSync('git', args, { cwd: projectDir, encoding: 'utf8' });
  return res.status === 0 ? res.stdout : undefined;
}

export function readJson(file, fallback) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
}

export function writeJson(file, value) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(value, null, 2));
}

/** Keeps the end of a long output (the failing part is usually there). */
export function tail(text, max = 4000) {
  const clean = stripVTControlCharacters(text).trim();
  return clean.length > max ? `…${clean.slice(-max)}` : clean;
}
