#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { rules as bundledRules } from '@safe-takehome/rules';
import { validateRule } from '@safe-takehome/rules/validate';
import { scan, worstSeverity, atLeast, type Rule, type Severity } from './engine.js';
import { toText, toJson, toSarif } from './report.js';

const VERSION: string = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version;

const HELP = `safe-takehome ${VERSION}
Scan an unfamiliar repo before you, or your AI agent, runs install.

Usage:
  safe-takehome scan [dir]        Static scan. Reads files, runs nothing. Default dir: .
  safe-takehome rules             List the bundled rules.
  safe-takehome install [dir]     (planned for v0.2) Install inside a disposable, offline container.
  safe-takehome shell [dir]       (planned for v0.2) Work on the repo inside that container.

Options for scan:
  --json                 Print findings as JSON.
  --sarif                Print findings as SARIF 2.1.0 (for GitHub code scanning).
  --fail-on <level>      Exit 1 when a finding is at least this severe: high, medium, low or none. Default: high.
  --rules <dir>          Use rules from a folder of YAML files instead of the bundled ones (needs the "yaml" package).
  --only <id,id>         Run only these rule ids.
  -h, --help             Show this help.
  -v, --version          Show the version.
`;

async function loadRules(dir: string | undefined): Promise<Rule[]> {
  if (!dir) return bundledRules;
  let parse: (s: string) => unknown;
  try {
    // @ts-ignore optional dependency, only needed with --rules
    ({ parse } = await import('yaml'));
  } catch {
    throw new Error('--rules needs the "yaml" package: npm i -g yaml, or run from the safe-takehome repo');
  }
  const walk = (d: string): string[] =>
    readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : [join(d, n)]));
  const out: Rule[] = [];
  for (const f of walk(dir).filter((f) => f.endsWith('.yaml') && !f.split(/[\\/]/).pop()!.startsWith('_'))) {
    const rule = parse(readFileSync(f, 'utf8'));
    const errors = validateRule(rule);
    if (errors.length) throw new Error(`${f}:\n  ${errors.join('\n  ')}`);
    out.push(rule as Rule);
  }
  return out;
}

async function main(argv: string[]): Promise<number> {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      json: { type: 'boolean' },
      sarif: { type: 'boolean' },
      'fail-on': { type: 'string', default: 'high' },
      rules: { type: 'string' },
      only: { type: 'string' },
      help: { type: 'boolean', short: 'h' },
      version: { type: 'boolean', short: 'v' },
    },
  });

  if (values.version) {
    console.log(VERSION);
    return 0;
  }
  const [command, target = '.'] = positionals;
  if (values.help || !command) {
    console.log(HELP);
    return command ? 0 : 2;
  }

  if (command === 'install' || command === 'shell') {
    console.error(`"${command}" is planned for v0.2 (disposable offline container). For now, run "safe-takehome scan" and read the findings before installing.`);
    return 2;
  }

  let rules = await loadRules(values.rules);
  if (values.only) {
    const ids = values.only.split(',').map((s) => s.trim());
    const unknown = ids.filter((id) => !rules.some((r) => r.id === id));
    if (unknown.length) throw new Error(`unknown rule id(s): ${unknown.join(', ')}`);
    rules = rules.filter((r) => ids.includes(r.id));
  }

  if (command === 'rules') {
    for (const r of rules) console.log(`${r.severity.padEnd(6)}  ${r.ecosystem.padEnd(8)}  ${r.id}  ${r.title}`);
    console.log(`\n${rules.length} rules`);
    return 0;
  }

  if (command !== 'scan') {
    console.error(`Unknown command "${command}".\n\n${HELP}`);
    return 2;
  }

  if (!existsSync(target) || !statSync(target).isDirectory()) {
    console.error(`Not a directory: ${target}`);
    return 2;
  }

  const failOn = values['fail-on'] as Severity | 'none';
  if (!['high', 'medium', 'low', 'none'].includes(failOn)) {
    console.error('--fail-on must be high, medium, low or none');
    return 2;
  }

  const result = scan(target, rules);
  if (values.sarif) console.log(toSarif(result, rules, VERSION));
  else if (values.json) console.log(toJson(result));
  else console.log(toText(result));

  const worst = worstSeverity(result.findings);
  return failOn !== 'none' && worst !== null && atLeast(worst, failOn) ? 1 : 0;
}

main(process.argv.slice(2)).then(
  (code) => process.exit(code),
  (err) => {
    console.error(`safe-takehome: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(2);
  },
);
