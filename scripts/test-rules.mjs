// Runs every rule against its fixtures:
//   fixtures/<id>/bad  must produce at least one finding for that rule
//   fixtures/<id>/good must produce none
// Also checks that fixtures only use safe hosts.
// Usage: npm test               (all rules)
//        npm test -- --rule <id>
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { scan } from '../packages/cli/dist/engine.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const rules = JSON.parse(readFileSync(join(root, 'packages/rules/dist/rules.json'), 'utf8'));
const { values } = parseArgs({ options: { rule: { type: 'string' } }, allowPositionals: true });

const selected = values.rule ? rules.filter((r) => r.id === values.rule) : rules;
if (values.rule && selected.length === 0) {
  console.error(`No rule with id "${values.rule}". Did you run "npm run build"?`);
  process.exit(1);
}

const ALLOWED_HOSTS = new Set(['registry.npmjs.org', 'repo.packagist.org', 'packagist.org', 'github.com', 'json.schemastore.org']);
function walk(d) {
  return readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : [join(d, n)]));
}
function unsafeHosts(dir) {
  const bad = [];
  for (const f of walk(dir)) {
    const text = readFileSync(f, 'latin1');
    for (const m of text.matchAll(/https?:\/\/([a-z0-9.-]+)/gi)) {
      const host = m[1].toLowerCase();
      if (!host.endsWith('.invalid') && !ALLOWED_HOSTS.has(host) && !/^\d+\.\d+\.\d+\.\d+$/.test(host)) bad.push(`${f}: ${host}`);
    }
  }
  return bad;
}

let failed = 0;
const fail = (msg) => {
  failed++;
  console.log(`  FAIL ${msg}`);
};

for (const rule of selected) {
  const base = join(root, 'fixtures', rule.id);
  console.log(`${rule.id}`);
  for (const kind of ['bad', 'good']) {
    const dir = join(base, kind);
    if (!existsSync(dir)) {
      fail(`missing fixtures/${rule.id}/${kind}/`);
      continue;
    }
    const n = scan(dir, [rule], { skipDirs: ['.git'] }).findings.length;
    if (kind === 'bad' && n === 0) fail(`fixtures/${rule.id}/bad: expected a finding, got none`);
    else if (kind === 'good' && n > 0) fail(`fixtures/${rule.id}/good: expected no finding, got ${n}`);
    else console.log(`  ok   ${kind} (${n} finding${n === 1 ? '' : 's'})`);
  }
  if (existsSync(base)) for (const h of unsafeHosts(base)) fail(`real host in fixture, use example.invalid: ${h}`);
}

if (!values.rule) {
  const ids = new Set(rules.map((r) => r.id));
  for (const d of readdirSync(join(root, 'fixtures'))) {
    if (!ids.has(d)) fail(`fixtures/${d} has no matching rule`);
  }
}

console.log(failed ? `\n${failed} problem(s)` : `\nAll ${selected.length} rule(s) passed.`);
process.exit(failed ? 1 : 0);
