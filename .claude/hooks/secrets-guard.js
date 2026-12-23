#!/usr/bin/env node
/**
 * PreToolUse hook (Read|Bash|PowerShell|Grep|Glob): blocks attempts to read local
 * secrets (`.env`, `.env.<anything>` except `.env.example`, and `.auth/`
 * storage states with session cookies). The `deny` rules in settings.json only
 * cover a few fixed names (`.env`, `.env.local`, `.env.*.local`); this also
 * covers `.env.staging`, `.env.production`... and the shell and search side doors.
 *
 * Exit 2 + stderr blocks the call and tells Claude why. Never blocks on its
 * own errors: any parse failure exits 0.
 */
'use strict';

// `.env` or `.env.<suffix>` as a path segment, excluding `.env.example`.
const ENV_FILE = /(^|[\s/\\'"=:(])\.env(\.(?!example\b)[\w.-]+)?(?=$|[\s/\\'";|&)<>])/;
// The `.auth` directory (Playwright storageState with session cookies).
const AUTH_DIR = /(^|[\s/\\'"=:(])\.auth([/\\]|(?=$|[\s'";|&)<>]))/;

function textsOf(toolInput) {
  if (!toolInput || typeof toolInput !== 'object') return [];
  return [toolInput.command, toolInput.file_path, toolInput.path, toolInput.pattern, toolInput.glob].filter(
    (v) => typeof v === 'string',
  );
}

function findSecretAccess(toolInput) {
  for (const text of textsOf(toolInput)) {
    if (ENV_FILE.test(text)) return '.env (use .env.example or src/config/env.ts instead)';
    if (AUTH_DIR.test(text)) return '.auth/ (storage state with session cookies)';
  }
  return null;
}

function main(raw) {
  let input;
  try {
    input = JSON.parse(raw);
  } catch {
    return 0;
  }
  const hit = findSecretAccess(input?.tool_input);
  if (!hit) return 0;

  process.stderr.write(
    `[secrets-guard] Blocked: this command touches ${hit}. ` +
      'Secrets stay out of the agent context (see .claude/rules/qa-security.md). ' +
      'Ask the user if you really need a value from it.\n',
  );
  return 2;
}

if (require.main === module) {
  let raw = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (chunk) => (raw += chunk));
  process.stdin.on('end', () => process.exit(main(raw)));
}

module.exports = { main, findSecretAccess };
