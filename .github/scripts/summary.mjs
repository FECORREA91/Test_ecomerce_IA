// Resume los resultados de Allure (sin tocar playwright.config.ts).
//   node summary.mjs collect <allure-results> <label> <out.json>   (en cada celda)
//   node summary.mjs render <stats-dir>                            (en el job report)
//   node summary.mjs check <stats-dir> <strict:true|false>         (en el job report; exit 1 si falla)
// Un test es "flaky" si su ultimo intento paso pero hubo intentos previos fallidos.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const out = (...lines) => process.stdout.write(`${lines.join('\n')}\n`);
const escapeData = (s) => s.replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
const escapeCell = (s) => s.replace(/[|`\r\n]/g, ' ').slice(0, 200);

// JSON corrupto: aviso con el nombre del archivo y se sigue con el resto.
function readJson(file) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    out(`::warning title=Unreadable result file::${escapeData(`${file}: ${error.message}`)}`);
    return null;
  }
}

function loadStats(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .map((f) => readJson(join(dir, f)))
    .filter((s) => s && typeof s.label === 'string')
    .sort((a, b) => a.label.localeCompare(b.label));
}

const executed = (s) => s.passed + s.failed + s.flaky;
const FAILED = new Set(['failed', 'broken']);

function collect(dir, label, outFile) {
  const attempts = new Map();
  const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('-result.json')) : [];
  for (const file of files) {
    const r = readJson(join(dir, file));
    if (!r) continue;
    const key = r.historyId ?? r.uuid;
    attempts.set(key, [...(attempts.get(key) ?? []), r]);
  }
  const stats = { label, passed: 0, failed: 0, flaky: 0, skipped: 0, failures: [], flakyTests: [] };
  for (const list of attempts.values()) {
    list.sort((a, b) => (a.stop ?? 0) - (b.stop ?? 0));
    const last = list[list.length - 1];
    const name = `${label}: ${last.fullName ?? last.name}`;
    if (FAILED.has(last.status)) {
      const message = (last.statusDetails?.message ?? '').split('\n')[0].slice(0, 300);
      stats.failed += 1;
      stats.failures.push({ name, message });
      out(`::error title=${escapeData(name).replace(/[:,]/g, '_')}::${escapeData(message)}`);
    } else if (last.status === 'passed' && list.some((r) => r.status !== 'passed')) {
      stats.flaky += 1;
      stats.flakyTests.push(name);
      out(`::warning title=Flaky::${escapeData(name)}`);
    } else if (last.status === 'passed') {
      stats.passed += 1;
    } else {
      stats.skipped += 1;
    }
  }
  mkdirSync(dirname(outFile), { recursive: true });
  writeFileSync(outFile, JSON.stringify(stats));
}

function render(dir) {
  const all = loadStats(dir);
  const sum = (k) => all.reduce((n, s) => n + s[k], 0);
  out('## E2E results');
  out('');
  out('| Cell | Passed | Failed | Flaky | Skipped |');
  out('| --- | ---: | ---: | ---: | ---: |');
  for (const s of all) out(`| ${s.label} | ${s.passed} | ${s.failed} | ${s.flaky} | ${s.skipped} |`);
  out(
    `| **Total** | **${sum('passed')}** | **${sum('failed')}** | **${sum('flaky')}** | **${sum('skipped')}** |`,
  );
  const failures = all.flatMap((s) => s.failures);
  const flaky = all.flatMap((s) => s.flakyTests);
  if (failures.length > 0) {
    out('', '### Failed');
    for (const f of failures) out(`- ${escapeCell(f.name)}: ${escapeCell(f.message)}`);
  }
  if (flaky.length > 0) {
    out('', '### Flaky (passed on retry: treat as bugs)');
    for (const f of flaky) out(`- ${escapeCell(f)}`);
  }
}

// Falla si el run entero ejecuto 0 tests; en push/schedule (strict) tambien si una celda ejecuto 0.
// Avisa de omitidos en chromium (p. ej. visuales sin baseline en Linux).
function check(dir, strict) {
  const all = loadStats(dir);
  let failed = false;
  if (all.reduce((n, s) => n + executed(s), 0) === 0) {
    out('::error title=No tests executed::El run completo ejecuto 0 tests (filtro grep vacio o suite rota)');
    failed = true;
  }
  if (strict) {
    for (const s of all.filter((c) => executed(c) === 0)) {
      out(
        `::error title=Empty cell::${escapeData(s.label)} ejecuto 0 tests en una ejecucion de suite completa`,
      );
      failed = true;
    }
  }
  for (const s of all.filter((c) => c.label.startsWith('chromium') && c.skipped > 0)) {
    out(
      `::warning title=Skipped tests in chromium::${escapeData(s.label)}: ${s.skipped} omitidos (visuales sin baseline en Linux?)`,
    );
  }
  if (failed) process.exit(1);
}

const [mode, ...args] = process.argv.slice(2);
if (mode === 'collect' && args.length === 3) collect(...args);
else if (mode === 'render' && args.length === 1) render(args[0]);
else if (mode === 'check' && args.length === 2) check(args[0], args[1] === 'true');
else {
  process.stderr.write(
    'usage: summary.mjs collect <dir> <label> <out> | render <dir> | check <dir> <true|false>\n',
  );
  process.exit(2);
}
