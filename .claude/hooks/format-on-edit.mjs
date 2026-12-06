// PostToolUse hook (Edit|Write): "format on save" + lint.
// Prettier-formats the edited file, applies ESLint auto-fixes, and reports any remaining
// ESLint errors back to Claude (exit code 2 = stderr is shown to Claude; the edit is kept).
import { isAbsolute, relative } from 'node:path';
import { projectDir, readHookInput, runBin } from './lib.mjs';

const PRETTIER_EXT = /\.(ts|tsx|js|mjs|cjs|json|md|css|html|ya?ml)$/;
const ESLINT_EXT = /\.(ts|tsx|js|mjs|cjs)$/;

const input = await readHookInput();
const filePath = input.tool_input?.file_path;
if (!filePath) process.exit(0);

const rel = relative(projectDir, filePath).replace(/\\/g, '/');
if (rel.startsWith('..') || isAbsolute(rel) || rel.includes('node_modules/')) process.exit(0);

if (PRETTIER_EXT.test(rel)) {
  runBin('prettier/bin/prettier.cjs', ['--write', '--log-level', 'warn', rel]);
}

if (ESLINT_EXT.test(rel)) {
  const lint = runBin('eslint/bin/eslint.js', ['--fix', '--quiet', '--no-warn-ignored', rel]);
  if (lint.status !== 0) {
    process.stderr.write(`ESLint errors remain in ${rel} after auto-fix:\n${lint.output}\n`);
    process.exit(2);
  }
}
