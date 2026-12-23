#!/usr/bin/env node
/**
 * PostToolUse hook (Edit|Write|MultiEdit|generator_write_test): flags Playwright/POM anti-patterns in
 * the edited file and feeds them back to Claude (exit 2 + stderr) so it fixes
 * them immediately.
 *
 * Never blocks on its own errors: any parse/read failure exits 0.
 */
'use strict';

const fs = require('fs');
const path = require('path');

const RULES = [
  {
    scope: 'all',
    re: /\bwaitForTimeout\s*\(/,
    msg: 'waitForTimeout: use a web-first assertion or waitForResponse',
  },
  {
    scope: 'all',
    re: /['"]networkidle['"]/,
    msg: "networkidle: wait for the element that signals 'ready' instead",
  },
  { scope: 'all', re: /\b(test|describe)\.only\s*\(/, msg: 'test.only / describe.only left in code' },
  { scope: 'all', re: /\bpage\.pause\s*\(/, msg: 'page.pause() left in code' },
  { scope: 'all', re: /\bpage\.\$\$?\s*\(/, msg: 'page.$ / page.$$ (ElementHandle): use locators' },
  {
    scope: 'all',
    re: /(xpath=|locator\(\s*['"`]\/\/)/,
    msg: 'XPath locator: use getByRole / getByLabel / getByTestId',
  },
  {
    scope: 'pom',
    re: /\bexpect\s*[.(]/,
    msg: 'expect() in a page/component object: assertions belong in specs',
  },
  {
    scope: 'pom',
    re: /\bprocess\.env\b/,
    msg: 'process.env in a page object: read config from src/config/env.ts',
  },
  {
    scope: 'spec',
    re: /\bpage\.locator\s*\(|\bpage\.getBy\w+\s*\(/,
    msg: 'Selector in a spec: move it to a page object',
  },
  {
    scope: 'spec',
    re: /\bnew\s+\w+(Page|Component)\s*\(/,
    msg: 'Page object instantiated in a spec: use the fixture from @fixtures',
  },
  {
    scope: 'spec',
    re: /from\s+['"]@playwright\/test['"]/,
    msg: "Import test/expect from '@fixtures', not '@playwright/test'",
  },
];

function scopeOf(relPath) {
  const p = relPath.split(path.sep).join('/');
  if (!p.endsWith('.ts')) return null;
  if (/^src\/(pages|components)\//.test(p)) return 'pom';
  if (/^tests\/.*\.(spec|setup)\.ts$/.test(p)) return 'spec';
  if (/^(src|tests)\//.test(p)) return 'other';
  return null;
}

function findViolations(content, scope) {
  const found = [];
  const lines = content.split(/\r?\n/);
  lines.forEach((line, i) => {
    if (/^\s*(\/\/|\*)/.test(line)) return; // skip comments
    for (const rule of RULES) {
      if (rule.scope !== 'all' && rule.scope !== scope) continue;
      if (rule.re.test(line)) found.push(`  line ${i + 1}: ${rule.msg}`);
    }
  });
  return found;
}

function main(raw) {
  let input;
  try {
    input = JSON.parse(raw);
  } catch {
    return 0;
  }
  // Edit/Write use `file_path`; the Playwright MCP generator (generator_write_test) uses `fileName`.
  const filePath = input?.tool_input?.file_path ?? input?.tool_input?.fileName;
  if (!filePath) return 0;

  const projectDir = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();
  const rel = path.relative(projectDir, path.resolve(projectDir, filePath));
  const scope = scopeOf(rel);
  if (!scope) return 0;

  let content;
  try {
    content = fs.readFileSync(path.resolve(projectDir, filePath), 'utf8');
  } catch {
    return 0;
  }

  const violations = findViolations(content, scope);
  if (violations.length === 0) return 0;

  process.stderr.write(
    `[playwright-guard] ${rel} breaks the repo's Playwright/POM rules:\n${violations.join('\n')}\n` +
      'Fix these before continuing (see .claude/rules/playwright-pom.md).\n',
  );
  return 2;
}

if (require.main === module) {
  let raw = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (chunk) => (raw += chunk));
  process.stdin.on('end', () => process.exit(main(raw)));
}

module.exports = { main, scopeOf, findViolations };
