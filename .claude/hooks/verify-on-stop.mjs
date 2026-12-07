// Stop hook: the local "CI". When Claude finishes a turn that changed source files, run
// typecheck + unit tests. On failure, block the stop so Claude fixes it (bounded retries).
// Skips instantly when nothing changed since the last green run.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  cacheDir,
  git,
  projectDir,
  readHookInput,
  readJson,
  runCommand,
  tail,
  writeJson,
} from './lib.mjs';

const MAX_BLOCKS = 2; // how many times in a row Claude is sent back to fix failures
const SOURCE = /\.(ts|tsx|js|mjs|cjs|json|css|html|sql)$/;
const IGNORED = /^(\.claude|docs)\//;

const input = await readHookInput();
const stateFile = join(cacheDir, 'verify-state.json');
const state = readJson(stateFile, { lastGreen: '', blocks: {} });

// Fingerprint the uncommitted source changes (path + content).
const status = git(['status', '--porcelain=v1', '-z', '--untracked-files=all']);
if (status === undefined) process.exit(0); // not a git repo

const entries = status.split('\0').filter(Boolean);
const changed = [];
for (let i = 0; i < entries.length; i++) {
  const entry = entries[i];
  const path = entry.slice(3);
  if (entry[0] === 'R' || entry[0] === 'C') i++; // skip the rename source path
  if (SOURCE.test(path) && !IGNORED.test(path)) changed.push(path);
}
if (changed.length === 0) process.exit(0);

const hash = createHash('sha1');
for (const path of changed.sort()) {
  const abs = join(projectDir, path);
  hash.update(path).update(existsSync(abs) ? readFileSync(abs) : 'deleted');
}
const fingerprint = hash.digest('hex');
if (fingerprint === state.lastGreen) process.exit(0);

const results = await Promise.all([runCommand('bun run typecheck'), runCommand('bun run test')]);
const failed = results.filter((r) => !r.ok);
const sessionId = input.session_id ?? 'default';

if (failed.length === 0) {
  writeJson(stateFile, { lastGreen: fingerprint, blocks: {} });
  console.log(JSON.stringify({ systemMessage: '✅ pipeline: typecheck + unit tests passed' }));
  process.exit(0);
}

const blocks = state.blocks[sessionId] ?? 0;
const report = failed.map((r) => `### \`${r.command}\` failed\n${tail(r.output)}`).join('\n\n');

if (blocks >= MAX_BLOCKS) {
  writeJson(stateFile, { ...state, blocks: { ...state.blocks, [sessionId]: 0 } });
  console.log(
    JSON.stringify({
      systemMessage: `❌ pipeline still red after ${MAX_BLOCKS} fix attempts: ${failed.map((r) => r.command).join(', ')}. Run \`bun run check\` to see details.`,
    }),
  );
  process.exit(0);
}

writeJson(stateFile, { ...state, blocks: { ...state.blocks, [sessionId]: blocks + 1 } });
console.log(
  JSON.stringify({
    decision: 'block',
    reason: `Pipeline failed (attempt ${blocks + 1}/${MAX_BLOCKS}). Fix the root cause (do not skip or weaken tests), then finish.\n\n${report}`,
  }),
);
