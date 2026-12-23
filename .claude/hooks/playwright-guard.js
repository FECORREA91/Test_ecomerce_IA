#!/usr/bin/env node
/**
 * PostToolUse hook (Edit|Write|MultiEdit|generator_write_test): flags Playwright/Screenplay anti-patterns in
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
    scope: 'screenplay',
    re: /\bexpect\s*[.(]/,
    msg: 'expect() in a task/interaction/question/target: assertions belong in specs',
  },
  {
    scope: 'screenplay',
    re: /\bprocess\.env\b/,
    msg: 'process.env in the Screenplay layer: read config from src/config/env.ts',
  },
  {
    scope: 'legacy',
    re: /\S/,
    msg: 'src/pages and src/components are gone: locators go in src/ui (Target), actions in src/tasks or src/interactions, reads in src/questions',
  },
  {
    scope: 'spec',
    re: /\bpage\.locator\s*\(|\bpage\.getBy\w+\s*\(|\.locate\s*\(/,
    msg: 'Selector in a spec: define a Target in src/ui and use actor.sees(Target) or a Question',
  },
  {
    scope: 'spec',
    re: /\bpage\.\w+\s*\(/,
    msg: 'page used in a spec: the actor acts through tasks/interactions (ability BrowseTheWeb)',
  },
  {
    scope: 'spec',
    re: /\bnew\s+(Actor|\w+(Page|Component))\s*\(/,
    msg: 'Actor or page object created in a spec: use the actor fixture (shopper) from @fixtures',
  },
  {
    scope: 'spec',
    re: /\.(abilityTo|performAs|answeredBy)\s*\(/,
    msg: 'Screenplay internals in a spec: use actor.attemptsTo(...), actor.asks(...) and actor.sees(...)',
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
  if (/^src\/(pages|components)\//.test(p)) return 'legacy';
  if (/^src\/(screenplay|abilities|interactions|questions|tasks|ui)\//.test(p)) return 'screenplay';
  if (/^tests\/.*\.(spec|setup)\.ts$/.test(p)) return 'spec';
  if (/^(src|tests)\//.test(p)) return 'other';
  return null;
}

function findViolations(content, scope) {
  const found = [];
  const lines = content.split(/\r?\n/);
  lines.forEach((line, i) => {
    if (/^\s*(\/\/|\/?\*)/.test(line)) return; // skip comments (//, /** and * lines)
    for (const rule of RULES) {
      if (rule.scope !== 'all' && rule.scope !== scope) continue;
      if (rule.scope === 'legacy' && found.length > 0) continue; // one message per file is enough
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
    `[playwright-guard] ${rel} breaks the repo's Playwright/Screenplay rules:\n${violations.join('\n')}\n` +
      'Fix these before continuing (see .claude/rules/playwright-screenplay.md).\n',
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
