// Collects rules/**/*.yaml from the repo root, validates them and writes dist/rules.json.
import { readFileSync, readdirSync, mkdirSync, writeFileSync, statSync } from 'node:fs';
import { join, basename, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { validateRule } from './validate.js';

const here = dirname(fileURLToPath(import.meta.url));
const rulesDir = join(here, '..', '..', 'rules');

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

const files = walk(rulesDir).filter((f) => f.endsWith('.yaml') && !basename(f).startsWith('_')).sort();
const rules = [];
const problems = [];
const seen = new Set();

for (const file of files) {
  const rel = relative(rulesDir, file).replaceAll('\\', '/');
  let rule;
  try {
    rule = parse(readFileSync(file, 'utf8'));
  } catch (e) {
    problems.push(`${rel}: YAML error: ${e.message}`);
    continue;
  }
  const errors = validateRule(rule);
  if (rule && basename(file, '.yaml') !== rule.id) errors.push(`file name must be ${rule.id}.yaml`);
  if (rule && rel.split('/')[0] !== rule.ecosystem) errors.push(`file must live in rules/${rule.ecosystem}/`);
  if (rule && seen.has(rule.id)) errors.push(`duplicate id ${rule.id}`);
  if (errors.length) problems.push(...errors.map((e) => `${rel}: ${e}`));
  else {
    seen.add(rule.id);
    rules.push(rule);
  }
}

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}

mkdirSync(join(here, 'dist'), { recursive: true });
writeFileSync(join(here, 'dist', 'rules.json'), JSON.stringify(rules, null, 2) + '\n');
console.log(`@safe-takehome/rules: bundled ${rules.length} rules`);
