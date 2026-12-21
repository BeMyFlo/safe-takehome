// Static scan engine: reads files, never executes anything from the scanned repo.
import { readdirSync, readFileSync, lstatSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import picomatch from 'picomatch';
import type { Rule, Severity } from '@safe-takehome/rules';

export type { Rule, Severity };

export interface Finding {
  ruleId: string;
  title: string;
  severity: Severity;
  file: string;
  line?: number;
  evidence?: string;
  why: string;
  references: string[];
}

export interface ScanResult {
  root: string;
  filesScanned: number;
  findings: Finding[];
}

export interface ScanOptions {
  /** Directory names never entered. */
  skipDirs?: string[];
  /** Files larger than this are only checked by path_exists rules. */
  maxFileBytes?: number;
}

const DEFAULT_SKIP = ['.git', 'node_modules', 'vendor'];
const SEVERITY_ORDER: Record<Severity, number> = { high: 0, medium: 1, low: 2 };

function listFiles(root: string, skipDirs: string[]): string[] {
  const out: string[] = [];
  const stack = [root];
  while (stack.length) {
    const dir = stack.pop()!;
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const e of entries) {
      const p = join(dir, e.name);
      // Never follow symlinks: a hostile repo can point them anywhere on disk.
      if (e.isSymbolicLink()) {
        out.push(relative(root, p).replaceAll('\\', '/'));
        continue;
      }
      if (e.isDirectory()) {
        if (!skipDirs.includes(e.name)) stack.push(p);
      } else if (e.isFile()) {
        out.push(relative(root, p).replaceAll('\\', '/'));
      }
    }
  }
  return out.sort();
}

/** Resolve a dot path with '*' wildcards. Returns [path, value] pairs. */
export function resolveJsonPath(value: unknown, path: string): Array<[string, unknown]> {
  let current: Array<[string, unknown]> = [['', value]];
  for (const seg of path.split('.')) {
    const next: Array<[string, unknown]> = [];
    for (const [p, v] of current) {
      if (v === null || typeof v !== 'object') continue;
      const keys = seg === '*' ? Object.keys(v as object) : Object.hasOwn(v as object, seg) ? [seg] : [];
      for (const k of keys) next.push([p ? `${p}.${k}` : k, (v as Record<string, unknown>)[k]]);
    }
    current = next;
  }
  return current;
}

function lineOf(text: string, index: number): number {
  let line = 1;
  for (let i = 0; i < index && i < text.length; i++) if (text.charCodeAt(i) === 10) line++;
  return line;
}

function clip(s: string, max = 160): string {
  const one = s.replace(/\s+/g, ' ').trim();
  return one.length > max ? one.slice(0, max - 1) + '…' : one;
}

function finding(rule: Rule, file: string, line?: number, evidence?: string): Finding {
  return {
    ruleId: rule.id,
    title: rule.title,
    severity: rule.severity,
    file,
    line,
    evidence,
    why: rule.why.trim(),
    references: rule.references ?? [],
  };
}

function checkRule(rule: Rule, root: string, files: string[], maxBytes: number, cache: Map<string, string | null>): Finding[] {
  const m = rule.match;
  const isMatch = picomatch(m.files, { dot: true, nocase: true });
  const isExcluded = m.exclude?.length ? picomatch(m.exclude, { dot: true, nocase: true }) : () => false;
  const targets = files.filter((f) => isMatch(f) && !isExcluded(f));
  const results: Finding[] = [];

  const read = (f: string): string | null => {
    if (cache.has(f)) return cache.get(f)!;
    let text: string | null = null;
    try {
      const abs = join(root, f);
      const st = lstatSync(abs);
      if (st.isFile() && st.size <= maxBytes) text = readFileSync(abs, 'utf8');
    } catch {
      text = null;
    }
    cache.set(f, text);
    return text;
  };

  for (const f of targets) {
    if (m.path_exists) {
      results.push(finding(rule, f));
      continue;
    }
    const text = read(f);
    if (text === null) continue;

    if (m.line_length !== undefined) {
      const lines = text.split('\n');
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].length >= m.line_length) {
          results.push(finding(rule, f, i + 1, `line is ${lines[i].length} characters long`));
          break; // one finding per file is enough
        }
      }
      continue;
    }

    const re = m.regex !== undefined ? new RegExp(m.regex, (m.flags ?? '').replace('g', '')) : null;

    if (m.json_path !== undefined) {
      let data: unknown;
      try {
        data = JSON.parse(text);
      } catch {
        continue;
      }
      const paths = Array.isArray(m.json_path) ? m.json_path : [m.json_path];
      for (const jp of paths) {
        for (const [p, v] of resolveJsonPath(data, jp)) {
          const s = typeof v === 'string' ? v : JSON.stringify(v);
          if (re && !re.test(s)) continue;
          results.push(finding(rule, f, undefined, `${p}: ${clip(s)}`));
        }
      }
      continue;
    }

    if (re) {
      const global = new RegExp(re.source, re.flags + 'g');
      for (const hit of text.matchAll(global)) {
        const line = lineOf(text, hit.index ?? 0);
        const lineText = text.split('\n')[line - 1] ?? hit[0];
        results.push(finding(rule, f, line, clip(lineText)));
        if (results.length > 50) break;
      }
    }
  }
  return results;
}

export function scan(rootDir: string, rules: Rule[], opts: ScanOptions = {}): ScanResult {
  const root = resolve(rootDir);
  const files = listFiles(root, opts.skipDirs ?? DEFAULT_SKIP);
  const cache = new Map<string, string | null>();
  const maxBytes = opts.maxFileBytes ?? 5 * 1024 * 1024;
  const findings = rules.flatMap((r) => checkRule(r, root, files, maxBytes, cache));
  findings.sort(
    (a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity] || a.file.localeCompare(b.file) || (a.line ?? 0) - (b.line ?? 0),
  );
  return { root, filesScanned: files.length, findings };
}

export function worstSeverity(findings: Finding[]): Severity | null {
  let worst: Severity | null = null;
  for (const f of findings) if (worst === null || SEVERITY_ORDER[f.severity] < SEVERITY_ORDER[worst]) worst = f.severity;
  return worst;
}

export function atLeast(sev: Severity, threshold: Severity): boolean {
  return SEVERITY_ORDER[sev] <= SEVERITY_ORDER[threshold];
}
